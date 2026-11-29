import type { TJwtPayload } from "./index.js";

declare global {
  namespace Express {
    interface Request {
      user?: TJwtPayload;
    }
  }
}
