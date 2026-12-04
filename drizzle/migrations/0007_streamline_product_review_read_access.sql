DROP POLICY "Anyone can view approved product reviews" ON public.product_reviews;
DROP POLICY "Admins can view all product reviews" ON public.product_reviews;
CREATE POLICY "Anyone can view approved product reviews" ON public.product_reviews FOR SELECT TO anon USING (is_approved = true);
CREATE POLICY "Customers and admins can view approved product reviews" ON public.product_reviews FOR SELECT TO authenticated USING (is_approved = true OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));