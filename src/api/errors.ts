import type { Schemas } from './client';

type Problem = Schemas['ProblemDetails'] | Schemas['HttpValidationProblemDetails'];

function isProblem(error: unknown): error is Problem {
  return typeof error === 'object' && error !== null && 'status' in error;
}

/** openapi-react-query throws the parsed error body: ProblemDetails for 4xx from the API. */
export function isNotFound(error: unknown): boolean {
  return isProblem(error) && error.status === 404;
}

export function errorMessage(error: unknown): string {
  if (error instanceof TypeError) return 'Could not reach the server. Check your connection.';
  if (isProblem(error)) return error.detail ?? error.title ?? `Request failed (${error.status})`;
  return 'Something went wrong.';
}
