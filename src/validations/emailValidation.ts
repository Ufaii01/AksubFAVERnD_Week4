import { z } from "zod";

export const emailSchema = z.object({
    to: z.string().email("Invalid email address"),
    subject: z.string().trim().min(1, "Subject is required").max(150, "Subject must be 150 characters or fewer"),
    message: z.string().trim().min(1, "Message is required").max(5000, "Message must be 5000 characters or fewer")
});

export type EmailInput = z.input<typeof emailSchema>;
