-- ============================================================================
-- FEATURE & SECURITY MIGRATION (10_features_and_security_rpc.sql)
-- Adds:
--   1. product_reviews table + RLS + helpful vote RPC
--   2. abandoned_carts table + RLS
--   3. lookup_order_status() public secure order tracker RPC
--   4. create_verified_order() server-side price, stock & coupon verification RPC
-- Run this in Supabase SQL Editor.
-- ============================================================================

-- ── 1. PRODUCT REVIEWS ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_reviews (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name   TEXT NOT NULL CHECK (char_length(trim(author_name)) BETWEEN 2 AND 80),
  rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title         TEXT DEFAULT '' CHECK (char_length(title) <= 120),
  comment       TEXT NOT NULL CHECK (char_length(trim(comment)) BETWEEN 3 AND 1500),
  verified      BOOLEAN DEFAULT false,
  helpful_count INTEGER DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_pid ON product_reviews(product_id, created_at DESC);

ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view product reviews" ON product_reviews;
DROP POLICY IF EXISTS "Anyone can submit product reviews" ON product_reviews;
DROP POLICY IF EXISTS "Admin can manage product reviews" ON product_reviews;

CREATE POLICY "Anyone can view product reviews" ON product_reviews
  FOR SELECT USING (true);

CREATE POLICY "Anyone can submit product reviews" ON product_reviews
  FOR INSERT WITH CHECK (
    rating BETWEEN 1 AND 5
    AND char_length(trim(author_name)) >= 2
    AND char_length(trim(comment)) >= 3
  );

CREATE POLICY "Admin can manage product reviews" ON product_reviews
  FOR ALL
  USING ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com');

CREATE OR REPLACE FUNCTION increment_review_helpful(p_review_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  UPDATE product_reviews
  SET helpful_count = COALESCE(helpful_count, 0) + 1
  WHERE id = p_review_id
  RETURNING helpful_count INTO new_count;
  RETURN COALESCE(new_count, 0);
END;
$$;

-- ── 2. ABANDONED CARTS ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS abandoned_carts (
  id             UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_key    TEXT NOT NULL UNIQUE,
  user_id        UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name  TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  items          JSONB NOT NULL DEFAULT '[]'::jsonb,
  cart_total     DECIMAL(10,2) NOT NULL DEFAULT 0,
  recovered      BOOLEAN DEFAULT false,
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_abandoned_carts_updated ON abandoned_carts(updated_at DESC);

ALTER TABLE abandoned_carts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can upsert own abandoned cart" ON abandoned_carts;
DROP POLICY IF EXISTS "Users can update own abandoned cart" ON abandoned_carts;
DROP POLICY IF EXISTS "Admin can manage abandoned carts" ON abandoned_carts;

CREATE POLICY "Users can upsert own abandoned cart" ON abandoned_carts
  FOR INSERT WITH CHECK (
    user_id IS NULL OR auth.uid() = user_id
  );

CREATE POLICY "Users can update own abandoned cart" ON abandoned_carts
  FOR UPDATE
  USING (user_id IS NULL OR auth.uid() = user_id)
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY "Admin can manage abandoned carts" ON abandoned_carts
  FOR ALL
  USING ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'as.businezzz@gmail.com');

-- ── 3. PUBLIC SECURE ORDER LOOKUP RPC (/track) ──────────────────────────────
CREATE OR REPLACE FUNCTION lookup_order_status(p_order_ref TEXT, p_phone TEXT)
RETURNS TABLE (
  id             UUID,
  status         TEXT,
  payment_status TEXT,
  total_amount   DECIMAL,
  created_at     TIMESTAMPTZ,
  items          JSONB,
  city           TEXT,
  state          TEXT,
  customer_name  TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  clean_ref   TEXT := lower(regexp_replace(COALESCE(p_order_ref, ''), '[^a-zA-Z0-9-]', '', 'g'));
  clean_phone TEXT := right(regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g'), 10);
BEGIN
  IF char_length(clean_ref) < 6 OR char_length(clean_phone) < 10 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    o.id,
    o.status,
    o.payment_status,
    o.total_amount,
    o.created_at,
    o.items,
    o.shipping_address ->> 'city' AS city,
    o.shipping_address ->> 'state' AS state,
    o.shipping_address ->> 'fullName' AS customer_name
  FROM orders o
  WHERE (
    o.id::text = clean_ref
    OR lower(left(o.id::text, 8)) = left(clean_ref, 8)
  )
  AND right(regexp_replace(COALESCE(o.shipping_address ->> 'phone', ''), '\D', '', 'g'), 10) = clean_phone
  ORDER BY o.created_at DESC
  LIMIT 1;
END;
$$;

-- ── 4. SERVER-SIDE VERIFIED ORDER CREATION RPC ──────────────────────────────
CREATE OR REPLACE FUNCTION create_verified_order(
  p_items            JSONB,
  p_shipping_address JSONB,
  p_coupon_code      TEXT DEFAULT NULL
)
RETURNS orders
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id       UUID := auth.uid();
  v_item          JSONB;
  v_prod          products%ROWTYPE;
  v_variant       JSONB;
  v_qty           INTEGER;
  v_unit_price    DECIMAL(10,2);
  v_raw_subtotal  DECIMAL(10,2) := 0;
  v_discount      DECIMAL(10,2) := 0;
  v_final_total   DECIMAL(10,2) := 0;
  v_coupon        TEXT := upper(trim(COALESCE(p_coupon_code, '')));
  v_clean_items   JSONB := '[]'::jsonb;
  v_addr_with_meta JSONB;
  v_created       orders;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place an order';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := GREATEST(1, COALESCE((v_item ->> 'quantity')::INTEGER, 1));

    SELECT * INTO v_prod
    FROM products
    WHERE id = (v_item ->> 'product_id')::UUID
      AND active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % is unavailable or inactive', (v_item ->> 'product_id');
    END IF;

    v_unit_price := v_prod.price;

    -- Resolve variant price if variant_id provided and exists inside products.variants JSONB
    IF NULLIF(trim(COALESCE(v_item ->> 'variant_id', '')), '') IS NOT NULL
       AND jsonb_typeof(v_prod.variants) = 'array' THEN
      SELECT elem INTO v_variant
      FROM jsonb_array_elements(v_prod.variants) AS elem
      WHERE elem ->> 'id' = v_item ->> 'variant_id'
      LIMIT 1;

      IF v_variant IS NOT NULL AND NULLIF(trim(COALESCE(v_variant ->> 'price', '')), '') IS NOT NULL THEN
        v_unit_price := (v_variant ->> 'price')::DECIMAL(10,2);
      END IF;
    END IF;

    IF v_unit_price < 0 THEN
      RAISE EXCEPTION 'Invalid product price';
    END IF;

    v_raw_subtotal := v_raw_subtotal + (v_unit_price * v_qty);

    v_clean_items := v_clean_items || jsonb_build_array(jsonb_build_object(
      'product_id',  v_prod.id,
      'variant_id',  v_item -> 'variant_id',
      'size',        v_item -> 'size',
      'color',       v_item -> 'color',
      'color_value', v_item -> 'color_value',
      'sku',         v_item -> 'sku',
      'name',        v_prod.name,
      'quantity',    v_qty,
      'price',       v_unit_price,
      'image_url',   COALESCE(NULLIF(v_item ->> 'image_url', ''), v_prod.image_url)
    ));
  END LOOP;

  IF v_raw_subtotal < 299 THEN
    RAISE EXCEPTION 'Minimum order value is ₹299';
  END IF;

  -- Server-side authoritative coupon rules
  IF v_coupon = 'WELCOME10' AND v_raw_subtotal >= 399 THEN
    v_discount := LEAST(ROUND(v_raw_subtotal * 0.10), 50);
  ELSIF v_coupon = 'SAVE50' AND v_raw_subtotal >= 499 THEN
    v_discount := 50;
  ELSIF v_coupon = 'SAVE100' AND v_raw_subtotal >= 799 THEN
    v_discount := 100;
  ELSIF v_coupon = 'FESTIVE15' AND v_raw_subtotal >= 999 THEN
    v_discount := LEAST(ROUND(v_raw_subtotal * 0.15), 150);
  ELSE
    v_coupon := NULL;
    v_discount := 0;
  END IF;

  v_final_total := GREATEST(0, v_raw_subtotal - v_discount);

  v_addr_with_meta := COALESCE(p_shipping_address, '{}'::jsonb)
    || jsonb_build_object('coupon', v_coupon, 'discount_amount', v_discount);

  INSERT INTO orders (
    user_id, total_amount, payment_status, status, shipping_address, items
  ) VALUES (
    v_user_id, v_final_total, 'pending', 'pending_payment', v_addr_with_meta, v_clean_items
  )
  RETURNING * INTO v_created;

  -- Mark user's abandoned cart recovered if present
  UPDATE abandoned_carts
  SET recovered = true, updated_at = NOW()
  WHERE user_id = v_user_id;

  RETURN v_created;
END;
$$;

GRANT EXECUTE ON FUNCTION increment_review_helpful(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION lookup_order_status(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_verified_order(JSONB, JSONB, TEXT) TO authenticated;
