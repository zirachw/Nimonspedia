import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { BadRequestError } from "../utils/errors.js";

interface UploadResult {
  url: string;
}

export class UploadController {
  private uploadDir: string;
  private allowedTypes: string[];
  private maxFileSize: number;

  constructor(uploadDir: string) {
    this.uploadDir = uploadDir;
    this.allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    this.maxFileSize = 2 * 1024 * 1024; // 2MB
  }

  async uploadFile(file: any): Promise<UploadResult> {
    await fs.mkdir(this.uploadDir, { recursive: true });

    if (!file) {
      throw new BadRequestError("No file uploaded");
    }

    if (!this.allowedTypes.includes(file.mimetype)) {
      throw new BadRequestError("Invalid file type. Only JPEG, PNG, and WEBP are allowed");
    }

    const buffer = await file.toBuffer();

    if (buffer.length > this.maxFileSize) {
      throw new BadRequestError("File size exceeds 2MB limit");
    }

    const ext = path.extname(file.filename) || ".jpg";
    const filename = `${crypto.randomBytes(16).toString("hex")}${ext}`;
    const filepath = path.join(this.uploadDir, filename);

    await fs.writeFile(filepath, buffer);

    const url = `/uploads/chat/${filename}`;
    return { url };
  }
}
