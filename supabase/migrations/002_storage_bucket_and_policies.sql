-- ATLAZ: Storage bucket + policies for onboarding documents (run after 001).
-- Idempotent: safe to re-run in SQL editor (uses IF NOT EXISTS patterns where possible).

-- ---------------------------------------------------------------------------
-- Private bucket for supplier onboarding uploads (matches ONBOARDING_DOCUMENTS_BUCKET in app)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'onboarding-documents',
  'onboarding-documents',
  false,
  52428800, -- 50 MB
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/octet-stream'
  ]
)
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Storage RLS: service_role bypasses RLS; these policies are for authenticated
-- client access later. Server-side uploads (service role) work without them.
-- ---------------------------------------------------------------------------
drop policy if exists "onboarding_documents_insert_authenticated" on storage.objects;
drop policy if exists "onboarding_documents_select_authenticated" on storage.objects;
drop policy if exists "onboarding_documents_update_authenticated" on storage.objects;
drop policy if exists "onboarding_documents_delete_authenticated" on storage.objects;

create policy "onboarding_documents_insert_authenticated"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'onboarding-documents');

create policy "onboarding_documents_select_authenticated"
  on storage.objects for select to authenticated
  using (bucket_id = 'onboarding-documents');

create policy "onboarding_documents_update_authenticated"
  on storage.objects for update to authenticated
  using (bucket_id = 'onboarding-documents');

create policy "onboarding_documents_delete_authenticated"
  on storage.objects for delete to authenticated
  using (bucket_id = 'onboarding-documents');
