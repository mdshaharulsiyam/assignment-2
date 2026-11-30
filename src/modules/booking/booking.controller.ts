import type { NextFunction, Request, Response } from "express";
import type { TJwtPayload } from "../../types/index.js";
import sendResponse from "../../utils/sendResponse.js";
import { bookingService } from "./booking.service.js";

const createBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as TJwtPayload;
    const result = await bookingService.createBookingIntoDB(req.body, user.id);

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getUserBookings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as TJwtPayload;
    const result = await bookingService.getUserBookingsFromDB(user.id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const user = req.user as TJwtPayload;
    const result = await bookingService.cancelBookingIntoDB(id, user.id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
