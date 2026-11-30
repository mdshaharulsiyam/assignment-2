import z from "zod";

const createBookingSchema = z.object({
  body: z.preprocess(
    (value) => value ?? {},
    z.object({
      event_id: z
        .number({ error: "Event id must be a number" })
        .int("Event id must be an integer")
        .positive("Event id must be a positive integer")
        .max(2147483647, "Invalid event id"),
      tickets_booked: z
        .number({ error: "Tickets booked must be a number" })
        .int("Tickets booked must be an integer")
        .min(1, "Must be at least 1")
        .max(2147483647, "Tickets booked is too large"),
    }),
  ),
});

const bookingIdSchema = z.object({
  params: z.object({
    id: z.string().refine(
      (value) => /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647,
      "Invalid id",
    ),
  }),
});

export const bookingValidation = {
  createBookingSchema,
  bookingIdSchema,
};
