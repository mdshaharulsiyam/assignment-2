import z from "zod";

const signupSchema = z.object({
  body: z.preprocess(
    (value) => value ?? {},
    z.object({
      name: z
        .string({ error: "Name is required" })
        .trim()
        .min(1, "Name is required")
        .refine(
          (value) => Array.from(value).length <= 255,
          "Name must be 255 characters or fewer",
        ),
      email: z
        .email({ error: "Invalid email address" })
        .max(255, "Email must be 255 characters or fewer"),
      password: z
        .string({ error: "Password is required" })
        .min(1, "Password is required"),
      role: z
        .enum(["attendee", "organizer"], {
          error: "Role must be either attendee or organizer",
        })
        .optional(),
    }),
  ),
});


const loginSchema = z.object({
  body: z.preprocess(
    (value) => value ?? {},
    z.object({
      email: z
        .email({ error: "Invalid email address" }),
      password: z
        .string({ error: "Password is required" })
        .min(1, "Password is required"),
    }),
  ),
});


export const authValidation = {
  signupSchema,
  loginSchema, 
};
