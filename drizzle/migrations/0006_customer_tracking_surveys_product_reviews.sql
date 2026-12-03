ALTER TABLE public.orders ADD COLUMN tracking_code text;
UPDATE public.orders SET tracking_code = 'TRIPLEA-' || upper(substr(replace(id::text, '-', ''), 1, 12)) WHERE tracking_code IS NULL;
ALTER TABLE public.orders ALTER COLUMN tracking_code SET DEFAULT ('TRIPLEA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)));
ALTER TABLE public.orders ALTER COLUMN tracking_code SET NOT NULL;
CREATE UNIQUE INDEX orders_tracking_code_uidx ON public.orders (tracking_code);

CREATE TABLE public.site_survey_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  customer_email text NOT NULL DEFAULT '',
  customer_phone text NOT NULL,
  service text NOT NULL,
  premises_type text NOT NULL DEFAULT '',
  location text NOT NULL,
  preferred_date date,
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'new',
  assigned_employee_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.site_survey_requests TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.site_survey_requests TO authenticated;
GRANT ALL ON public.site_survey_requests TO service_role;
ALTER TABLE public.site_survey_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can request a site survey" ON public.site_survey_requests FOR INSERT TO anon, authenticated WITH CHECK (
  length(trim(customer_name)) > 0 AND length(trim(customer_phone)) > 0 AND
  length(trim(service)) > 0 AND length(trim(location)) > 0 AND
  length(customer_name) <= 120 AND length(customer_phone) <= 30 AND
  length(service) <= 120 AND length(location) <= 255 AND length(notes) <= 2000
);
CREATE POLICY "Admins can view site survey requests" ON public.site_survey_requests FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can update site survey requests" ON public.site_survey_requests FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete site survey requests" ON public.site_survey_requests FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE INDEX site_survey_requests_created_at_idx ON public.site_survey_requests (created_at DESC);
CREATE INDEX site_survey_requests_assigned_employee_id_idx ON public.site_survey_requests (assigned_employee_id);

CREATE TABLE public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  rating smallint NOT NULL,
  title text NOT NULL DEFAULT '',
  content text NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_reviews_rating_range CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT product_reviews_order_product_unique UNIQUE (order_id, product_id)
);
GRANT SELECT ON public.product_reviews TO anon, authenticated;
GRANT UPDATE, DELETE ON public.product_reviews TO authenticated;
GRANT ALL ON public.product_reviews TO service_role;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view approved product reviews" ON public.product_reviews FOR SELECT TO anon, authenticated USING (is_approved = true);
CREATE POLICY "Admins can view all product reviews" ON public.product_reviews FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can update product reviews" ON public.product_reviews FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete product reviews" ON public.product_reviews FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE INDEX product_reviews_product_created_at_idx ON public.product_reviews (product_id, created_at DESC);