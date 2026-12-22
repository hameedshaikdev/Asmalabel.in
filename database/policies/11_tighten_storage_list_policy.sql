-- Tighten storage listing policies to resolve Supabase "Clients can list all files in this bucket" warning
-- Public buckets still serve files directly via /storage/v1/object/public/... without broad SELECT policies.

DROP POLICY IF EXISTS "Anyone can view product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can list product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can list payment screenshots" ON storage.objects;

-- Allow only logged-in admins/authenticated sessions to list files inside the dashboard
CREATE POLICY "Authenticated users can list product images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can list payment screenshots"
ON storage.objects FOR SELECT
USING (bucket_id = 'payment-screenshots' AND auth.role() = 'authenticated');
