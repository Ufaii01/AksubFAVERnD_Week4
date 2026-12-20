import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { registerSchema, loginSchema } from "../validations/authValidation";
import AuthRepository  from "../repositories/authRepository";
import AppError from "../utils/appError";
import EmailService from "./emailService";

class AuthService {
    static register = async (data: { name: string; email: string; password: string }) => {
        const validatedData = registerSchema.safeParse(data);
        if (!validatedData.success) {
            throw new AppError(validatedData.error.message, 400);
        }
        const existingUser = await AuthRepository.findByEmail(validatedData.data.email);
        if (existingUser) {
            throw new AppError("User already exists", 409);
        }
        const hashedPassword = await bcrypt.hash(validatedData.data.password, 10);
        const newUser = await AuthRepository.register(validatedData.data.name, validatedData.data.email, hashedPassword);

        // sengaja tidak di-await supaya response tidak menunggu server email
        void EmailService.sendWelcomeEmail(newUser.name, newUser.email);
        return newUser;
    }

    static login = async (data: { email: string; password: string }) => {
        const validatedData = loginSchema.safeParse(data);
        if (!validatedData.success) {
            throw new AppError(validatedData.error.message, 400);
        }
        const { email, password } = validatedData.data;
        const existingUser = await AuthRepository.findByEmail(email);
        if (!existingUser) {
            throw new AppError("Invalid email", 401);
        }

        const isPasswordValid = await bcrypt.compare(password, existingUser.password);
        if (!isPasswordValid) {
            throw new AppError("Invalid password", 401);
        }

        const token = jwt.sign(
            { id: existingUser.id, role: existingUser.role }, //payload
            process.env.JWT_SECRET as string, //signature
            { expiresIn: '1d' } //duration
        );
        
        return { token };
    }
}

export default AuthService;