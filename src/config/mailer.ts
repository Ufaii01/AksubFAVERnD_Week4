import "dotenv/config";
import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST || "sandbox.smtp.mailtrap.io",
    port: Number(process.env.MAIL_PORT) || 2525,
    auth: {
        user: process.env.MAIL_USER || "",
        pass: process.env.MAIL_PASS || "",
    },
    connectionTimeout: 10_000,
});
