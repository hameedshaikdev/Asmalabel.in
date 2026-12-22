-- Optional server-side SQL helper for auto-deleting payment screenshots older than 30 days.
-- (Note: AdminPanel.jsx also automatically purges >30-day screenshots whenever Admin opens.)
-- If your Supabase project has pg_cron enabled, you can schedule cleanup_expired_payment_screenshots() daily.

CREATE OR REPLACE FUNCTION cleanup_expired_payment_screenshots()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER := 0;
BEGIN
  WITH removed AS (
    DELETE FROM storage.objects
    WHERE bucket_id = 'payment-screenshots'
      AND created_at < NOW() - INTERVAL '30 days'
    RETURNING id
  )
  SELECT COUNT(*) INTO deleted_count FROM removed;

  UPDATE public.orders
  SET screenshot_url = NULL
  WHERE created_at < NOW() - INTERVAL '30 days'
    AND screenshot_url IS NOT NULL;

  RETURN deleted_count;
END;
$$;
