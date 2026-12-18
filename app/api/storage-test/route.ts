import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export const runtime = "nodejs";

function authorized(request: Request) {
  const secret = process.env.STORAGE_TEST_SECRET;
  return !!secret && request.headers.get("x-storage-test-secret") === secret;
}

const testDirectory = path.join(os.homedir(), ".awc-storage-test");
const testFile = path.join(testDirectory, "persistence-check.txt");

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await fs.mkdir(testDirectory, { recursive: true });
    await fs.writeFile(
      testFile,
      "HOSTINGER_HOME_PERSISTENCE_CHECK_2026",
      "utf8",
    );

    return NextResponse.json({
      created: true,
      directory: testDirectory,
      file: testFile,
    });
  } catch (error) {
    return NextResponse.json(
      { created: false, error: String(error) },
      { status: 500 },
    );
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
      directory: testDirectory,
      file: testFile,
    });
  } catch (error) {
    return NextResponse.json({
      exists: false,
      error: String(error),
      directory: testDirectory,
    });
  }
}
