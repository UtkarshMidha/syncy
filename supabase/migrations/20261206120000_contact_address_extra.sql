-- Business cards and vCards carry more than we had columns for: a company address and anything extra
-- (second phone, fax, social handles, taglines).
alter table public.contacts add column if not exists address text, add column if not exists extra_info text;
