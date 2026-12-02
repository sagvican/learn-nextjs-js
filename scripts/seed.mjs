import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { MongoClient } from "mongodb";

const scryptAsync = promisify(scrypt);
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/inkwell_blog";

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(password, salt, 64);
  return `${salt}:${Buffer.from(derivedKey).toString("hex")}`;
}

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db();

  const usersCol = db.collection("users");
  const postsCol = db.collection("posts");
  const commentsCol = db.collection("comments");

  await Promise.all([
    usersCol.createIndex({ email: 1 }, { unique: true }),
    usersCol.createIndex({ username: 1 }, { unique: true }),
    postsCol.createIndex({ slug: 1 }, { unique: true }),
  ]);

  const now = new Date();
  const passwordHash = await hashPassword("password123");

  const demoUsers = [
    {
      name: "Maya Lin",
      username: "mayalin",
      email: "maya@inkwell.dev",
      passwordHash,
      bio: "Staff systems engineer writing about distributed databases, Next.js architecture, and calm software.",
      avatarColor: "#0f766e",
    },
    {
      name: "Liam Vance",
      username: "liamvance",
      email: "liam@inkwell.dev",
      passwordHash,
      bio: "Product designer & frontend crafter exploring typography, design systems, and web performance.",
      avatarColor: "#b45309",
    },
  ];

  const userIds = {};
  for (const u of demoUsers) {
    const existing = await usersCol.findOne({ email: u.email });
    if (existing) {
      userIds[u.username] = existing._id;
    } else {
      const res = await usersCol.insertOne({
        ...u,
        createdAt: now,
        updatedAt: now,
      });
      userIds[u.username] = res.insertedId;
    }
  }

  const demoPosts = [
    {
      title: "Designing Schema-First MongoDB Collections for Fast Reads",
      slug: "designing-schema-first-mongodb-collections",
      excerpt:
        "How compound indexes, lean projections, and embedding vs. referencing patterns keep document databases predictable at scale.",
      content: `## Why document modeling still matters\n\nMongoDB gives teams enormous flexibility early on, yet **read performance** in production always comes down to deliberate access patterns.\n\nWhen designing a publishing platform, three rules keep latency predictable:\n\n- Model around your primary read queries first.\n- Keep high-churn arrays bounded—store comments in their own collection rather than embedding thousands inside a post document.\n- Pair compound sort fields like \`{ status: 1, publishedAt: -1 }\` with matching indexes.\n\n### Example index setup\n\n\`\`\`ts\nawait posts.createIndex({ status: 1, publishedAt: -1 });\nawait posts.createIndex({ slug: 1 }, { unique: true });\n\`\`\`\n\n> Good schemas make the fast path obvious and the slow path impossible to write by accident.`,
      coverImage: "",
      tags: ["mongodb", "architecture", "databases"],
      status: "published",
      authorId: userIds.mayalin,
      likedBy: [userIds.liamvance],
      views: 42,
      readingTime: 3,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 60 * 48),
    },
    {
      title: "Editorial Typography on the Web: Rhythm, Measure, and Contrast",
      slug: "editorial-typography-on-the-web",
      excerpt:
        "Small adjustments to line length, serif hierarchy, and vertical spacing transform raw prose into something readers want to finish.",
      content: `## Reading comfort is a feature\n\nLong-form writing lives or dies by how effortless the page feels at minute four.\n\n1. Keep body line length between **60 and 75 characters**.\n2. Pair a crisp sans-serif UI chrome with warm serif headlines.\n3. Avoid pure \`#000000\` on \`#ffffff\`—soft ink tones reduce eye strain.\n\n---\n\nEven a developer journal benefits from treating prose as a first-class interface.`,
      coverImage: "",
      tags: ["design", "typography", "frontend"],
      status: "published",
      authorId: userIds.liamvance,
      likedBy: [userIds.mayalin],
      views: 31,
      readingTime: 2,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24),
    },
    {
      title: "Stateless HMAC Cookies vs. Database Sessions in Next.js",
      slug: "stateless-hmac-cookies-in-nextjs",
      excerpt:
        "A practical breakdown of Web Crypto signed HTTP-only cookies, timing-safe verification, and proxy-level route guards.",
      content: `## Choosing the right session boundary\n\nSigned HTTP-only cookies strike a clean balance between security and simplicity:\n\n- **HttpOnly + SameSite=Lax** prevents client-side scripts from reading session tokens.\n- Using **Web Crypto HMAC-SHA256** lets both Edge proxies and Node.js Route Handlers verify tokens identically.\n- Always re-verify the user record in your Data Access Layer before mutating resources.\n\n\`\`\`ts\nconst session = await getSession();\nif (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });\n\`\`\``,
      coverImage: "",
      tags: ["nextjs", "security", "auth"],
      status: "published",
      authorId: userIds.mayalin,
      likedBy: [],
      views: 19,
      readingTime: 2,
      publishedAt: new Date(now.getTime() - 1000 * 60 * 60 * 6),
    },
    {
      title: "Notes on Building Calm Developer Tools (Draft)",
      slug: "notes-on-building-calm-developer-tools",
      excerpt: "Unpublished outline exploring latency budgets and clear error states.",
      content: `## Work in progress\n\nCollecting notes on error messages that teach instead of blaming the user.`,
      coverImage: "",
      tags: ["product", "craft"],
      status: "draft",
      authorId: userIds.mayalin,
      likedBy: [],
      views: 0,
      readingTime: 1,
      publishedAt: null,
    },
  ];

  let firstPostId = null;
  for (const p of demoPosts) {
    const existing = await postsCol.findOne({ slug: p.slug });
    if (existing) {
      if (!firstPostId) firstPostId = existing._id;
    } else {
      const res = await postsCol.insertOne({
        ...p,
        createdAt: p.publishedAt || now,
        updatedAt: p.publishedAt || now,
      });
      if (!firstPostId) firstPostId = res.insertedId;
    }
  }

  if (firstPostId) {
    const count = await commentsCol.countDocuments({ postId: firstPostId });
    if (count === 0) {
      await commentsCol.insertOne({
        postId: firstPostId,
        authorId: userIds.liamvance,
        content:
          "Great breakdown on keeping comments in their own collection—compound indexes make pagination effortless too.",
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  console.log("Seed complete. Demo login: maya@inkwell.dev / password123");
  await client.close();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
