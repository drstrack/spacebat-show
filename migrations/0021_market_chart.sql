-- Market charts for the public Markets page. Additive: a new table only.
-- 0020 renumbers memorabilia_frame. This file does not touch that table,
-- and it does not seed the two payroll charts. Daniel uploads those after deploy.
-- libSQL rewrites bigserial to integer. No ADD COLUMN. No Postgres-only types
-- beyond what memorabilia_frame already uses.

create table if not exists market_chart (
  id bigserial primary key,
  title text not null,
  caption text not null default '',
  alt_text text not null,
  url text not null,
  pathname text not null unique,
  original_url text,
  original_pathname text,
  width integer,
  height integer,
  sort_order integer not null,
  created_ms bigint not null,
  created_by text
);

create index if not exists market_chart_sort_idx on market_chart (sort_order, id);
