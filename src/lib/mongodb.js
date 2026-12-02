import { connection } from "next/server";
import { MongoClient } from "mongodb";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/inkwell_blog";

function getClientPromise() {
  if (!globalThis._mongoClientPromise) {
    const client = new MongoClient(MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    globalThis._mongoClientPromise = client.connect();
  }
  return globalThis._mongoClientPromise;
}

export async function getDb() {
  await connection();
  const client = await getClientPromise();
  const db = client.db();
  await ensureIndexes(db);
  return db;
}

async function ensureIndexes(db) {
  if (!globalThis._mongoIndexesPromise) {
    globalThis._mongoIndexesPromise = (async () => {
      await Promise.all([
        db
          .collection("users")
          .createIndex({ email: 1 }, { unique: true }),
        db
          .collection("users")
          .createIndex({ username: 1 }, { unique: true }),
        db
          .collection("posts")
          .createIndex({ slug: 1 }, { unique: true }),
        db
          .collection("posts")
          .createIndex({ status: 1, publishedAt: -1, createdAt: -1 }),
        db
          .collection("posts")
          .createIndex({ authorId: 1, createdAt: -1 }),
        db.collection("posts").createIndex({ tags: 1 }),
        db
          .collection("comments")
          .createIndex({ postId: 1, createdAt: -1 }),
      ]);
    })().catch((err) => {
      globalThis._mongoIndexesPromise = undefined;
      throw err;
    });
  }
  await globalThis._mongoIndexesPromise;
}

export async function usersCollection() {
  const db = await getDb();
  return db.collection("users");
}

export async function postsCollection() {
  const db = await getDb();
  return db.collection("posts");
}

export async function commentsCollection() {
  const db = await getDb();
  return db.collection("comments");
}
