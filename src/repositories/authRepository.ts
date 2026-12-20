import { prisma } from "../prisma";

class AuthRepository {
    static findByEmail = async (email: string) => {
        return prisma.user.findUnique({
            where: { email },
        });
    }
    
    static register = async (name: string, email: string, password: string) => {
        return prisma.user.create({
            data: {
                name,
                email,
                password,
            },
            omit: { password: true }
        });
    }

}

export default AuthRepository;