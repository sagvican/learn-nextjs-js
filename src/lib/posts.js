import { ObjectId } from "mongodb";
import { cleanupImagesInBackground } from "./cloudinary";
import { commentsCollection, postsCollection, usersCollection } from "./mongodb";
import { buildExcerpt, estimateReadingTime, normalizeTags, slugify } from "./validation";

function fallbackAuthor(authorId) {
  return {
    id: authorId.toString(),
    name: "Unknown Author",
    username: "unknown",
    bio: "",
    avatarColor: "#334155",
    avatarUrl: "",
  };
}

function mapUserToAuthor(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username,
    bio: user.bio || "",
    avatarColor: user.avatarColor || "#0f766e",
    avatarUrl: user.avatarUrl || "",
  };
}

/** Cover image + every markdown image in the body. */
function collectPostImages(post) {
  const urls = new Set();
  if (post.coverImage) urls.add(post.coverImage);
  for (const match of (post.content || "").matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)) {
    urls.add(match[1]);
  }
  return [...urls];
}

async function hydratePosts(
  docs,
  viewerId,
) {
  if (docs.length === 0) return [];

  const authorIds = Array.from(
    new Set(docs.map((p) => p.authorId.toString())),
  ).map((id) => new ObjectId(id));

  const postIds = docs.map((p) => p._id);

  const [usersCol, commentsCol] = await Promise.all([
    usersCollection(),
    commentsCollection(),
  ]);

  const [authors, commentCounts] = await Promise.all([
    usersCol.find({ _id: { $in: authorIds } }).toArray(),
    commentsCol
      .aggregate([
        { $match: { postId: { $in: postIds } } },
        { $group: { _id: "$postId", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const authorMap = new Map();
  for (const user of authors) {
    authorMap.set(user._id.toString(), mapUserToAuthor(user));
  }

  const countMap = new Map();
  for (const entry of commentCounts) {
    countMap.set(entry._id.toString(), entry.count);
  }

  return docs.map((doc) => {
    const likedBy = doc.likedBy || [];
    const isLiked = viewerId
      ? likedBy.some((id) => id.toString() === viewerId)
      : false;

    return {
      id: doc._id.toString(),
      title: doc.title,
      slug: doc.slug,
      excerpt: doc.excerpt,
      content: doc.content,
      coverImage: doc.coverImage || "",
      tags: doc.tags || [],
      status: doc.status,
      authorId: doc.authorId.toString(),
      author:
        authorMap.get(doc.authorId.toString()) ?? fallbackAuthor(doc.authorId),
      likesCount: likedBy.length,
      isLiked,
      commentsCount: countMap.get(doc._id.toString()) ?? 0,
      views: doc.views || 0,
      readingTime: doc.readingTime || 1,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
      publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : null,
    };
  });
}

async function generateUniqueSlug(
  title,
  excludePostId,
) {
  const posts = await postsCollection();
  const base = slugify(title);
  let candidate = base;
  let suffix = 2;

  while (true) {
    const existing = await posts.findOne(
      {
        slug: candidate,
        ...(excludePostId ? { _id: { $ne: excludePostId } } : {}),
      },
      { projection: { _id: 1 } },
    );
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function listPublishedPosts(options) {
  const postsCol = await postsCollection();
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(24, Math.max(1, options.limit || 9));
  const skip = (page - 1) * limit;

  const filter = { status: "published" };

  if (options.tag) {
    filter.tags = options.tag.trim().toLowerCase();
  }

  if (options.authorId && ObjectId.isValid(options.authorId)) {
    filter.authorId = new ObjectId(options.authorId);
  }

  if (options.q && options.q.trim()) {
    const escaped = options.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { title: regex },
      { excerpt: regex },
      { content: regex },
      { tags: regex },
    ];
  }

  const [docs, total, tagAgg] = await Promise.all([
    postsCol
      .find(filter)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    postsCol.countDocuments(filter),
    postsCol
      .aggregate([
        { $match: { status: "published" } },
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 12 },
      ])
      .toArray(),
  ]);

  const hydrated = await hydratePosts(docs, options.viewerId);

  return {
    posts: hydrated,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    popularTags: tagAgg.map((t) => ({ tag: t._id, count: t.count })),
  };
}

export async function listPostsByAuthor(
  authorId,
  status,
) {
  if (!ObjectId.isValid(authorId)) return [];
  const postsCol = await postsCollection();
  const filter = { authorId: new ObjectId(authorId) };
  if (status) {
    filter.status = status;
  }
  const docs = await postsCol
    .find(filter)
    .sort({ updatedAt: -1, createdAt: -1 })
    .toArray();

  return hydratePosts(docs, authorId);
}

export async function getPostBySlug(
  slug,
  viewerId,
  incrementView = false,
) {
  const postsCol = await postsCollection();
  const doc = await postsCol.findOne({ slug });
  if (!doc) return null;

  if (doc.status === "draft" && doc.authorId.toString() !== viewerId) {
    return null;
  }

  if (incrementView && doc.status === "published") {
    await postsCol.updateOne({ _id: doc._id }, { $inc: { views: 1 } });
    doc.views = (doc.views || 0) + 1;
  }

  const [hydrated] = await hydratePosts([doc], viewerId);
  return hydrated ?? null;
}

export async function getPostById(
  id,
  viewerId,
) {
  if (!ObjectId.isValid(id)) return null;
  const postsCol = await postsCollection();
  const doc = await postsCol.findOne({ _id: new ObjectId(id) });
  if (!doc) return null;

  if (doc.status === "draft" && doc.authorId.toString() !== viewerId) {
    return null;
  }

  const [hydrated] = await hydratePosts([doc], viewerId);
  return hydrated ?? null;
}

export async function createPost(input) {
  const postsCol = await postsCollection();
  const now = new Date();
  const slug = await generateUniqueSlug(input.title);
  const tags = normalizeTags(input.tags ?? []);
  const excerpt = buildExcerpt(input.excerpt, input.content);
  const readingTime = estimateReadingTime(input.content);

  const doc = {
    title: input.title.trim(),
    slug,
    excerpt,
    content: input.content.trim(),
    coverImage: (input.coverImage || "").trim(),
    tags,
    status: input.status,
    authorId: new ObjectId(input.authorId),
    likedBy: [],
    views: 0,
    readingTime,
    createdAt: now,
    updatedAt: now,
    publishedAt: input.status === "published" ? now : null,
  };

  const result = await postsCol.insertOne(doc);
  doc._id = result.insertedId;

  const [hydrated] = await hydratePosts([doc], input.authorId);
  return hydrated;
}

export async function updatePost(
  id,
  authorId,
  input,
) {
  if (!ObjectId.isValid(id)) return { error: "not_found" };

  const postsCol = await postsCollection();
  const existing = await postsCol.findOne({ _id: new ObjectId(id) });
  if (!existing) return { error: "not_found" };
  if (existing.authorId.toString() !== authorId) {
    return { error: "forbidden" };
  }

  const nextTitle =
    input.title !== undefined ? input.title.trim() : existing.title;
  const nextContent =
    input.content !== undefined ? input.content.trim() : existing.content;
  const nextStatus = input.status ?? existing.status;
  // Once a post has been published its URL is permanent, so shared links keep
  // working after the title is edited. Drafts can still re-slug freely.
  const nextSlug =
    nextTitle !== existing.title && !existing.publishedAt
      ? await generateUniqueSlug(nextTitle, existing._id)
      : existing.slug;
  const nextTags =
    input.tags !== undefined ? normalizeTags(input.tags) : existing.tags;
  const nextExcerpt =
    input.excerpt !== undefined || input.content !== undefined
      ? buildExcerpt(
          input.excerpt !== undefined ? input.excerpt : existing.excerpt,
          nextContent,
        )
      : existing.excerpt;
  const nextCoverImage =
    input.coverImage !== undefined
      ? input.coverImage.trim()
      : existing.coverImage;

  const now = new Date();
  const nextPublishedAt =
    nextStatus === "published"
      ? existing.publishedAt ?? now
      : existing.publishedAt;

  await postsCol.updateOne(
    { _id: existing._id },
    {
      $set: {
        title: nextTitle,
        slug: nextSlug,
        excerpt: nextExcerpt,
        content: nextContent,
        coverImage: nextCoverImage,
        tags: nextTags,
        status: nextStatus,
        readingTime: estimateReadingTime(nextContent),
        updatedAt: now,
        publishedAt: nextPublishedAt,
      },
    },
  );

  const keptImages = new Set(
    collectPostImages({ coverImage: nextCoverImage, content: nextContent }),
  );
  cleanupImagesInBackground(
    collectPostImages(existing).filter((url) => !keptImages.has(url)),
    authorId,
  );

  const updated = await postsCol.findOne({ _id: existing._id });
  const [hydrated] = await hydratePosts(updated ? [updated] : [], authorId);
  return { post: hydrated };
}

export async function deletePost(
  id,
  authorId,
) {
  if (!ObjectId.isValid(id)) return { ok: false, error: "not_found" };

  const postsCol = await postsCollection();
  const existing = await postsCol.findOne({ _id: new ObjectId(id) });
  if (!existing) return { ok: false, error: "not_found" };
  if (existing.authorId.toString() !== authorId) {
    return { ok: false, error: "forbidden" };
  }

  const commentsCol = await commentsCollection();
  await Promise.all([
    postsCol.deleteOne({ _id: existing._id }),
    commentsCol.deleteMany({ postId: existing._id }),
  ]);

  cleanupImagesInBackground(collectPostImages(existing), authorId);

  return { ok: true };
}

export async function togglePostLike(
  id,
  userId,
) {
  if (!ObjectId.isValid(id) || !ObjectId.isValid(userId)) return null;

  const postsCol = await postsCollection();
  const postObjectId = new ObjectId(id);
  const userObjectId = new ObjectId(userId);

  const published = { _id: postObjectId, status: "published" };

  // Two conditional single-document updates instead of read-then-write, so
  // rapid double clicks cannot race into a wrong state.
  const unliked = await postsCol.updateOne(
    { ...published, likedBy: userObjectId },
    { $pull: { likedBy: userObjectId } },
  );
  let isLiked = false;
  if (unliked.matchedCount === 0) {
    const liked = await postsCol.updateOne(published, {
      $addToSet: { likedBy: userObjectId },
    });
    if (liked.matchedCount === 0) return null; // missing or not published
    isLiked = true;
  }

  const updated = await postsCol.findOne(
    { _id: postObjectId },
    { projection: { likedBy: 1 } },
  );
  return {
    likesCount: (updated?.likedBy || []).length,
    isLiked,
  };
}

/** Counts a view of a published post, ignoring the author's own visits. */
export async function incrementPostViews(
  id,
  viewerId,
) {
  if (!ObjectId.isValid(id)) return false;
  const postsCol = await postsCollection();
  const filter = {
    _id: new ObjectId(id),
    status: "published",
  };
  if (viewerId && ObjectId.isValid(viewerId)) {
    filter.authorId = { $ne: new ObjectId(viewerId) };
  }
  const result = await postsCol.updateOne(filter, { $inc: { views: 1 } });
  return result.modifiedCount > 0;
}

export async function listCommentsForPost(postId) {
  if (!ObjectId.isValid(postId)) return [];
  const [commentsCol, usersCol] = await Promise.all([
    commentsCollection(),
    usersCollection(),
  ]);

  const docs = await commentsCol
    .find({ postId: new ObjectId(postId) })
    .sort({ createdAt: -1 })
    .toArray();

  if (docs.length === 0) return [];

  const authorIds = Array.from(
    new Set(docs.map((c) => c.authorId.toString())),
  ).map((id) => new ObjectId(id));

  const authors = await usersCol.find({ _id: { $in: authorIds } }).toArray();
  const authorMap = new Map();
  for (const user of authors) {
    authorMap.set(user._id.toString(), mapUserToAuthor(user));
  }

  return docs.map((doc) => ({
    id: doc._id.toString(),
    postId: doc.postId.toString(),
    authorId: doc.authorId.toString(),
    author:
      authorMap.get(doc.authorId.toString()) ?? fallbackAuthor(doc.authorId),
    content: doc.content,
    createdAt: doc.createdAt.toISOString(),
  }));
}

export async function createComment(input) {
  if (!ObjectId.isValid(input.postId) || !ObjectId.isValid(input.authorId)) {
    return null;
  }

  const [postsCol, commentsCol, usersCol] = await Promise.all([
    postsCollection(),
    commentsCollection(),
    usersCollection(),
  ]);

  const post = await postsCol.findOne({ _id: new ObjectId(input.postId) });
  if (!post || post.status !== "published") return null;

  const user = await usersCol.findOne({ _id: new ObjectId(input.authorId) });
  if (!user) return null;

  const now = new Date();
  const result = await commentsCol.insertOne({
    postId: post._id,
    authorId: user._id,
    content: input.content.trim(),
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: result.insertedId.toString(),
    postId: post._id.toString(),
    authorId: user._id.toString(),
    author: mapUserToAuthor(user),
    content: input.content.trim(),
    createdAt: now.toISOString(),
  };
}

export async function deleteComment(
  commentId,
  userId,
) {
  if (!ObjectId.isValid(commentId)) return { ok: false, error: "not_found" };

  const [commentsCol, postsCol] = await Promise.all([
    commentsCollection(),
    postsCollection(),
  ]);

  const comment = await commentsCol.findOne({ _id: new ObjectId(commentId) });
  if (!comment) return { ok: false, error: "not_found" };

  const post = await postsCol.findOne({ _id: comment.postId });
  const isCommentAuthor = comment.authorId.toString() === userId;
  const isPostAuthor = post?.authorId.toString() === userId;

  if (!isCommentAuthor && !isPostAuthor) {
    return { ok: false, error: "forbidden" };
  }

  await commentsCol.deleteOne({ _id: comment._id });
  return { ok: true };
}
