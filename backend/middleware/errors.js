// Throw this in a route to answer with a clear message instead of a generic 500.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Request values must be plain strings (blocks things like {"$ne": null}).
export const asString = (value) => (typeof value === 'string' ? value.trim() : '');
