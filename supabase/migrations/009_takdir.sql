insert into public.themes (id, name, slug, thumbnail_url, price)
values ('9e160000-0000-4000-8000-000000000022', 'Bingkai Takdir', 'takdir', '/themes/takdir.webp', 89000)
on conflict (slug) do nothing;
