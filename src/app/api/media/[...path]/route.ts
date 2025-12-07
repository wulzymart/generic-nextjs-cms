import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { lookup } from "mime-types";
import {
  rateLimiter,
  RATE_LIMITS,
  getClientIp,
} from "@/lib/security/rate-limiter";
import {
  logPathTraversalAttempt,
  logSuspiciousActivity,
} from "@/lib/security/audit-logger";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const MEDIA_ROOT = path.join(PUBLIC_DIR, "media");

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const ip = getClientIp(request);

  // Rate limiting
  const { limited } = await rateLimiter.check(ip, RATE_LIMITS.API);
  if (limited) {
    return new NextResponse("Too many requests", { status: 429 });
  }

  try {
    const resolvedParams = await params;
    const filePath = resolvedParams.path.join("/");

    // Security check: prevent directory traversal
    if (
      filePath.includes("..") ||
      filePath.includes("~") ||
      filePath.includes("\x00")
    ) {
      logPathTraversalAttempt(filePath, ip);
      return new NextResponse("Invalid path", { status: 400 });
    }

    // Resolve the full path and ensure it's within MEDIA_ROOT
    const fullPath = path.resolve(MEDIA_ROOT, filePath);

    // Critical: Verify the resolved path is still within MEDIA_ROOT
    if (!fullPath.startsWith(MEDIA_ROOT)) {
      logPathTraversalAttempt(filePath, ip);
      return new NextResponse("Invalid path", { status: 400 });
    }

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
      logSuspiciousActivity(
        "Attempted to access directory as file",
        undefined,
        ip,
        { path: filePath }
      );
      return new NextResponse("Path is a directory", { status: 400 });
    }

    const fileBuffer = await fs.readFile(fullPath);
    const mimeType = lookup(fullPath) || "application/octet-stream";

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": mimeType,
        "Content-Length": stats.size.toString(),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Error serving file:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
