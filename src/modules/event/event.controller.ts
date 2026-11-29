import type { NextFunction, Request, Response } from "express";
import type { TJwtPayload } from "../../types";
import sendResponse from "../../utils/sendResponse";
import { eventService } from "./event.service";

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as TJwtPayload;
    const result = await eventService.createEventIntoDB(req.body, user.id);

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};


export const eventController = {
  createEvent,
};
