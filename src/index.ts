import express from "express";
import { UPLOAD_DIR } from "./config/multer";
import authRouter from "./routes/auth";
import eventRouter from "./routes/event";
import { errorHandler } from "./middleware/error";

const app = express();
const port = 3000;

app.use(express.json());
app.get("/", (req, res) => {
    res.redirect("/api/events");
});

app.use("/uploads", express.static(UPLOAD_DIR));
app.use("/api/auth", authRouter);
app.use("/api", eventRouter);
app.use(errorHandler);

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});

export default app;