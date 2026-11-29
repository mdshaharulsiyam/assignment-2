export type Role = "attendee" | "organizer";

export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;

export type TJwtPayload = {
  id: number;
  role: Role;
};
