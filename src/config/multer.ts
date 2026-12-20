import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";
import AppError from "../utils/appError";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const EXTENSIONS: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
};

const storage = multer.diskStorage({
    destination: UPLOAD_DIR,
    // ekstensi diambil dari mimetype, bukan dari nama file milik user
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
});

export const multerConfig = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
        if (!EXTENSIONS[file.mimetype]) {
            return cb(new AppError("Only JPG, PNG, or WEBP images are allowed", 400));
        }
        cb(null, true);
    },
});
