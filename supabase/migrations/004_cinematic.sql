insert into public.themes (id, name, slug, thumbnail_url, price)
values
  ('9e160000-0000-4000-8000-000000000009', 'Senja di Sumba', 'sumba', '/themes/sumba.webp', 89000),
  ('9e160000-0000-4000-8000-000000000010', 'Kabut Kintamani', 'kintamani', '/themes/kintamani.webp', 89000)
on conflict (slug) do nothing;
