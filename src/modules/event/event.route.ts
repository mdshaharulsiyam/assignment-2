import { Router } from "express";
import { USER_ROLE } from "../../types";
import auth from "../../middleware/auth.middleware";
import validateRequest from "../../middleware/validate.middleware";
import { eventController } from "./event.controller";
import { eventValidation } from "./event.validation";

const router = Router();

router.post(
  "/",
  auth(USER_ROLE.organizer),
  validateRequest(eventValidation.createEventSchema),
  eventController.createEvent,
);

router.get(
  "/",
  validateRequest(eventValidation.getAllEventsSchema),
  eventController.getAllEvents,
);

router.get(
  "/:id",
  validateRequest(eventValidation.eventIdSchema),
  eventController.getSingleEvent,
);

router.patch(
  "/:id",
  auth(USER_ROLE.organizer, USER_ROLE.attendee),
  validateRequest(eventValidation.updateEventSchema),
  eventController.updateEvent,
);

router.delete(
  "/:id",
  auth(USER_ROLE.organizer, USER_ROLE.attendee),
  validateRequest(eventValidation.eventIdSchema),
  eventController.deleteEvent,
);

export const eventRoute = router;
