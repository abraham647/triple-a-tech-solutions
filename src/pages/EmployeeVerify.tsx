import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, XCircle, User } from "lucide-react";
import { getEmployeeVerificationStatus, isEmployeeCode } from "@/lib/employeeVerification";

type VerifiedEmployee = {
  employee_code: string;
  name: string;
  role: string;
  job_title: string | null;
  department: string | null;
  photo_url: string | null;
  hired_at: string;
  is_active: boolean;
  released_at?: string | null;
};

const EmployeeVerify = () => {
  const { qrCode } = useParams();
  const [employee, setEmployee] = useState<VerifiedEmployee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const verify = async () => {
      if (!qrCode) { setError("Invalid QR code"); setLoading(false); return; }
      const { data, error: err } = await supabase.functions.invoke("verify-employee", {
        body: { qr_code: qrCode },
      });
      const record = (data as { employee?: VerifiedEmployee | null } | null)?.employee;

      if (err || !record) {
        setError("Employee not found.");
      } else if (getEmployeeVerificationStatus(record) === "not_found" || !isEmployeeCode(record.employee_code)) {
        setError("Employee not found.");
      } else {
        setEmployee(record);
      }

      setLoading(false);
    };
    verify();
  }, [qrCode]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary font-display">Verifying...</div>
      </div>
    );
  }

  const employeeStatus = employee ? getEmployeeVerificationStatus(employee) : null;
  const hiredDate = employee ? new Date(employee.hired_at) : null;
  const hiredDateLabel = hiredDate && !Number.isNaN(hiredDate.getTime())
    ? hiredDate.toLocaleDateString()
    : null;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <img src="/favicon.ico?employee-logo=1" alt="Triple A Tech Solutions logo" className="w-24 h-24 object-contain mx-auto mb-2" />
          <h1 className="font-display font-bold text-xl">Employee Verification</h1>
          <p className="text-muted-foreground text-sm">Triple A Tech Solutions</p>
        </div>

        {error ? (
          <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-6 text-center">
            <XCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
            <h2 className="font-semibold text-lg mb-1">Verification Failed</h2>
            <p className="text-muted-foreground text-sm">{error}</p>
          </div>
        ) : employee && (
          <div className="bg-card border border-primary/30 rounded-xl p-6 text-center">
            {employeeStatus === "active" ? (
              <CheckCircle className="w-12 h-12 text-primary mx-auto mb-3" />
            ) : (
              <XCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
            )}
            <h2 className={`font-semibold text-lg mb-4 ${employeeStatus === "active" ? "text-primary" : "text-destructive"}`}>
              {employeeStatus === "active" ? "Verified Employee" : "Suspended Employee"}
            </h2>
            
            {employee.photo_url ? (
              <img src={employee.photo_url} alt={employee.name} className="w-24 h-24 rounded-full mx-auto mb-4 object-cover border-2 border-primary/30" />
            ) : (
              <div className="w-24 h-24 rounded-full mx-auto mb-4 bg-primary/10 flex items-center justify-center">
                <User className="w-10 h-10 text-primary" />
              </div>
            )}

            <h3 className="font-display font-bold text-xl">{employee.name}</h3>
            <p className="text-primary font-medium">{employee.job_title || employee.role}</p>
            <dl className="mt-5 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-t border-border pt-4 text-left text-sm">
              <dt className="text-muted-foreground">Employee ID</dt>
              <dd className="min-w-0 break-all font-mono text-xs">{employee.employee_code}</dd>
              {employee.department && <>
                <dt className="text-muted-foreground">Department</dt>
                <dd className="min-w-0 break-words">{employee.department}</dd>
              </>}
              {employee.job_title && employee.job_title !== employee.role && <>
                <dt className="text-muted-foreground">Role</dt>
                <dd className="min-w-0 break-words">{employee.role}</dd>
              </>}
              {hiredDateLabel && <>
                <dt className="text-muted-foreground">Employed since</dt>
                <dd>{hiredDateLabel}</dd>
              </>}
            </dl>
            <div className={`mt-4 px-3 py-1.5 rounded-full text-xs font-semibold inline-block ${employeeStatus === "active" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
              {employeeStatus === "active" ? "Active Employee" : "Suspended — Not Active"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeVerify;
