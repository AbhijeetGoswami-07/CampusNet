/* Migration: Add property legal ownership metadata and allow providers to read their own pending/unverified listings. */
alter table public.listings
  add column if not exists legal_info jsonb;

do $$ begin
  create policy "Providers read own listings"
    on public.listings for select
    using (auth.uid() = owner_id);
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "Providers read own listing images"
    on public.listing_images for select
    using (exists (
      select 1 from public.listings
      where id = listing_id and owner_id = auth.uid()
    ));
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "Providers read own stored images"
    on storage.objects for select to authenticated
    using (bucket_id = 'listing-images' and name like (auth.uid()::text || '/%'));
exception when duplicate_object then null;
end $$;
