import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const STORAGE_ROOT = path.join(os.homedir(), "aswecelebrate-uploads");

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mimeTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const { path: segments } = await params;

    // Expected format:
    // vendors/{vendorId}/{imageUuid}.{jpg|png|webp}
    if (!segments || segments.length !== 3 || segments[0] !== "vendors") {
      return new NextResponse("Not found", { status: 404 });
    }

    const vendorId = segments[1];
    const filename = segments[2];

    if (!UUID_PATTERN.test(vendorId)) {
      return new NextResponse("Not found", { status: 404 });
    }

    const filenameMatch = filename.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|webp)$/i,
    );

    if (!filenameMatch) {
      return new NextResponse("Not found", { status: 404 });
    }

    const relativePath = segments.join("/");
    const extension = path.extname(filename).toLowerCase();
    const contentType = mimeTypes[extension];

    if (!contentType) {
      return new NextResponse("Unsupported file", { status: 415 });
    }

    const supabase = await createClient();

    // Check whether the requester is authenticated.
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // The exact image path must exist in vendor_media.
    const { data: media, error: mediaError } = await supabase
      .from("vendor_media")
      .select("vendor_id, storage_path")
      .eq("vendor_id", vendorId)
      .eq("storage_path", relativePath)
      .maybeSingle();

    if (mediaError) {
      console.error("Vendor media lookup failed:", mediaError);
      return new NextResponse("Unable to retrieve image", { status: 500 });
    }

    if (!media) {
      return new NextResponse("Not found", { status: 404 });
    }

    // Verify the related vendor and its current listing status.
    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("id, owner_id, status")
      .eq("id", vendorId)
      .maybeSingle();

    if (vendorError) {
      console.error("Vendor lookup failed:", vendorError);
      return new NextResponse("Unable to retrieve image", { status: 500 });
    }

    if (!vendor) {
      return new NextResponse("Not found", { status: 404 });
    }

    const isPublished = vendor.status === "published";
    const isPendingOwner =
      vendor.status === "pending" && !!user && vendor.owner_id === user.id;

    if (!isPublished && !isPendingOwner) {
      return new NextResponse("Not found", { status: 404 });
    }

    // Resolve the real paths to prevent directory traversal or symlink escapes.
    const realRoot = await fs.realpath(STORAGE_ROOT);
    const requestedFile = path.join(realRoot, ...segments);
    const realFile = await fs.realpath(requestedFile);

    const rootWithSeparator = realRoot.endsWith(path.sep)
      ? realRoot
      : realRoot + path.sep;

    if (!realFile.startsWith(rootWithSeparator)) {
      return new NextResponse("Not found", { status: 404 });
    }

    const fileStats = await fs.stat(realFile);

    if (!fileStats.isFile()) {
      return new NextResponse("Not found", { status: 404 });
    }

    const buffer = await fs.readFile(realFile);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.length),
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    // Missing files and paths should return 404.
    if (
      error instanceof Error &&
      "code" in error &&
      (error as NodeJS.ErrnoException).code === "ENOENT"
    ) {
      return new NextResponse("Not found", { status: 404 });
    }

    console.error("Vendor media retrieval error:", error);

    return new NextResponse("Internal server error", { status: 500 });
  }
}
