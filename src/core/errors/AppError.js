// created by Lakshit Desai
class AppError extends Error {
  constructor(
    code,
    message,
    { status, cause, retryable = false, details } = {},
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.cause = cause;
    this.retryable = retryable;
    this.details = details;
    this.type = details?.type;
  }
}
const statusCodes = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  408: 'TIMEOUT',
  409: 'CONFLICT',
  422: 'VALIDATION',
  429: 'RATE_LIMITED',
  500: 'SERVER_ERROR',
  502: 'BAD_GATEWAY',
  503: 'UNAVAILABLE',
  504: 'TIMEOUT',
};
function normalizeError(error) {
  if (error instanceof AppError) return error;
  if (error.code === 'ERR_CANCELED' || error.name === 'AbortError')
    return new AppError('CANCELED', 'Request canceled');
  const status = error.response?.status;
  const code =
    statusCodes[status] ||
    (status
      ? 'HTTP_ERROR'
      : error.code === 'ECONNABORTED'
        ? 'TIMEOUT'
        : 'NETWORK');
  const detail = error.response?.data?.detail;
  const serviceMessage =
    typeof detail?.msg === 'string'
      ? detail.msg
      : typeof detail === 'string'
        ? detail
        : typeof detail?.message === 'string'
          ? detail.message
          : Array.isArray(detail)
            ? detail
                .map(item => item.msg)
                .filter(Boolean)
                .join('\n')
            : null;
  return new AppError(
    code,
    serviceMessage?.slice(0, 2000) ||
      (status ? `Request failed (${status})` : 'Unable to reach the service'),
    {
      status,
      cause: error,
      retryable: !status || [408, 429, 500, 502, 503, 504].includes(status),
      details: detail && typeof detail === 'object' ? detail : undefined,
    },
  );
}
module.exports = { AppError, normalizeError };
