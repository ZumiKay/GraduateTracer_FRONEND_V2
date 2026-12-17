import { shouldRetryQuery } from "../hooks/ReactQueryClient";

describe("shouldRetryQuery", () => {
  test.each([400, 401, 403, 404, 409, 422])(
    "does not retry a %i: the answer won't change",
    (status) => {
      expect(shouldRetryQuery(0, { status })).toBe(false);
    },
  );

  test.each([500, 502, 503])("retries a %i server error", (status) => {
    expect(shouldRetryQuery(0, { status })).toBe(true);
  });

  test("retries network errors and timeouts (no status)", () => {
    expect(shouldRetryQuery(0, new Error("Network Error"))).toBe(true);
    expect(shouldRetryQuery(0, null)).toBe(true);
  });

  test("stops after 3 retries", () => {
    expect(shouldRetryQuery(2, { status: 500 })).toBe(true);
    expect(shouldRetryQuery(3, { status: 500 })).toBe(false);
  });
});
