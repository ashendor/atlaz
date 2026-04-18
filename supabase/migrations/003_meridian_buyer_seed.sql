-- Demo buyer for invoice discounting onboarding tests (seed script also upserts this id).
-- Safe to re-run: keeps Meridian active and name stable.

insert into public.entities (id, kind, legal_name, country, lei, annual_invoice_volume_usd, active)
values (
  '22222222-2222-4222-8222-222222222201',
  'buyer',
  'Meridian Procurement Ltd',
  'GB',
  '549300MERIDIAN00000001',
  25000000,
  true
)
on conflict (id) do update set
  legal_name = excluded.legal_name,
  country = excluded.country,
  active = excluded.active;
