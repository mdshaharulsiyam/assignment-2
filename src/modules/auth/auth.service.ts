import bcrypt from "bcrypt";
import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { ISignupUser } from "./auth.interface";

const signupUserIntoDB = async (payload: ISignupUser) => {
  const { name, email, password, role = "attendee" } = payload;
  const passwordHash = await bcrypt.hash(password, 12);

  const { rows } = await pool.query(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (email) DO NOTHING
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, passwordHash, role],
  );

  const user = rows[0];
  if (!user) {
    throw new AppError(409, "Email already registered");
  }

  return user;
};

export const authService = {
  signupUserIntoDB,
};
