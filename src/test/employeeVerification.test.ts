import { describe, expect, it } from "vitest";
import { getEmployeeVerificationStatus, getEmployeeVerificationUrl } from "@/lib/employeeVerification";

describe("employee QR verification status", () => {
  it("shows active records as active", () => {
    expect(getEmployeeVerificationStatus({ is_active: true })).toBe("active");
  });

  it("shows inactive, non-released records as suspended", () => {
    expect(getEmployeeVerificationStatus({ is_active: false })).toBe("suspended");
  });

  it("treats released employees as not found", () => {
    expect(getEmployeeVerificationStatus({ is_active: false, released_at: "2026-01-01T00:00:00Z" })).toBe("not_found");
  });

  it("creates a public website verification URL for QR codes", () => {
    expect(getEmployeeVerificationUrl("550e8400-e29b-41d4-a716-446655440000"))
      .toBe("https://www.tripleatechsolutions.co.ke/verify/550e8400-e29b-41d4-a716-446655440000");
  });
});