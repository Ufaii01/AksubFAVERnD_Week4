import { Request, Response, NextFunction } from "express";
import EmailService from "../services/emailService";
import { ok } from "../utils/response";

class EmailController {
    static sendEmail = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await EmailService.sendEmail(req.body);
            return ok(res, result, "Email sent successfully");
        } catch (error) {
            next(error);
        }
    };
}

export default EmailController;
