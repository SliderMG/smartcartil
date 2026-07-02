
CREATE POLICY "users read own coupon files" ON storage.objects FOR SELECT
  USING (bucket_id = 'coupons' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users insert own coupon files" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'coupons' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users update own coupon files" ON storage.objects FOR UPDATE
  USING (bucket_id = 'coupons' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users delete own coupon files" ON storage.objects FOR DELETE
  USING (bucket_id = 'coupons' AND auth.uid()::text = (storage.foldername(name))[1]);
