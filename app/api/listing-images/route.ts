import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 10;

const STORAGE_ROOT = path.join(os.homedir(), "aswecelebrate-uploads");

const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

type AllowedMimeType = keyof typeof ALLOWED_TYPES;

function isAllowedImageType(type: string): type is AllowedMimeType {
  return type in ALLOWED_TYPES;
}

async function validateImage(buffer: Buffer, type: AllowedMimeType) {
  if (type === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (type === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    );
  }

  if (type === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  return false;
}

async function getAuthenticatedUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  return data.user;
}

// POST: Upload temporary images
export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const files = formData.getAll("files");

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No images selected." },
        { status: 400 },
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `You can upload a maximum of ${MAX_FILES} images.` },
        { status: 400 },
      );
    }

    const uploadDirectory = path.join(STORAGE_ROOT, "temporary", user.id);

    await fs.mkdir(uploadDirectory, { recursive: true });

    const uploaded: {
      id: string;
      name: string;
      type: string;
      size: number;
    }[] = [];

    const createdFiles: string[] = [];

    try {
      for (const file of files) {
        if (!(file instanceof File)) {
          throw new Error("Invalid file.");
        }

        if (!isAllowedImageType(file.type)) {
          throw new Error("Only JPG, PNG, and WebP images are allowed.");
        }

        if (file.size > MAX_FILE_SIZE) {
          throw new Error("Each image must be 5MB or smaller.");
        }

        const buffer = Buffer.from(await file.arrayBuffer());

        if (!(await validateImage(buffer, file.type))) {
          throw new Error("One or more files are not valid images.");
        }

        const extension = ALLOWED_TYPES[file.type];
        const filename = `${randomUUID()}.${extension}`;
        const filePath = path.join(uploadDirectory, filename);

        await fs.writeFile(filePath, buffer, { flag: "wx" });
        createdFiles.push(filePath);

        uploaded.push({
          id: filename,
          name: file.name,
          type: file.type,
          size: file.size,
        });
      }
    } catch (error) {
      await Promise.all(
        createdFiles.map((filePath) =>
          fs.unlink(filePath).catch(() => undefined),
        ),
      );

      throw error;
    }

    return NextResponse.json({ uploaded });
  } catch (error) {
    console.error("Image upload error:", error);

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Image upload failed.",
      },
      { status: 500 },
    );
  }
}

// DELETE: Remove temporary images
export async function DELETE(request: Request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const filenames = body.filenames;

    if (!Array.isArray(filenames)) {
      return NextResponse.json(
        { error: "Invalid filenames." },
        { status: 400 },
      );
    }

    const uploadDirectory = path.join(STORAGE_ROOT, "temporary", user.id);

    for (const filename of filenames) {
      if (
        typeof filename !== "string" ||
        !/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(filename)
      ) {
        continue;
      }

      const filePath = path.join(uploadDirectory, filename);

      await fs.unlink(filePath).catch(() => undefined);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Image delete error:", error);

    return NextResponse.json(
      { error: "Unable to delete image." },
      { status: 500 },
    );
  }
}
