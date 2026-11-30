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

const limitedText = (field: string, limit: number) =>
  requiredText(field).refine(
    (value) => Array.from(value).length <= limit,
    `${field} must be ${limit} characters or fewer`,
  );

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
  title: limitedText("Title", 255),
  description: requiredText("Description"),
  category: limitedText("Category", 100),
  date: dateField,
  location: limitedText("Location", 255),
  total_seats: totalSeatsField,
  price: priceField,
});

const updateEventBody = eventBody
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
