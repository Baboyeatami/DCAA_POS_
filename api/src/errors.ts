import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export interface ApiErrorBody {
  code: string;
  message: string;
  retryable: boolean;
  fieldErrors?: Record<string, string[]>;
}

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryable = false,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function notFoundHandler(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  next(
    new AppError(
      404,
      "NOT_FOUND",
      `No route matches ${request.method} ${request.path}.`,
    ),
  );
}

export function errorHandler(
  error: unknown,
  request: Request,
  response: Response<ApiErrorBody>,
  _next: NextFunction,
): void {
  if (error instanceof ZodError) {
    const flattened = error.flatten();
    response.status(400).json({
      code: "VALIDATION_ERROR",
      message: "The request contains invalid values.",
      retryable: false,
      fieldErrors: flattened.fieldErrors as Record<string, string[]>,
    });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.status).json({
      code: error.code,
      message: error.message,
      retryable: error.retryable,
      ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
    });
    return;
  }

  request.log.error({ err: error }, "Unhandled request error");
  response.status(500).json({
    code: "INTERNAL_ERROR",
    message: "The server could not complete the request.",
    retryable: true,
  });
}
