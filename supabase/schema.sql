-- ============================================================
-- AI Visual Learning Platform - Supabase Database Schema
-- Run this in the Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
create table if not exists profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text,
  email text unique not null,
  avatar_url text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- ============================================================
-- COURSES
-- ============================================================
create table if not exists courses (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  description text,
  education_level text,
  status text default 'created' check (status in ('created','processing','outline_ready','generating','ready','failed')),
  total_lessons integer default 0,
  completed_lessons integer default 0,
  thumbnail_url text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table courses add column if not exists education_level text;

-- ============================================================
-- DOCUMENTS
-- ============================================================
create table if not exists documents (
  id uuid default uuid_generate_v4() primary key,
  course_id uuid references courses(id) on delete cascade not null,
  filename text not null,
  file_type text not null check (file_type in ('pdf','ppt','pptx','docx','epub')),
  storage_path text not null,
  file_size bigint default 0,
  processing_status text default 'pending' check (processing_status in ('pending','processing','completed','failed')),
  page_count integer,
  extracted_content jsonb,
  created_at timestamptz default now() not null
);

-- ============================================================
-- CHAPTERS
-- ============================================================
create table if not exists chapters (
  id uuid default uuid_generate_v4() primary key,
  course_id uuid references courses(id) on delete cascade not null,
  title text not null,
  description text,
  position integer not null default 0,
  created_at timestamptz default now() not null
);

-- ============================================================
-- LESSONS
-- ============================================================
create table if not exists lessons (
  id uuid default uuid_generate_v4() primary key,
  chapter_id uuid references chapters(id) on delete cascade not null,
  title text not null,
  description text,
  learning_objectives jsonb default '[]',
  lesson_script jsonb,
  animation_data jsonb,
  source_references jsonb default '[]',
  video_url text,
  thumbnail_url text,
  duration integer default 0,
  generation_status text default 'queued' check (generation_status in ('queued','processing','script_generated','audio_generated','rendering','completed','failed')),
  position integer not null default 0,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- ============================================================
-- QUIZZES
-- ============================================================
create table if not exists quizzes (
  id uuid default uuid_generate_v4() primary key,
  lesson_id uuid references lessons(id) on delete cascade not null,
  title text not null,
  questions jsonb not null default '[]',
  created_at timestamptz default now() not null
);

-- ============================================================
-- QUIZ ATTEMPTS
-- ============================================================
create table if not exists quiz_attempts (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  quiz_id uuid references quizzes(id) on delete cascade not null,
  score integer not null default 0,
  total_questions integer not null default 0,
  answers jsonb default '[]',
  completed_at timestamptz default now() not null
);

-- ============================================================
-- FLASHCARDS
-- ============================================================
create table if not exists flashcards (
  id uuid default uuid_generate_v4() primary key,
  lesson_id uuid references lessons(id) on delete cascade not null,
  front text not null,
  back text not null,
  card_type text default 'definition' check (card_type in ('definition','formula','concept','comparison','fact')),
  created_at timestamptz default now() not null
);

-- ============================================================
-- FLASHCARD REVIEWS (Spaced Repetition)
-- ============================================================
create table if not exists flashcard_reviews (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  flashcard_id uuid references flashcards(id) on delete cascade not null,
  review_status text default 'unseen' check (review_status in ('unseen','know_it','needs_revision')),
  next_review_at timestamptz default now(),
  last_reviewed_at timestamptz,
  review_count integer default 0,
  ease_factor float default 2.5,
  interval_days integer default 1,
  unique(user_id, flashcard_id)
);

-- ============================================================
-- LESSON PROGRESS
-- ============================================================
create table if not exists lesson_progress (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  lesson_id uuid references lessons(id) on delete cascade not null,
  watched_seconds integer default 0,
  completed boolean default false,
  last_position integer default 0,
  updated_at timestamptz default now() not null,
  unique(user_id, lesson_id)
);

-- ============================================================
-- AI CONVERSATIONS (Doubt Solver)
-- ============================================================
create table if not exists ai_conversations (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  course_id uuid references courses(id) on delete cascade,
  lesson_id uuid references lessons(id) on delete cascade,
  messages jsonb not null default '[]',
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- ============================================================
-- REVISION NOTES
-- ============================================================
create table if not exists revision_notes (
  id uuid default uuid_generate_v4() primary key,
  lesson_id uuid references lessons(id) on delete cascade not null,
  content jsonb not null default '{}',
  created_at timestamptz default now() not null
);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_courses_user_id on courses(user_id);
create index if not exists idx_courses_status on courses(status);
create index if not exists idx_documents_course_id on documents(course_id);
create index if not exists idx_chapters_course_id on chapters(course_id);
create index if not exists idx_lessons_chapter_id on lessons(chapter_id);
create index if not exists idx_lessons_generation_status on lessons(generation_status);
create index if not exists idx_quizzes_lesson_id on quizzes(lesson_id);
create index if not exists idx_quiz_attempts_user_id on quiz_attempts(user_id);
create index if not exists idx_flashcards_lesson_id on flashcards(lesson_id);
create index if not exists idx_flashcard_reviews_user_id on flashcard_reviews(user_id);
create index if not exists idx_flashcard_reviews_next on flashcard_reviews(user_id, next_review_at);
create index if not exists idx_lesson_progress_user_id on lesson_progress(user_id);
create index if not exists idx_ai_conversations_user_id on ai_conversations(user_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table profiles enable row level security;
alter table courses enable row level security;
alter table documents enable row level security;
alter table chapters enable row level security;
alter table lessons enable row level security;
alter table quizzes enable row level security;
alter table quiz_attempts enable row level security;
alter table flashcards enable row level security;
alter table flashcard_reviews enable row level security;
alter table lesson_progress enable row level security;
alter table ai_conversations enable row level security;
alter table revision_notes enable row level security;

-- Profiles RLS
drop policy if exists "Users can view own profile" on profiles;
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
drop policy if exists "Users can update own profile" on profiles;
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
drop policy if exists "Users can insert own profile" on profiles;
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

-- Courses RLS
drop policy if exists "Users can manage own courses" on courses;
create policy "Users can manage own courses" on courses for all using (auth.uid() = user_id);

-- Documents RLS
drop policy if exists "Users can manage own documents" on documents;
create policy "Users can manage own documents" on documents for all
  using (exists (select 1 from courses where courses.id = documents.course_id and courses.user_id = auth.uid()));

-- Chapters RLS
drop policy if exists "Users can manage own chapters" on chapters;
create policy "Users can manage own chapters" on chapters for all
  using (exists (select 1 from courses where courses.id = chapters.course_id and courses.user_id = auth.uid()));

-- Lessons RLS
drop policy if exists "Users can manage own lessons" on lessons;
create policy "Users can manage own lessons" on lessons for all
  using (exists (
    select 1 from chapters
    join courses on courses.id = chapters.course_id
    where chapters.id = lessons.chapter_id and courses.user_id = auth.uid()
  ));

-- Quizzes RLS
drop policy if exists "Users can manage own quizzes" on quizzes;
create policy "Users can manage own quizzes" on quizzes for all
  using (exists (
    select 1 from lessons
    join chapters on chapters.id = lessons.chapter_id
    join courses on courses.id = chapters.course_id
    where lessons.id = quizzes.lesson_id and courses.user_id = auth.uid()
  ));

-- Quiz attempts RLS
drop policy if exists "Users can manage own quiz attempts" on quiz_attempts;
create policy "Users can manage own quiz attempts" on quiz_attempts for all using (auth.uid() = user_id);

-- Flashcards RLS
drop policy if exists "Users can view own flashcards" on flashcards;
drop policy if exists "Users can manage own flashcards" on flashcards;
create policy "Users can manage own flashcards" on flashcards for all
  using (exists (
    select 1 from lessons
    join chapters on chapters.id = lessons.chapter_id
    join courses on courses.id = chapters.course_id
    where lessons.id = flashcards.lesson_id and courses.user_id = auth.uid()
  ));

-- Flashcard reviews RLS
drop policy if exists "Users can manage own flashcard reviews" on flashcard_reviews;
create policy "Users can manage own flashcard reviews" on flashcard_reviews for all using (auth.uid() = user_id);

-- Lesson progress RLS
drop policy if exists "Users can manage own progress" on lesson_progress;
create policy "Users can manage own progress" on lesson_progress for all using (auth.uid() = user_id);

-- AI conversations RLS
drop policy if exists "Users can manage own conversations" on ai_conversations;
create policy "Users can manage own conversations" on ai_conversations for all using (auth.uid() = user_id);

-- Revision notes RLS
drop policy if exists "Users can view own revision notes" on revision_notes;
drop policy if exists "Users can manage own revision notes" on revision_notes;
create policy "Users can manage own revision notes" on revision_notes for all
  using (exists (
    select 1 from lessons
    join chapters on chapters.id = lessons.chapter_id
    join courses on courses.id = chapters.course_id
    where lessons.id = revision_notes.lesson_id and courses.user_id = auth.uid()
  ));

-- ============================================================
-- STORAGE BUCKETS & POLICIES
-- ============================================================
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('videos', 'videos', false)
on conflict (id) do nothing;

drop policy if exists "Users can upload own documents" on storage.objects;
create policy "Users can upload own documents" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can read own documents" on storage.objects;
create policy "Users can read own documents" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can update own documents" on storage.objects;
create policy "Users can update own documents" on storage.objects
  for update to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can delete own documents" on storage.objects;
create policy "Users can delete own documents" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can read own videos" on storage.objects;
create policy "Users can read own videos" on storage.objects
  for select to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================
-- TRIGGERS: Auto-create profile on signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill profiles for any existing auth users
insert into public.profiles (id, full_name, email, avatar_url)
select id, raw_user_meta_data->>'full_name', email, raw_user_meta_data->>'avatar_url'
from auth.users
on conflict (id) do nothing;

-- ============================================================
-- TRIGGERS: Updated_at timestamps
-- ============================================================
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_profiles_updated_at on profiles;
create trigger update_profiles_updated_at before update on profiles
  for each row execute procedure update_updated_at_column();

drop trigger if exists update_courses_updated_at on courses;
create trigger update_courses_updated_at before update on courses
  for each row execute procedure update_updated_at_column();

drop trigger if exists update_lessons_updated_at on lessons;
create trigger update_lessons_updated_at before update on lessons
  for each row execute procedure update_updated_at_column();

drop trigger if exists update_ai_conversations_updated_at on ai_conversations;
create trigger update_ai_conversations_updated_at before update on ai_conversations
  for each row execute procedure update_updated_at_column();
