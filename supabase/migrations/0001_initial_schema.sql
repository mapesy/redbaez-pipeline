-- redbaez-pipeline — initial schema
-- Run this once against your Supabase project via the SQL Editor

-- Enum: the pipeline stages a company moves through
create type pipeline_stage as enum (
  'reached_out',
  'replied',
  'meeting_set',
  'won',
  'lost',
  'dormant'
);

-- Enum: the kind of activity (email, DM, meeting, etc.)
create type activity_type as enum (
  'email',
  'linkedin',
  'call',
  'meeting',
  'note',
  'deck_sent'
);

-- Enum: direction of an activity (from us or to us)
create type activity_direction as enum (
  'outbound',
  'inbound'
);

-- Leads = companies / prospects we're tracking
create table leads (
  id           uuid primary key default gen_random_uuid(),
  company      text not null,
  website      text,
  sector       text,
  stage        pipeline_stage not null default 'reached_out',
  signal       text,
  signal_date  date,
  source       text,
  owner        text,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Contacts = individual people inside a lead company
create table contacts (
  id         uuid primary key default gen_random_uuid(),
  lead_id    uuid not null references leads(id) on delete cascade,
  full_name  text not null,
  role       text,
  email      text,
  linkedin   text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

-- Activities = every touch (email, DM, call, meeting, etc.)
create table activities (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references leads(id) on delete cascade,
  contact_id  uuid references contacts(id) on delete set null,
  type        activity_type not null,
  direction   activity_direction not null,
  subject     text,
  body        text,
  source      text,
  external_id text,
  occurred_at timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

-- Indexes for common queries
create index leads_stage_idx on leads(stage);
create index leads_updated_idx on leads(updated_at desc);
create index contacts_lead_id_idx on contacts(lead_id);
create index activities_lead_id_idx on activities(lead_id);
create index activities_occurred_idx on activities(occurred_at desc);

-- Trigger: keep leads.updated_at fresh
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger leads_set_updated_at
  before update on leads
  for each row execute function set_updated_at();

-- RLS: on for all tables. For Phase 1 we'll use a single authenticated user
-- (Chris), so the policy is simple: an authenticated user can do everything.
-- Multi-user tenancy comes later.
alter table leads enable row level security;
alter table contacts enable row level security;
alter table activities enable row level security;

create policy "authenticated users can do everything with leads"
  on leads for all to authenticated using (true) with check (true);

create policy "authenticated users can do everything with contacts"
  on contacts for all to authenticated using (true) with check (true);

create policy "authenticated users can do everything with activities"
  on activities for all to authenticated using (true) with check (true);
