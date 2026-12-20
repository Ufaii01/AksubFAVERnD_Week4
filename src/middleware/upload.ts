import { multerConfig } from "../config/multer";

export const uploadEventImage = multerConfig.single("image");
