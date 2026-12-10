export interface FieldError {
  field: string;
  message: string;
}

/**
 * An error with an HTTP status code. Throw it anywhere in the request
 * pipeline and the global error handler turns it into a standard response.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors: FieldError[] | null;
  public readonly body: unknown;

  constructor(
    statusCode: number,
    message: string,
    options: { errors?: FieldError[]; body?: unknown } = {}
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = options.errors ?? null;
    this.body = options.body ?? null;
  }
}
