import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

function authorized(request: Request) {
  const secret = process.env.STORAGE_TEST_SECRET;

  return !!secret && request.headers.get("x-storage-test-secret") === secret;
}

const testFile = path.join(
  process.cwd(),
  ".storage-persistence-test",
  "persistence-check.txt",
);

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await fs.mkdir(path.dirname(testFile), { recursive: true });

    await fs.writeFile(testFile, "HOSTINGER_PERSISTENCE_CHECK_2026", "utf8");

    return NextResponse.json({
      created: true,
      cwd: process.cwd(),
      file: testFile,
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const content = await fs.readFile(testFile, "utf8");

    return NextResponse.json({
      exists: true,
      content,
      cwd: process.cwd(),
      file: testFile,
    });
  } catch {
    return NextResponse.json({
      exists: false,
      cwd: process.cwd(),
      file: testFile,
    });
  }
}
