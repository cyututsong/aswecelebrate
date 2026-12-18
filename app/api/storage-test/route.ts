import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

function checkAuthorization(request: Request) {
  const expected = process.env.STORAGE_TEST_SECRET ?? "";
  const received = request.headers.get("x-storage-test-secret") ?? "";

  return {
    authorized: expected.length > 0 && expected === received,
    secretConfigured: expected.length > 0,
    headerReceived: received.length > 0,
    expectedLength: expected.length,
    receivedLength: received.length,
  };
}

const testFile = path.join(
  process.cwd(),
  ".storage-persistence-test",
  "persistence-check.txt",
);

export async function POST(request: Request) {
  const auth = checkAuthorization(request);

  if (!auth.authorized) {
    return NextResponse.json(auth, { status: 401 });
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
  const auth = checkAuthorization(request);

  if (!auth.authorized) {
    return NextResponse.json(auth, { status: 401 });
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
