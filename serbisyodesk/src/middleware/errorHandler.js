const { ApiError } = require('../utils/httpError');

/* Anything that did not match a registered route ends here. */
function notFound(req, res) {
  res.status(404).json({
    error: {
      code: 'ENDPOINT_NOT_FOUND',
      message: `No endpoint matches ${req.method} ${req.originalUrl}`,
    },
  });
}

/* Every error, deliberate or accidental, leaves through here. */
function errorHandler(err, req, res, next) {
  // Malformed JSON is caught by express.json() before our routes run.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'The request body is not valid JSON.',
      },
    });
  }

  if (err instanceof ApiError) {
    const payload = {
      error: {
        code: err.code,
        message: err.message,
      },
    };
    if (err.details) payload.error.details = err.details;
    return res.status(err.status).json(payload);
  }

  // Unexpected error: log it for us, but do not leak internals to the client.
  console.error('Unexpected error:', err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on the server. Please try again later.',
    },
  });
}

module.exports = { notFound, errorHandler };
