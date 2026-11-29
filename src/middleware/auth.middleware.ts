import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env.js";
import { pool } from "../config/db.js";
import type { Role } from "../types/index.js";
import AppError from "../utils/AppError.js";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        throw new AppError(401, "Unauthorized access!!");
      }

      const parts = authHeader.trim().split(/\s+/);
      let token: string | undefined;
      if (parts.length === 1) {
        token = parts[0];
      } else if (parts.length === 2 && parts[0]?.toLowerCase() === "bearer") {
        token = parts[1];
      }
      if (!token) {
        throw new AppError(401, "Unauthorized access!!");
      }

      let decode: JwtPayload;
      try {
        decode = jwt.verify(token, config.jwt_secret) as JwtPayload;
      } catch {
        throw new AppError(401, "Invalid or expired token!!");
      }

      const user = await pool.query(
        `
    SELECT id FROM users WHERE id=$1
    `,
        [decode.id],
      );
      if (user.rowCount === 0) {
        throw new AppError(401, "Unauthorized access!!");
      }

      if (roles.length && !roles.includes(decode.role)) {
        throw new AppError(403, "Forbidden!!");
      }

      req.user = { id: decode.id, role: decode.role };

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
