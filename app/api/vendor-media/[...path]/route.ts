import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

export const runtime = "nodejs";

const STORAGE_ROOT = path.join(os.homedir(), "aswecelebrate-uploads");

const mimeTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const { path: segments } = await params;

    if (
      !segments.length ||
      segments.some(
        (segment) =>
          !/^[a-zA-Z0-9-_.]+$/.test(segment) ||
          segment === "." ||
          segment === "..",
      )
    ) {
      return new NextResponse("Not found", { status: 404 });
    }

    const relativePath = segments.join("/");
    if (!relativePath.startsWith("vendors/")) {
      return new NextResponse("Not found", { status: 404 });
    }

    const filePath = path.resolve(STORAGE_ROOT, relativePath);
    const rootPath = path.resolve(STORAGE_ROOT) + path.sep;

    if (!filePath.startsWith(rootPath)) {
      return new NextResponse("Not found", { status: 404 });
    }

    const extension = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[extension];

    if (!contentType) {
      return new NextResponse("Unsupported file", { status: 415 });
    }

    const buffer = await fs.readFile(filePath);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
