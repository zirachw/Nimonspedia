import type { FastifyInstance, FastifyRequest } from "fastify";
import { sessionMiddleware } from "../../middleware/session.js";
import { BadRequestError } from "../../utils/errors.js";
import { UploadController } from "../../controllers/UploadController.js";
import multipart from "@fastify/multipart";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In Docker, use shared volume. In dev, use local react/public folder
const UPLOAD_DIR = process.env.NODE_ENV === "production"
  ? "/var/www/uploads/chat"
  : path.join(__dirname, "../../../../react/public/uploads/chat");
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

export default async function uploadRoutes(fastify: FastifyInstance) {
  const uploadController = new UploadController(UPLOAD_DIR);

  await fastify.register(multipart, {
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: 1,
    },
  });

  fastify.post(
    "/api/upload/chat",
    { preHandler: [sessionMiddleware] },
    async (request: FastifyRequest, reply) => {
      try {
        const data = await request.file();
        const result = await uploadController.uploadFile(data);
        return reply.send({ success: true, data: result });
      } catch (error) {
        if (error instanceof BadRequestError) {
          throw error;
        }
        console.error("[Upload] Error:", error);
        throw new BadRequestError("Failed to upload file");
      }
    }
  );
}
