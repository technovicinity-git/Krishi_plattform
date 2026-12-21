-- Branding and page content the admin edits in the console (CMS group).
--
-- site_settings: one row per setting, e.g. 'branding' = { logo_en, logo_bn,
-- favicon } (storage paths in the public site-assets bucket). A missing row
-- or an empty value means "use the built-in file", so the site never loses
-- its logo.
--
-- cms_sections: page content, one row per page section, e.g.
-- ('home', 'hero') or ('privacy', 'body'). content holds both languages:
-- { "en": {...}, "bn": {...}, "image": "path" }. A missing row or field falls
-- back to the text shipped with the site.

create table if not exists public.site_settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.users(id) on delete set null
);

create table if not exists public.cms_sections (
  page        text not null,
  section     text not null,
  content     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.users(id) on delete set null,
  primary key (page, section)
);

alter table public.site_settings enable row level security;
alter table public.cms_sections  enable row level security;
grant all on public.site_settings, public.cms_sections to service_role;

-- Logos, favicon and CMS images. Public: they are shown on every page.
-- No SVG (it can carry scripts).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('site-assets', 'site-assets', true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp', 'image/x-icon', 'image/vnd.microsoft.icon'])
on conflict (id) do nothing;
