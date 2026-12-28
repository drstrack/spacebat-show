-- First-party site analytics. Additive only: page_view stays in place so the
-- existing /admin "Visits, 7 days" card keeps working. No raw IPs, emails, or
-- user ids are stored. visitor_hash is a daily rotating hash.

create table if not exists analytics_visit (
  id bigserial primary key,
  visitor_hash text not null,
  session_id text not null,
  path text not null,
  referrer_host text,
  referrer_url text,
  duration_ms integer,
  day date not null,
  created_at timestamptz not null default now()
);

create index if not exists analytics_visit_day_idx on analytics_visit (day);
create index if not exists analytics_visit_path_day_idx on analytics_visit (path, day);
create index if not exists analytics_visit_visitor_day_idx on analytics_visit (visitor_hash, day);

create table if not exists analytics_click (
  id bigserial primary key,
  visitor_hash text not null,
  session_id text not null,
  path text not null,
  target_href text not null,
  target_label text not null,
  category text not null,
  day date not null,
  created_at timestamptz not null default now()
);

create index if not exists analytics_click_day_idx on analytics_click (day);
create index if not exists analytics_click_category_day_idx on analytics_click (category, day);
create index if not exists analytics_click_target_day_idx on analytics_click (target_href, day);
