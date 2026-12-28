insert into public.themes (id, name, slug, thumbnail_url, price) values
  ('9e160000-0000-4000-8000-000000000005', 'Jawa · Solo Putri', 'solo-putri', '/themes/solo-putri.webp', 89000),
  ('9e160000-0000-4000-8000-000000000006', 'Sunda · Siger', 'sunda-siger', '/themes/sunda-siger.webp', 89000),
  ('9e160000-0000-4000-8000-000000000007', 'Minang · Pesisir Padang', 'minang-pesisir', '/themes/minang-pesisir.webp', 89000),
  ('9e160000-0000-4000-8000-000000000008', 'Bugis · Lipa’ Sabbe', 'bugis-sabbe', '/themes/bugis-sabbe.webp', 89000)
on conflict (slug) do nothing;
