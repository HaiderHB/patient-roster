import type { ErrorRequestHandler } from "express";

/** An error the client caused or can act on. Anything else becomes a plain 500. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Field path ("address.zip") to message, for the form to show inline. */
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = () => new HttpError(404, "not_found", "Patient not found");

export const validationFailed = (fields: Record<string, string>) =>
  new HttpError(400, "validation_failed", "Some fields need attention", fields);

export const tooLarge = () => new HttpError(413, "too_large", "The request body is too large");

/** Every error leaves the API in one shape: { error: { code, message, fields? } }. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, fields: err.fields } });
    return;
  }

  // express.json() failures: malformed JSON (400) or a body over the size limit (413).
  const status = (err as { status?: number }).status;
  if ((err as { type?: string }).type && status && status >= 400 && status < 500) {
    const { code, message } = status === 413 ? tooLarge() : { code: "bad_request", message: "The request body could not be read" };
    res.status(status).json({ error: { code, message } });
    return;
  }

  // Log the error itself, never the request body: it may hold patient details.
  console.error(err);
  res.status(500).json({ error: { code: "internal", message: "Something went wrong" } });
};
