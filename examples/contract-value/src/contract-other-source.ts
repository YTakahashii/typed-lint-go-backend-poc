export type UsecaseResult<T, E> =
  | { type: "ok"; value: T }
  | { type: "error"; error: E };
