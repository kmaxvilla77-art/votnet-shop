-- Votnet Shop — Supabase schema
-- Run this whole file in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run: tables use IF NOT EXISTS; seed insert only runs if products is empty.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  whats_inside jsonb default '[]'::jsonb,
  category text not null default 'eBooks',
  price numeric not null default 0,
  currency text not null default 'USD' check (currency in ('USD','NGN')),
  old_price numeric,
  badge text,
  rating numeric,
  reviews integer,
  image_url text,
  selar_url text default '',
  visible boolean not null default true,
  sort_order integer not null default 0,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_title text not null,
  category text,
  amount numeric not null,
  currency text not null default 'USD' check (currency in ('USD','NGN')),
  sale_date date not null default current_date,
  buyer_email text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.checkout_clicks (
  id uuid primary key default gen_random_uuid(),
  product_ref text,
  product_title text,
  created_at timestamptz not null default now()
);

create index if not exists products_visible_sort_idx on public.products (visible, sort_order);
create index if not exists sales_sale_date_idx on public.sales (sale_date desc);
create index if not exists checkout_clicks_created_idx on public.checkout_clicks (created_at desc);

-- Cover-art fields for the CSS product mockups (safe on existing databases).
alter table public.products add column if not exists cover text;
alter table public.products add column if not exists book text;
alter table public.products add column if not exists ink text;
alter table public.products add column if not exists art text;

-- Row Level Security ON with no public policies:
-- the website reads/writes only from the server using the service_role key (which bypasses RLS),
-- so browsers/anon keys cannot read or change your data directly.
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.checkout_clicks enable row level security;

-- Storage bucket for product images (public so shop images load for customers).
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

-- Seed the 12 starter products (only if the table is empty).
insert into public.products
  (title, description, whats_inside, category, price, currency, old_price, badge, rating, reviews, image_url, selar_url, visible, sort_order, color)
select title::text, description::text, whats_inside::jsonb, category::text, price::numeric, currency::text, old_price::numeric, badge::text, rating::numeric, reviews::integer, image_url::text, selar_url::text, visible::boolean, sort_order::integer, color::text from (values
  ('30-Day Glow Routine Planner', 'A gentle 30-day plan for glowing skin: daily routines, habit trackers and weekly check-ins you can follow on your phone.', '["30 daily glow routine pages", "Morning & night skincare tracker", "Water, sleep and habit tracker", "Weekly progress check-ins"]'::jsonb, 'Beauty', 12, 'USD', 18, 'BEST VALUE', 4.7, 312, NULL, '', true, 1, '#ffd6e0'),
  ('The Capsule Wardrobe Starter Guide', 'Build a small wardrobe that mixes and matches effortlessly, with starter lists for every budget.', '["Capsule wardrobe starter checklist", "30 outfit combinations", "Colour palette planner", "Shopping list by budget"]'::jsonb, 'Style', 19, 'USD', 29, 'BESTSELLER', 4.9, 184, NULL, '', true, 2, '#d9d4ff'),
  ('The Fresh Start Lifestyle Bundle', 'Five planners in one bundle for a calmer, more organized week — glow, meals, goals, mornings and style.', '["30-Day Glow Routine Planner", "Weekly Meal and Self-Care Planner", "Year of Goals Life Planner", "Morning Reset Journal", "Capsule Wardrobe Starter Guide"]'::jsonb, 'Wellness', 39, 'USD', 59, 'BUNDLE', 4.8, 141, NULL, '', true, 3, '#ffe3a3'),
  ('Weekly Meal and Self-Care Planner', 'Plan meals and self-care for the week ahead in one calm, printable PDF (22 pages).', '["Weekly meal planner pages", "Grocery list templates", "Self-care menu & tracker", "Mood and energy log"]'::jsonb, 'Wellness', 9, 'USD', NULL, NULL, 4.5, 119, NULL, '', true, 4, '#c8f2d4'),
  ('Year of Goals Life Planner', 'A full-year life planner (78 pages) to set goals, break them into months, and actually follow through.', '["Year vision & goals pages", "Monthly planning spreads", "Weekly priority planner", "Quarterly review pages"]'::jsonb, 'Wellness', 34, 'USD', NULL, NULL, 4.8, 77, NULL, '', true, 5, '#ffe9a8'),
  ('Outfit Formulas Handbook', 'Never stare at your wardrobe again: simple outfit formulas for work, weekends and occasions.', '["40+ outfit formulas", "Formula builder worksheets", "Seasonal outfit ideas", "Accessories cheat sheet"]'::jsonb, 'Style', 17, 'USD', NULL, NULL, 4.6, 73, NULL, '', true, 6, '#c3d4ff'),
  ('Hair Care by Hair Type', 'Find your hair type and follow a routine that actually fits it — wash days, products and protective styles.', '["Hair type finder quiz", "Routines by hair type", "Wash-day planner", "Product ingredient guide"]'::jsonb, 'Beauty', 14, 'USD', 21, NULL, 4.7, 96, NULL, '', true, 7, '#ffc7d9'),
  ('Personal Color and Style Guide', 'Discover the colours that make you glow and build outfits around them with confidence.', '["Personal colour season guide", "Colour palette cards", "Makeup shade matcher", "Wardrobe colour planner"]'::jsonb, 'Style', 15, 'USD', 24, NULL, 4.8, 88, NULL, '', true, 8, '#f3e2ff'),
  ('Skincare Routine Builder', 'Build a simple morning and night skincare routine step by step, without buying everything at once.', '["Routine builder worksheets", "Ingredient glossary", "AM/PM routine cards", "Skin progress tracker"]'::jsonb, 'Beauty', 11, 'USD', 16, 'NEW', 4.6, 154, NULL, '', true, 9, '#ffe0d1'),
  ('Morning Reset Journal', 'Start the day clear and calm with short guided journaling pages that take five minutes.', '["90 morning journal pages", "Gratitude & intention prompts", "Daily top-3 planner", "Weekly reflection pages"]'::jsonb, 'Wellness', 9, 'USD', 14, NULL, 4.7, 203, NULL, '', true, 10, '#d8f3dc'),
  ('WhatsApp Sales Pack for Nigerian Businesses', '100 copy-and-paste WhatsApp messages plus a 30-day Status calendar to turn chats into customers.', '["100 copy-and-paste sales messages", "30-day WhatsApp Status calendar", "Follow-up message scripts", "How-to-use guide"]'::jsonb, 'Business', 5000, 'NGN', NULL, NULL, NULL, NULL, NULL, '', true, 11, '#c8f2d4'),
  ('Content Calendar for Small Businesses', 'Plan a month of posts in one sitting with prompts, hooks and a simple weekly rhythm.', '["30-day content calendar", "Hook & caption prompts", "Weekly planning pages", "Post performance tracker"]'::jsonb, 'Business', 13, 'USD', 19, 'NEW', 4.6, 67, NULL, '', true, 12, '#ffe3a3')
) as seed(title, description, whats_inside, category, price, currency, old_price, badge, rating, reviews, image_url, selar_url, visible, sort_order, color)
where not exists (select 1 from public.products);
