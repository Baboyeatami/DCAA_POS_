import type { Logger } from "pino";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        sessionId: number;
        userId: number;
        username: string;
        displayName: string;
        role: string;
        tokenHash: string;
      };
      log: Logger;
    }
  }
}

export {};
