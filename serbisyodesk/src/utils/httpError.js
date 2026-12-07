/**
 * An error that the API deliberately returns to the client.
 * Anything else that is thrown becomes a generic 500.
 */
class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(code, message, details) {
    return new ApiError(400, code, message, details);
  }

  static notFound(message) {
    return new ApiError(404, 'RESOURCE_NOT_FOUND', message);
  }

  static conflict(code, message, details) {
    return new ApiError(409, code, message, details);
  }

  static unprocessable(message, details) {
    return new ApiError(422, 'VALIDATION_ERROR', message, details);
  }
}

module.exports = { ApiError };
