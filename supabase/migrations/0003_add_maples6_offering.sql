-- Add 'maples6' as a fourth offering value.
-- Represents Chris pitched as a personal consultant under his Maples6 brand
-- (e.g. Pave Insight, Baller League, adMarketplace, 59a, Infinitum, Audiomob,
-- Simple Magic, Wiz Media, MTECH Europe, Zable, C&C Search).
-- Distinct from AIDEN (the platform), Redbaez (Tom + Chris consulting),
-- and Both (a Redbaez/AIDEN combined pitch).

alter type offering add value if not exists 'maples6';
