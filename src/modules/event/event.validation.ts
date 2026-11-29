import z from "zod";

const idParams = z.object({
  id: z
    .string()
    .refine(
      (value) => /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647,
      "Invalid id",
    ),
});

const requiredText = (field: string) =>
  z
    .string({ error: `${field} is required` })
    .trim()
    .min(1, `${field} is required`);

const dateField = z
  .string({ error: "Date is required" })
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date")
  .transform((value) => new Date(value).toISOString());

const totalSeatsField = z
  .number({ error: "Total seats must be a number" })
  .int("Total seats must be an integer")
  .positive("Total seats must be greater than 0")
  .max(2147483647, "Total seats is too large");

const priceField = z
  .number({ error: "Price must be a number" })
  .min(0, "Price must be 0 or greater")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
    "Price must have at most 2 decimal places",
  )
  .max(99999999.99, "Price is too large");

const eventBody = z.object({
  title: requiredText("Title"),
  description: requiredText("Description"),
  category: requiredText("Category"),
  date: dateField,
  location: requiredText("Location"),
  total_seats: totalSeatsField,
  price: priceField,
});

const updateEventBody = eventBody
  .extend({
    title: eventBody.shape.title.max(255, "Title must be 255 characters or fewer"),
    category: eventBody.shape.category.max(
      100,
      "Category must be 100 characters or fewer",
    ),
    location: eventBody.shape.location.max(
      255,
      "Location must be 255 characters or fewer",
    ),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required to update",
  });

const createEventSchema = z.object({
  body: z.preprocess((value) => value ?? {}, eventBody),
});

const updateEventSchema = z.object({
  params: idParams,
  body: z.preprocess((value) => value ?? {}, updateEventBody),
});

const getAllEventsSchema = z.object({
  query: z.object({
    search: z.string().optional(),
  }),
});

const eventIdSchema = z.object({
  params: idParams,
});

export const eventValidation = {
  createEventSchema,
  getAllEventsSchema,
  eventIdSchema,
  updateEventSchema,
};
