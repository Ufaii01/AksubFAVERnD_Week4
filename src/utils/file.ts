import fs from "fs/promises";
import path from "path";
import { UPLOAD_DIR } from "../config/multer";

// Kegagalan menghapus file hanya dicatat, supaya tidak menggagalkan request.
export const removeUpload = async (filePath?: string | null) => {
    if (!filePath) return;

    try {
        await fs.unlink(path.join(UPLOAD_DIR, path.basename(filePath)));
    } catch (error) {
        console.error(`Failed to delete upload ${filePath}:`, error);
    }
};
