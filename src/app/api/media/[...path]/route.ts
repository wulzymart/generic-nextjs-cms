import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { lookup } from "mime-types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const resolvedParams = await params;
    const filePath = resolvedParams.path.join("/");
    
    // Security check: prevent directory traversal
    if (filePath.includes("..")) {
      return new NextResponse("Invalid path", { status: 400 });
    }

    const publicDir = path.join(process.cwd(), "public");
    const mediaRoot = "media";
    const fullPath = path.join(publicDir, mediaRoot, filePath);

    // Check if file exists
    try {
      await fs.access(fullPath);
    } catch {
      return new NextResponse("File not found", { status: 404 });
    }

    // Get file stats and content
    const stats = await fs.stat(fullPath);
    
    // If it's a directory, we can't serve it as a file
    if (stats.isDirectory()) {
      return new NextResponse("Path is a directory", { status: 400 });
    }

    const fileBuffer = await fs.readFile(fullPath);
    const mimeType = lookup(fullPath) || "application/octet-stream";

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": mimeType,
        "Content-Length": stats.size.toString(),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Error serving file:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
