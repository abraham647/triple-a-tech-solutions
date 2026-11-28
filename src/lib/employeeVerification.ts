export type EmployeeVerificationStatus = "active" | "suspended" | "not_found";

export interface EmployeeVerificationRecord {
  is_active: boolean;
  released_at?: string | null;
}

export function getEmployeeVerificationStatus(
  employee: EmployeeVerificationRecord,
): EmployeeVerificationStatus {
  if (employee.released_at) return "not_found";
  return employee.is_active ? "active" : "suspended";
}

export function getEmployeeVerificationUrl(supabaseUrl: string, qrCode: string): string {
  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  const url = new URL(`${baseUrl}/functions/v1/verify-employee`);
  url.searchParams.set("qr_code", qrCode);
  return url.toString();
}
