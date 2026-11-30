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

router.get(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.getUserBookings,
);

router.patch(
  "/:id/cancel",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validateRequest(bookingValidation.bookingIdSchema),
  bookingController.cancelBooking,
);

export const bookingRoute = router;
