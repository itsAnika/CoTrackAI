/* Typed API errors. `code` is a stable identifier the frontend translates (EN/BN). */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message || code)
    this.status = status
    this.code = code
    this.details = details
  }
}

export const badRequest = (code, details) => new ApiError(400, code, code, details)
export const unauthorized = (code = 'UNAUTHORIZED') => new ApiError(401, code)
export const notFound = (code = 'NOT_FOUND') => new ApiError(404, code)
export const conflict = (code) => new ApiError(409, code)

/* Wrap async route handlers so rejections reach the error middleware. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
