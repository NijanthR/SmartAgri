-- SmartAgri AI PostgreSQL Schema for Supabase

-- 1. User Settings & Farm Defaults
create table if not exists public.user_settings (
  id bigint generated always as identity primary key,
  profile_key text not null unique default 'default',
  full_name text not null default 'Nijanth',
  district text not null default 'Erode',
  farm_area_ha numeric(8, 2) not null default 2.50,
  soil_type text not null default 'Loamy',
  language text not null default 'English',
  theme text not null default 'light' check (theme in ('light', 'dark')),
  alerts_disease_pest boolean not null default true,
  alerts_weather boolean not null default true,
  alerts_calendar boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. AI Prediction History (Disease, Pest, Yield, Crop Recommendation)
create table if not exists public.prediction_history (
  id bigint generated always as identity primary key,
  crop text not null,
  task text not null check (task in ('Disease', 'Pest', 'Yield', 'Recommend')),
  result text not null,
  confidence numeric(5, 2) not null check (confidence >= 0 and confidence <= 100),
  district text not null default 'Erode',
  recorded_date date not null default current_date,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_prediction_history_task_created
  on public.prediction_history (task, created_at desc);

create index if not exists idx_prediction_history_district
  on public.prediction_history (district);

-- 3. Farming Calendar Notes & Reminders
create table if not exists public.calendar_notes (
  id bigint generated always as identity primary key,
  note_date date not null unique,
  note_text text not null check (char_length(trim(note_text)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_calendar_notes_date
  on public.calendar_notes (note_date);

-- 4. District Crop Suitability Rankings
create table if not exists public.district_crop_suitability (
  id bigint generated always as identity primary key,
  district text not null,
  rank smallint not null check (rank between 1 and 5),
  crop_name text not null,
  suitability_pct smallint not null check (suitability_pct between 0 and 100),
  unique (district, rank)
);

create index if not exists idx_district_crop_suitability_district
  on public.district_crop_suitability (district, rank);

-- Enable Row Level Security (FastAPI backend connects with postgres role)
alter table public.user_settings enable row level security;
alter table public.prediction_history enable row level security;
alter table public.calendar_notes enable row level security;
alter table public.district_crop_suitability enable row level security;

-- Seed default farmer profile if not present
insert into public.user_settings (profile_key, full_name, district, farm_area_ha, soil_type, language, theme)
values ('default', 'Nijanth', 'Erode', 2.50, 'Loamy', 'English', 'light')
on conflict (profile_key) do nothing;

-- Seed initial prediction history only when table is empty
insert into public.prediction_history (crop, task, result, confidence, district, recorded_date)
select v.crop, v.task, v.result, v.confidence, v.district, v.recorded_date::date
from (
  values
    ('Rice', 'Disease', 'Brown Spot', 93.70, 'Erode', '2026-12-26'),
    ('Maize', 'Pest', 'Fall Armyworm', 95.10, 'Erode', '2026-12-25'),
    ('Rice', 'Yield', '4,280 kg/ha', 92.80, 'Erode', '2026-12-24'),
    ('Rice', 'Recommend', 'Top Match (94%)', 94.00, 'Coimbatore', '2026-12-23'),
    ('Cotton', 'Pest', 'Silverleaf Whitefly', 94.40, 'Salem', '2026-12-21'),
    ('Groundnut', 'Recommend', 'Suitable (89%)', 89.40, 'Coimbatore', '2026-12-19'),
    ('Maize', 'Disease', 'Common Leaf Rust', 95.30, 'Thanjavur', '2026-12-17'),
    ('Maize', 'Yield', '5,620 kg/ha', 93.20, 'Madurai', '2026-12-15')
) as v(crop, task, result, confidence, district, recorded_date)
where not exists (select 1 from public.prediction_history limit 1);
