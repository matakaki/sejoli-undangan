insert into public.themes (id, name, slug, thumbnail_url, price)
values
  ('9e160000-0000-4000-8000-000000000011', 'Senja Linen', 'senja-linen', '/themes/minimalist.webp', 59000),
  ('9e160000-0000-4000-8000-000000000012', 'Teratai Pastel', 'teratai-pastel', '/themes/hortensia.webp', 69000),
  ('9e160000-0000-4000-8000-000000000013', 'Sakina Emerald', 'sakina-emerald', '/themes/hero.webp', 69000),
  ('9e160000-0000-4000-8000-000000000014', 'Love Folio', 'vintage-folio', '/themes/sejoli.webp', 69000),
  ('9e160000-0000-4000-8000-000000000015', 'Midnight Bloom', 'midnight-bloom', '/themes/kintamani.webp', 79000),
  ('9e160000-0000-4000-8000-000000000016', 'Pixel Love Quest', 'pixel-quest', '/themes/sumba.webp', 79000),
  ('9e160000-0000-4000-8000-000000000017', 'Cinnabar Royal', 'cinnabar-royal', '/themes/minang-pesisir.webp', 99000),
  ('9e160000-0000-4000-8000-000000000018', 'Velvet Overture', 'velvet-noir', '/themes/javanese.webp', 99000)
on conflict (slug) do nothing;
