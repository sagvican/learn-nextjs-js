import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { getDb } from "@/lib/mongodb";

export async function GET() {
  try {
    const db = await getDb();
    await db.admin().ping();
    return NextResponse.json({ ok: true, database: db.databaseName });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Health check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Database connection failed" },
      { status: 500 },
    );
  }
}
