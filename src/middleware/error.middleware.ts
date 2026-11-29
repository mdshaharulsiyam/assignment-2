import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError.js";

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }

  if (err?.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "Duplicate entry",
    });
  }

  if (
    ["23514", "22P02", "23503", "22003", "22007", "22008"].includes(err?.code)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid input",
    });
  }

  console.error(err?.stack);

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
};

export default globalErrorHandler;
