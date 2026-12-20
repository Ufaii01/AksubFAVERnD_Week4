import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { unauthorized, forbidden } from "../utils/response";
import { TokenPayload } from "../types/index";

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return unauthorized(res, "Need Bearer token in Authorization header", "TOKEN_MISSING");
  }

  const token = authHeader.split(" ")[1]!;

  jwt.verify(token, process.env.JWT_SECRET as string, (err, decoded) => {
    if (err) {
      if (err instanceof jwt.TokenExpiredError) {
        return unauthorized(res, "Token expired, please login again", "TOKEN_EXPIRED");
      }
      return unauthorized(res, "Invalid token", "TOKEN_INVALID");
    }

    req.user = decoded as TokenPayload;
    next();
  });
};

export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return unauthorized(res, "Belum terautentikasi");
    }

    if (!roles.includes(req.user.role)) {
      return forbidden(res, "Akses ditolak: role tidak cukup");
    }

    next();
  };
};
