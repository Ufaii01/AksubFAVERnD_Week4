import { transporter } from "../config/mailer";
import { emailSchema, EmailInput } from "../validations/emailValidation";
import AppError from "../utils/appError";

const sender = () => process.env.MAIL_FROM || "Evently <no-reply@evently.com>";

class EmailService {
    // Error ditangkap di sini supaya registrasi tetap berhasil walau email gagal.
    static sendWelcomeEmail = async (name: string, email: string) => {
        try {
            await transporter.sendMail({
                from: sender(),
                to: email,
                subject: "Selamat datang di Evently!",
                text: `Halo ${name},\n\nAkun kamu berhasil dibuat. Silakan login dan temukan event yang kamu suka.\n\nSalam,\nTim Evently`,
            });
        } catch (error) {
            console.error("Failed to send welcome email:", (error as Error).message);
        }
    };

    // Beda dengan welcome email: pengirim perlu tahu kalau email gagal, jadi error diteruskan.
    static sendEmail = async (data: EmailInput) => {
        const validatedData = emailSchema.safeParse(data);
        if (!validatedData.success) {
            throw new AppError(validatedData.error.message, 400);
        }
        const { to, subject, message } = validatedData.data;

        try {
            await transporter.sendMail({ from: sender(), to, subject, text: message });
        } catch (error) {
            console.error("Failed to send email:", (error as Error).message);
            throw new AppError("Failed to send email, please try again later", 502);
        }
        return { to, subject };
    };
}

export default EmailService;
