ALTER TABLE public.employees
  ADD COLUMN employee_code text;

CREATE SEQUENCE public.employee_code_seq
  START WITH 1
  MINVALUE 1
  MAXVALUE 999
  NO CYCLE;

WITH numbered_employees AS (
  SELECT id, row_number() OVER (ORDER BY created_at, id) AS sequence_number
  FROM public.employees
)
UPDATE public.employees AS employee
SET employee_code = 'T3A' || lpad(numbered_employees.sequence_number::text, 3, '0') || 'S'
FROM numbered_employees
WHERE employee.id = numbered_employees.id;

SELECT setval(
  'public.employee_code_seq',
  COALESCE(max(substring(employee_code FROM 4 FOR 3)::integer), 0) + 1,
  false
)
FROM public.employees;

ALTER TABLE public.employees
  ALTER COLUMN employee_code SET NOT NULL,
  ADD CONSTRAINT employees_employee_code_format_check
    CHECK (employee_code ~ '^T3A[0-9]{3}S$'),
  ADD CONSTRAINT employees_employee_code_key UNIQUE (employee_code);

GRANT USAGE ON SEQUENCE public.employee_code_seq TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.assign_employee_code()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.employee_code := 'T3A' || lpad(nextval('public.employee_code_seq')::text, 3, '0') || 'S';
    RETURN NEW;
  END IF;

  IF NEW.employee_code IS DISTINCT FROM OLD.employee_code THEN
    RAISE EXCEPTION 'Employee ID cannot be changed';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER employees_assign_employee_code
BEFORE INSERT OR UPDATE OF employee_code ON public.employees
FOR EACH ROW
EXECUTE FUNCTION public.assign_employee_code();