import bcrypt from "bcrypt";
import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import type { ILoginUser, ISignupUser } from "./auth.interface.js";
import config from "../../config/env.js";
import jwt, { type SignOptions } from "jsonwebtoken";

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


const loginUserIntoDB = async (payload: ILoginUser) => {
  const { email, password } = payload;

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
        `,
    [email],
  );
  if (user.rowCount === 0) {
    throw new AppError(401, "Invalid email or password");
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);

  if (!matchPassword) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as SignOptions["expiresIn"],
  } as SignOptions);

  return {
    token,
    user: {
      id: user.rows[0].id,
      name: user.rows[0].name,
      email: user.rows[0].email,
      role: user.rows[0].role,
    },
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};
