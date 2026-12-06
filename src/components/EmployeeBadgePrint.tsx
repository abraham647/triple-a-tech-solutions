import { QRCodeSVG } from "qrcode.react";
import { getEmployeeVerificationUrl } from "@/lib/employeeVerification";

interface Props {
  employee: any | null;
}

const EmployeeBadgePrint = ({ employee }: Props) => {
  if (!employee) return null;
  const verifyUrl = getEmployeeVerificationUrl(employee.qr_code);

  return (
    <div id="employee-badge-print" className="employee-badge-print" aria-hidden="true">
      <article className="employee-badge-face employee-badge-front">
        <header className="employee-badge-header">
          <img src="/favicon.ico" alt="" />
          <div>
            <strong>Triple A Tech Solutions</strong>
            <span>Security &amp; Technology</span>
          </div>
        </header>
        <div className="employee-badge-front-content">
          <div className="employee-badge-photo">
            {employee.photo_url ? <img src={employee.photo_url} alt="" /> : <span>{String(employee.name ?? "T").slice(0, 1).toUpperCase()}</span>}
          </div>
          <div className="employee-badge-identity">
            <strong>{employee.name}</strong>
            <span>{employee.job_title || employee.role}</span>
            {employee.department && <small>{employee.department}</small>}
            <code>{employee.employee_code}</code>
          </div>
        </div>
        <footer className="employee-badge-footer">EMPLOYEE IDENTIFICATION</footer>
      </article>

      <article className="employee-badge-face employee-badge-back">
        <header className="employee-badge-back-title">Verify this employee</header>
        <div className="employee-badge-back-content">
          <QRCodeSVG value={verifyUrl} size={118} level="M" includeMargin />
          <div>
            <strong>{employee.name}</strong>
            <span>{employee.job_title || employee.role}</span>
            <code>{employee.employee_code}</code>
            <small>Scan to check current employment status.</small>
          </div>
        </div>
        <footer className="employee-badge-footer">tripleatechsolutions.co.ke</footer>
      </article>
    </div>
  );
};

export default EmployeeBadgePrint;