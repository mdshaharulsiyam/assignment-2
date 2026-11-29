import z from "zod";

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

const createEventSchema = z.object({
  body: z.preprocess(
    (value) => value ?? {},
    z.object({
      title: requiredText("Title"),
      description: requiredText("Description"),
      category: requiredText("Category"),
      date: dateField,
      location: requiredText("Location"),
      total_seats: totalSeatsField,
      price: priceField,
    }),
  ),
});

export const eventValidation = {
  createEventSchema,
};
