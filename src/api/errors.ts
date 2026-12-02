import type { Schemas } from './client';

type Problem = Schemas['ProblemDetails'] | Schemas['HttpValidationProblemDetails'];

function isProblem(error: unknown): error is Problem {
  return (
    typeof error === 'object' &&
    error !== null &&
    ('status' in error || 'title' in error || 'detail' in error)
  );
}

/** HTTP status of a failed request; the client middleware fills it in from the response. */
export function errorStatus(error: unknown): number | undefined {
  return isProblem(error) ? (error.status ?? undefined) : undefined;
}

/** openapi-react-query throws the parsed error body: ProblemDetails for 4xx from the API. */
export function isNotFound(error: unknown): boolean {
  return errorStatus(error) === 404;
}

export function errorMessage(error: unknown): string {
  if (error instanceof TypeError) return 'Could not reach the server. Check your connection.';
  if (isProblem(error)) {
    if (error.status != null && error.status >= 500 && !error.detail) {
      return 'The server is having trouble right now. Try again in a moment.';
    }
    return error.detail || error.title || `Request failed (${error.status ?? 'unknown status'})`;
  }
  return 'Something went wrong.';
}
