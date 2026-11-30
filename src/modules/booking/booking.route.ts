import { Router } from "express";
import auth from "../../middleware/auth.middleware.js";
import validateRequest from "../../middleware/validate.middleware.js";
import { USER_ROLE } from "../../types/index.js";
import { bookingController } from "./booking.controller.js";
import { bookingValidation } from "./booking.validation.js";

const router = Router();

router.post(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validateRequest(bookingValidation.createBookingSchema),
  bookingController.createBooking,
);

export const bookingRoute = router;
