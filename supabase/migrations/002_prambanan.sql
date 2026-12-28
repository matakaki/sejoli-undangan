insert into public.themes (id, name, slug, thumbnail_url, price)
values ('9e160000-0000-4000-8000-000000000004', 'Prambanan Sinematik', 'prambanan', '/themes/prambanan.webp', 89000)
on conflict (slug) do nothing;
