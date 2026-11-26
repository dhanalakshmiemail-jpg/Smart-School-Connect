export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: string = 'ERROR',
    public details?: unknown
  ) {
    super(message);
  }
  static badRequest(message: string, details?: unknown) { return new ApiError(400, message, 'BAD_REQUEST', details); }
  static unauthorized(message = 'Please sign in to continue.') { return new ApiError(401, message, 'UNAUTHORIZED'); }
  static forbidden(message = 'You do not have access to this.') { return new ApiError(403, message, 'FORBIDDEN'); }
  static notFound(message = 'Not found.') { return new ApiError(404, message, 'NOT_FOUND'); }
  static conflict(message: string) { return new ApiError(409, message, 'CONFLICT'); }
}
