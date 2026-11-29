import type { Role } from "../../types";

export interface ISignupUser {
  name: string;
  email: string;
  password: string;
  role?: Role | undefined;
}

export interface ILoginUser {
  email: string;
  password: string;
}
