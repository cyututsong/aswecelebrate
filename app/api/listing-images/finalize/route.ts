import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const STORAGE_ROOT = path.join(os.homedir(), "aswecelebrate-uploads");

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const vendorId = String(body.vendorId || "");
    const filenames: string[] = Array.isArray(body.filenames)
      ? body.filenames
      : [];

    if (!/^[0-9a-f-]{36}$/i.test(vendorId)) {
      return NextResponse.json(
        { error: "Invalid vendor ID." },
        { status: 400 },
      );
    }

    if (filenames.length < 5 || filenames.length > 10) {
      return NextResponse.json(
        { error: "A listing must have between 5 and 10 images." },
        { status: 400 },
      );
    }

    if (
      filenames.some((name) => !/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(name))
    ) {
      return NextResponse.json(
        { error: "Invalid image filename." },
        { status: 400 },
      );
    }

    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("id, owner_id")
      .eq("id", vendorId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (vendorError) throw vendorError;

    if (!vendor) {
      return NextResponse.json(
        { error: "You do not have permission to update this listing." },
        { status: 403 },
      );
    }

    const temporaryDirectory = path.join(STORAGE_ROOT, "temporary", user.id);

    const vendorDirectory = path.join(STORAGE_ROOT, "vendors", vendorId);

    await fs.mkdir(vendorDirectory, { recursive: true });

    const moved: {
      source: string;
      destination: string;
      storage_path: string;
    }[] = [];

    for (let index = 0; index < filenames.length; index++) {
      const filename = filenames[index];
      const source = path.join(temporaryDirectory, filename);
      const destination = path.join(vendorDirectory, filename);

      await fs.access(source);
      await fs.rename(source, destination);

      moved.push({
        source,
        destination,
        storage_path: `vendors/${vendorId}/${filename}`,
      });
    }

    const { error: insertError } = await supabase.from("vendor_media").insert(
      moved.map((file, index) => ({
        vendor_id: vendorId,
        storage_path: file.storage_path,
        media_type: "image",
        sort_order: index,
      })),
    );

    if (insertError) {
      // Roll back moved files if the database insert fails.
      await Promise.all(
        moved.map((file) => fs.rename(file.destination, file.source)),
      );
      throw insertError;
    }

    return NextResponse.json({
      success: true,
      count: moved.length,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to finalize listing images.",
      },
      { status: 400 },
    );
  }
}
