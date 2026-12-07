export type ErrorCode =
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'BAD_REQUEST'
  | 'CONFLICT'
  | 'NOTHING_TO_UNDO'
  | 'WRONG_STATUS'

export class GameError extends Error {
  code: ErrorCode

  constructor(code: ErrorCode, message?: string) {
    super(message ?? code)
    this.name = 'GameError'
    this.code = code
  }
}

const STATUS: Record<ErrorCode, number> = {
  NOT_FOUND: 404,
  FORBIDDEN: 403,
  BAD_REQUEST: 400,
  CONFLICT: 409,
  NOTHING_TO_UNDO: 409,
  WRONG_STATUS: 409,
}

export function httpStatus(code: ErrorCode): number {
  return STATUS[code]
}
