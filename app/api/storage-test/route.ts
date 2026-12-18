import { NextResponse } from "next/server";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";

export async function GET() {
  return NextResponse.json({
    cwd: process.cwd(),
    home: os.homedir(),
    tmpdir: os.tmpdir(),
    directories: {
      home: path.resolve(os.homedir()),
      tmp: path.resolve(os.tmpdir()),
      parent: path.resolve(process.cwd(), ".."),
      grandparent: path.resolve(process.cwd(), "../.."),
    },
  });
}
