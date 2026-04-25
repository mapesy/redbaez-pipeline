-- Add offering field to leads — distinguishes whether a discussion is about
-- AIDEN, Redbaez consulting, both, or unclear at the point of first contact.

create type offering as enum (
  'aiden',
  'redbaez',
  'both',
  'unclear'
);

alter table leads
  add column offering offering not null default 'unclear';

create index leads_offering_idx on leads(offering);
