import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { config } from "./config.js";

export function requireBearerToken(req: Request, res: Response, next: NextFunction) {
  const header = req.header("authorization") ?? "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const expected = Buffer.from(config.bearerToken);
  const actual = Buffer.from(supplied);

  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

export function assertSafeFilePath(path: string): string {
  const normalized = path.trim().replace(/\\/g, "/");
  if (
    !normalized ||
    normalized.startsWith("/") ||
    normalized.includes("\0") ||
    normalized.split("/").some((part) => part === "." || part === "..") ||
    normalized.length > 500
  ) {
    throw new Error("Invalid file path.");
  }
  return normalized;
}