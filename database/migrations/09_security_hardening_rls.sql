-- ============================================================================
-- SECURITY HARDENING RLS MIGRATION (09_security_hardening_rls.sql)
-- Fixes critical privilege escalation & order tampering vulnerabilities.
-- Run this in Supabase SQL Editor on your production & staging projects.
-- ============================================================================

-- 1. PRODUCTS TABLE: Only admin can create, update, or delete products
DROP POLICY IF EXISTS "Authenticated users can manage products" ON products;
DROP POLICY IF EXISTS "Anyone can view active products" ON products;
DROP POLICY IF EXISTS "Admin can manage products" ON products;

CREATE POLICY "Anyone can view active products" ON products
  FOR SELECT USING (
    active = true
    OR (auth.jwt() ->> 'email') = 'as.businezzz@gmail.com'
  );

CREATE POLICY "Admin can manage products" ON products
  FOR ALL
  USING ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com');

-- 2. ORDERS TABLE: Prevent buyers from self-verifying payments or tampering totals
DROP POLICY IF EXISTS "Users can view own orders" ON orders;
DROP POLICY IF EXISTS "Users can create own orders" ON orders;
DROP POLICY IF EXISTS "Admin can update orders" ON orders;
DROP POLICY IF EXISTS "Users can submit payment proof" ON orders;
DROP POLICY IF EXISTS "Admin can delete orders" ON orders;

CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (
    auth.uid() = user_id
    OR (auth.jwt() ->> 'email') = 'as.businezzz@gmail.com'
  );

CREATE POLICY "Users can create own orders" ON orders
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND payment_status = 'pending'
    AND status = 'pending_payment'
    AND total_amount >= 0
  );

-- Buyers may ONLY update their own pending order to submit payment proof (cannot self-verify or alter totals)
CREATE POLICY "Users can submit payment proof" ON orders
  FOR UPDATE
  USING (
    auth.uid() = user_id
    AND payment_status IN ('pending', 'submitted')
  )
  WITH CHECK (
    auth.uid() = user_id
    AND payment_status IN ('pending', 'submitted')
    AND status IN ('pending_payment', 'payment_submitted')
  );

-- Admin has full update & delete authority over orders
CREATE POLICY "Admin can update orders" ON orders
  FOR UPDATE
  USING ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com');

CREATE POLICY "Admin can delete orders" ON orders
  FOR DELETE
  USING ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com');

-- Trigger to prevent buyers from modifying total_amount, items, or verified_by after order creation
CREATE OR REPLACE FUNCTION prevent_order_tampering()
RETURNS TRIGGER AS $$
BEGIN
  IF (auth.jwt() ->> 'email') IS DISTINCT FROM 'as.businezzz@gmail.com' THEN
    IF NEW.total_amount IS DISTINCT FROM OLD.total_amount
       OR NEW.items IS DISTINCT FROM OLD.items
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
      RAISE EXCEPTION 'Unauthorized modification of protected order fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_order_tampering ON orders;
CREATE TRIGGER trg_prevent_order_tampering
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION prevent_order_tampering();

-- 3. SOCIAL MEDIA STATS: Only admin can update links/follower counts
DROP POLICY IF EXISTS "Allow admins to update social media stats" ON social_media_stats;
CREATE POLICY "Allow admins to update social media stats"
  ON social_media_stats FOR ALL
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com');

-- 4. HOMEPAGE CMS: Public read, Admin-only write
CREATE TABLE IF NOT EXISTS homepage_cms (
  id TEXT PRIMARY KEY,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE homepage_cms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read published cms" ON homepage_cms;
DROP POLICY IF EXISTS "Admin can manage homepage cms" ON homepage_cms;

CREATE POLICY "Anyone can read published cms" ON homepage_cms
  FOR SELECT USING (true);

CREATE POLICY "Admin can manage homepage cms" ON homepage_cms
  FOR ALL
  USING ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com');

-- 5. STORAGE POLICIES: Restrict product-images writes strictly to Admin
DROP POLICY IF EXISTS "Authenticated users can upload images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete images" ON storage.objects;

CREATE POLICY "Admin can upload product images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'product-images'
    AND (auth.jwt() ->> 'email') = 'as.businezzz@gmail.com'
  );

CREATE POLICY "Admin can update product images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'product-images'
    AND (auth.jwt() ->> 'email') = 'as.businezzz@gmail.com'
  );

CREATE POLICY "Admin can delete product images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'product-images'
    AND (auth.jwt() ->> 'email') = 'as.businezzz@gmail.com'
  );

-- Verify active policies
SELECT tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('products', 'orders', 'social_media_stats', 'homepage_cms')
ORDER BY tablename, policyname;
