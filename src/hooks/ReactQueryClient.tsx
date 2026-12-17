import { QueryClient } from "@tanstack/react-query";

const MAX_RETRIES = 3;

/**
 * Retry only failures that might succeed on a second try: network errors,
 * timeouts and server (5xx) errors. A 4xx answer (not logged in, no access,
 * not found, invalid request) will be the same every time, and each retry
 * would only add another failed request to the browser console.
 */
export const shouldRetryQuery = (failureCount: number, error: unknown): boolean => {
  const status = (error as { status?: number } | null)?.status;
  if (typeof status === "number" && status >= 400 && status < 500) return false;
  return failureCount < MAX_RETRIES;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
    },
  },
});

export default queryClient;
