-- ============================================================================
-- TS Webo — Complete Supabase PostgreSQL Schema, RLS Policies & Storage Setup
-- Run this entire script in the Supabase SQL Editor (Dashboard -> SQL Editor).
-- ============================================================================

-- 1. EXTENSIONS
create extension if not exists "pgcrypto";

-- 2. TABLES
-- Profiles table linked 1:1 with auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  role text not null default 'student' check (role in ('teacher', 'student')),
  section text not null default '',
  allowed_sections text[] not null default array['*']::text[],
  avatar_url text default '',
  cover_url text default '',
  language text not null default 'ar' check (language in ('ar', 'en', 'fr')),
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  is_active boolean not null default true,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists section text not null default '';

alter table public.profiles
  add column if not exists allowed_sections text[] not null default array['*']::text[];

alter table public.profiles
  add column if not exists cover_url text default '';

do $$
begin
  alter table public.profiles drop constraint if exists profiles_role_check;
  alter table public.profiles add constraint profiles_role_check
    check (role in ('teacher', 'student'));
exception when others then null;
end $$;

-- Lesson folders (albums)
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  cover_url text default '',
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- PDF Lessons inside folders
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.folders(id) on delete cascade,
  title text not null,
  description text not null default '',
  pdf_url text not null,
  file_name text not null default '',
  file_size bigint not null default 0,
  sort_order integer not null default 0,
  view_count integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Software / Tools announcements
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  image_url text default '',
  download_url text not null,
  category text not null default 'software',
  version text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Real-time group chat messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null default '',
  image_url text default '',
  audio_url text default '',
  audio_duration integer default 0,
  reply_to_id uuid references public.messages(id) on delete set null,
  reactions jsonb not null default '{}'::jsonb,
  is_pinned boolean not null default false,
  edited_at timestamptz default null,
  created_at timestamptz not null default now()
);

alter table public.messages
  add column if not exists reactions jsonb not null default '{}'::jsonb;

alter table public.messages
  add column if not exists is_pinned boolean not null default false;

alter table public.messages
  add column if not exists edited_at timestamptz default null;

alter table public.messages
  add column if not exists audio_url text default '';

alter table public.messages
  add column if not exists audio_duration integer default 0;

-- Site-wide settings managed by teachers
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  platform_name text not null default 'TS Webo',
  welcome_message text not null default 'مرحباً بكم في منصة تعلم تطوير الويب',
  allow_student_chat_images boolean not null default true,
  default_language text not null default 'ar' check (default_language in ('ar', 'en', 'fr')),
  updated_at timestamptz not null default now()
);

-- Saved student/teacher code snippets from Live Code Playground
create table if not exists public.code_snippets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  html text not null default '',
  css text not null default '',
  js text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Grades / Exam & Assignment PDFs (student_id NULL = class sheet visible to all; otherwise private to student)
create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'exam' check (category in ('exam', 'quiz', 'homework', 'project')),
  score_label text not null default '',
  notes text not null default '',
  student_id uuid references public.profiles(id) on delete cascade,
  pdf_url text not null,
  file_name text not null default '',
  file_size bigint not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Platform notifications (auto-generated on lessons / announcements / grades / messages / registrations / support)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('message', 'lesson', 'announcement', 'grade', 'registration', 'comment', 'contact', 'support', 'system')),
  title text not null,
  body text not null default '',
  target_id uuid,
  target_tab text not null default '',
  target_user_id uuid references public.profiles(id) on delete cascade,
  recipient_role text not null default 'all' check (recipient_role in ('all', 'teacher', 'student')),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null default '',
  actor_avatar text not null default '',
  created_at timestamptz not null default now()
);

alter table public.notifications
  add column if not exists target_user_id uuid references public.profiles(id) on delete cascade;

alter table public.notifications
  add column if not exists target_tab text not null default '';

alter table public.notifications
  add column if not exists recipient_role text not null default 'all';

alter table public.notifications
  add column if not exists actor_id uuid references public.profiles(id) on delete set null;

alter table public.notifications
  add column if not exists actor_name text not null default '';

alter table public.notifications
  add column if not exists actor_avatar text not null default '';

do $$
begin
  alter table public.notifications drop constraint if exists notifications_type_check;
  alter table public.notifications add constraint notifications_type_check
    check (type in ('message', 'lesson', 'announcement', 'grade', 'registration', 'comment', 'contact', 'support', 'system'));
  alter table public.notifications drop constraint if exists notifications_recipient_role_check;
  alter table public.notifications add constraint notifications_recipient_role_check
    check (recipient_role in ('all', 'teacher', 'student'));
exception when others then null;
end $$;

-- Per-user notification read & soft-delete state
create table if not exists public.notification_states (
  user_id uuid not null references public.profiles(id) on delete cascade,
  notification_id uuid not null references public.notifications(id) on delete cascade,
  is_read boolean not null default false,
  is_deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, notification_id)
);

-- Web Push browser subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Per-user notification preferences (sound, volume, per-event toggles)
create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  enabled boolean not null default true,
  sound_enabled boolean not null default true,
  volume numeric not null default 0.75 check (volume >= 0 and volume <= 1),
  event_toggles jsonb not null default '{"message":true,"lesson":true,"announcement":true,"grade":true,"registration":true,"comment":true,"contact":true,"support":true,"system":true}'::jsonb,
  sound_map jsonb not null default '{"message":"pulse","lesson":"chime","announcement":"chord","grade":"chime","registration":"alert","comment":"pulse","contact":"alert","support":"alert","system":"chime"}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Insert default site settings row
insert into public.site_settings (id, platform_name, welcome_message)
values (1, 'TS Webo', 'مرحباً بكم في منصة تعلم تطوير الويب')
on conflict (id) do nothing;

-- Helpful indexes
create index if not exists idx_profiles_role_section on public.profiles (role, section);
create index if not exists idx_folders_sort on public.folders (sort_order asc, created_at asc);
create index if not exists idx_lessons_folder_sort on public.lessons (folder_id, sort_order asc, created_at asc);
create index if not exists idx_grades_student_created on public.grades (student_id, created_at desc);
create index if not exists idx_messages_created on public.messages (created_at asc);
create index if not exists idx_notifications_created on public.notifications (created_at desc);
create index if not exists idx_notification_states_user on public.notification_states (user_id, is_deleted, is_read);
create index if not exists idx_push_subscriptions_user on public.push_subscriptions (user_id);
create index if not exists idx_code_snippets_user_updated on public.code_snippets (user_id, updated_at desc);

-- 3. SECURITY HELPER FUNCTIONS (SECURITY DEFINER to prevent RLS recursion)
create or replace function public.is_teacher()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'teacher'
      and is_active = true
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_active = true
  );
$$;

create or replace function public.can_manage_section(target_section text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.is_active = true
      and (
        '*' = any(coalesce(p.allowed_sections, array['*']::text[]))
        or (
          nullif(trim(coalesce(target_section, '')), '') is not null
          and target_section = any(coalesce(p.allowed_sections, array[]::text[]))
        )
      )
  );
$$;

-- Minimal chat author directory so students see sender profiles in chat
-- without ever gaining query access to private profile rows or emails.
drop function if exists public.get_chat_authors();
create or replace function public.get_chat_authors()
returns table (
  id uuid,
  username text,
  display_name text,
  role text,
  avatar_url text,
  cover_url text,
  section text
)
language sql
security definer
stable
set search_path = public
as $$
  select p.id, p.username, p.display_name, p.role, p.avatar_url, p.cover_url, p.section
  from public.profiles p
  where public.is_active_user()
    and p.is_active = true;
$$;

-- Protect message columns on UPDATE (owner edits own content, teachers pin/unpin)
create or replace function public.protect_message_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.user_id is distinct from old.user_id then
      raise exception 'Message author cannot be changed';
    end if;
    if new.created_at is distinct from old.created_at then
      raise exception 'Message timestamp cannot be changed';
    end if;
    if new.is_pinned is distinct from old.is_pinned and not public.is_teacher() then
      raise exception 'Only teachers can pin or unpin messages';
    end if;
    if (
      new.content is distinct from old.content
      or new.image_url is distinct from old.image_url
      or new.audio_url is distinct from old.audio_url
      or new.audio_duration is distinct from old.audio_duration
    ) and auth.uid() <> old.user_id then
      raise exception 'Only the author can edit message content';
    end if;
    if new.content is distinct from old.content then
      new.edited_at := now();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_message_updates on public.messages;
create trigger trg_protect_message_updates
  before update on public.messages
  for each row
  execute function public.protect_message_updates();

-- Atomic emoji reaction toggle RPC for concurrent real-time chat
create or replace function public.toggle_message_reaction(msg_id uuid, emoji_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid text := auth.uid()::text;
  current_reactions jsonb;
  existing_arr jsonb;
  updated_arr jsonb;
  next_reactions jsonb;
begin
  if auth.uid() is null or not public.is_active_user() then
    raise exception 'Unauthorized';
  end if;

  if emoji_key is null or length(trim(emoji_key)) = 0 or length(emoji_key) > 16 then
    raise exception 'Invalid reaction emoji';
  end if;

  select coalesce(reactions, '{}'::jsonb)
  into current_reactions
  from public.messages
  where id = msg_id
  for update;

  if not found then
    raise exception 'Message not found';
  end if;

  existing_arr := coalesce(current_reactions -> emoji_key, '[]'::jsonb);

  if exists (
    select 1 from jsonb_array_elements_text(existing_arr) as elem where elem = uid
  ) then
    select coalesce(jsonb_agg(elem), '[]'::jsonb)
    into updated_arr
    from jsonb_array_elements_text(existing_arr) as elem
    where elem <> uid;
  else
    updated_arr := existing_arr || to_jsonb(uid);
  end if;

  if jsonb_array_length(updated_arr) = 0 then
    next_reactions := current_reactions - emoji_key;
  else
    next_reactions := jsonb_set(current_reactions, array[emoji_key], updated_arr, true);
  end if;

  update public.messages
  set reactions = next_reactions
  where id = msg_id;

  return next_reactions;
end;
$$;

-- Safe RPC for students/teachers to increment lesson view counter
create or replace function public.increment_lesson_view(lesson_uuid uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_active_user() then
    raise exception 'Unauthorized';
  end if;

  update public.lessons
  set view_count = view_count + 1
  where id = lesson_uuid;
end;
$$;

-- Prevent role escalation, admin creation, or unauthorized section changes
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role not in ('teacher', 'student') then
    raise exception 'Invalid account role';
  end if;

  if auth.uid() is not null then
    if not public.is_teacher() then
      if new.role is distinct from old.role then
        raise exception 'Only teachers can change account roles';
      end if;
      if new.is_active is distinct from old.is_active then
        raise exception 'Only teachers can change account active status';
      end if;
      if new.username is distinct from old.username then
        raise exception 'Username cannot be modified directly';
      end if;
      if new.section is distinct from old.section then
        raise exception 'Only authorized teachers can change class section';
      end if;
      if new.allowed_sections is distinct from old.allowed_sections then
        raise exception 'Allowed sections cannot be modified directly';
      end if;
    else
      if old.id = auth.uid() and new.allowed_sections is distinct from old.allowed_sections then
        raise exception 'Teachers cannot modify their own allowed sections';
      end if;
      if new.role = 'teacher' and old.role <> 'teacher' then
        raise exception 'Role elevation to teacher requires server administrator action';
      end if;
      if old.id <> auth.uid() and not public.can_manage_section(coalesce(nullif(new.section, ''), old.section)) then
        raise exception 'You are not authorized to manage this class section';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_columns();

-- Auto-create profile when a user is created in auth.users (never trusts client metadata for role)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  extracted_username text;
  meta_display_name text;
  meta_section text;
begin
  extracted_username := coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'user_' || left(new.id::text, 8)
  );
  meta_display_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    extracted_username
  );
  meta_section := coalesce(new.raw_user_meta_data ->> 'section', '');

  insert into public.profiles (id, username, display_name, role, section, allowed_sections)
  values (new.id, lower(extracted_username), meta_display_name, 'student', meta_section, array[]::text[])
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_auth_user();

-- Safely backfill a missing profile row for the currently authenticated user
-- without ever allowing role escalation or reactivating a disabled profile.
drop function if exists public.ensure_own_profile();
create or replace function public.ensure_own_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  existing_prof public.profiles;
  auth_rec record;
  extracted_username text;
  meta_display_name text;
  meta_section text;
begin
  if uid is null then
    raise exception 'Unauthorized';
  end if;

  select * into existing_prof from public.profiles where id = uid;
  if found then
    return existing_prof;
  end if;

  select id, email, raw_user_meta_data
  into auth_rec
  from auth.users
  where id = uid;

  if not found then
    raise exception 'Auth user not found';
  end if;

  extracted_username := lower(coalesce(
    nullif(auth_rec.raw_user_meta_data ->> 'username', ''),
    split_part(coalesce(auth_rec.email, ''), '@', 1),
    'user_' || left(uid::text, 8)
  ));
  meta_display_name := coalesce(
    nullif(auth_rec.raw_user_meta_data ->> 'display_name', ''),
    extracted_username
  );
  meta_section := coalesce(auth_rec.raw_user_meta_data ->> 'section', '');

  insert into public.profiles (id, username, display_name, role, section, allowed_sections, is_active)
  values (uid, extracted_username, meta_display_name, 'student', meta_section, array[]::text[], true)
  on conflict (id) do nothing;

  select * into existing_prof from public.profiles where id = uid;
  return existing_prof;
end;
$$;

-- Auto-emit notifications on platform events (with actor attribution to avoid self-notifications)
create or replace function public.notify_on_new_lesson()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_prof record;
begin
  select display_name, avatar_url into actor_prof
  from public.profiles where id = new.created_by;

  insert into public.notifications (type, title, body, target_id, target_tab, recipient_role, actor_id, actor_name, actor_avatar)
  values (
    'lesson',
    new.title,
    new.description,
    new.id,
    'lessons',
    'all',
    new.created_by,
    coalesce(actor_prof.display_name, ''),
    coalesce(actor_prof.avatar_url, '')
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_new_lesson on public.lessons;
create trigger trg_notify_new_lesson
  after insert on public.lessons
  for each row
  execute function public.notify_on_new_lesson();

create or replace function public.notify_on_new_announcement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_prof record;
begin
  select display_name, avatar_url into actor_prof
  from public.profiles where id = new.created_by;

  insert into public.notifications (type, title, body, target_id, target_tab, recipient_role, actor_id, actor_name, actor_avatar)
  values (
    'announcement',
    new.name,
    new.description,
    new.id,
    'announcements',
    'all',
    new.created_by,
    coalesce(actor_prof.display_name, ''),
    coalesce(actor_prof.avatar_url, '')
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_new_announcement on public.announcements;
create trigger trg_notify_new_announcement
  after insert on public.announcements
  for each row
  execute function public.notify_on_new_announcement();

create or replace function public.notify_on_new_grade()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_prof record;
begin
  select display_name, avatar_url into actor_prof
  from public.profiles where id = new.created_by;

  insert into public.notifications (type, title, body, target_id, target_tab, target_user_id, recipient_role, actor_id, actor_name, actor_avatar)
  values (
    'grade',
    new.title,
    new.notes,
    new.id,
    'grades',
    new.student_id,
    'student',
    new.created_by,
    coalesce(actor_prof.display_name, ''),
    coalesce(actor_prof.avatar_url, '')
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_new_grade on public.grades;
create trigger trg_notify_new_grade
  after insert on public.grades
  for each row
  execute function public.notify_on_new_grade();

-- Owner/Teacher alert when a new user registers
create or replace function public.notify_on_new_registration()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'student' then
    insert into public.notifications (type, title, body, target_id, target_tab, recipient_role, actor_id, actor_name, actor_avatar)
    values (
      'registration',
      new.display_name,
      coalesce(nullif(new.section, ''), '@' || new.username),
      new.id,
      'accounts',
      'teacher',
      new.id,
      new.display_name,
      coalesce(new.avatar_url, '')
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_new_registration on public.profiles;
create trigger trg_notify_new_registration
  after insert on public.profiles
  for each row
  execute function public.notify_on_new_registration();

-- Instant notification when a new chat message or voice message arrives
create or replace function public.notify_on_new_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sender_prof record;
  snippet text;
begin
  select display_name, avatar_url into sender_prof
  from public.profiles where id = new.user_id;

  if length(trim(coalesce(new.content, ''))) > 0 then
    snippet := left(trim(regexp_replace(new.content, '```[\s\S]*?```', '[Code]', 'g')), 140);
  elsif length(trim(coalesce(new.audio_url, ''))) > 0 then
    snippet := '🎤 رسالة صوتية جديدة';
  elsif length(trim(coalesce(new.image_url, ''))) > 0 then
    snippet := '📷 صورة جديدة في الدردشة';
  else
    snippet := 'رسالة جديدة';
  end if;

  insert into public.notifications (type, title, body, target_id, target_tab, recipient_role, actor_id, actor_name, actor_avatar)
  values (
    'message',
    coalesce(sender_prof.display_name, 'Member'),
    snippet,
    new.id,
    'chat',
    'all',
    new.user_id,
    coalesce(sender_prof.display_name, 'Member'),
    coalesce(sender_prof.avatar_url, '')
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_new_message on public.messages;
create trigger trg_notify_new_message
  after insert on public.messages
  for each row
  execute function public.notify_on_new_message();

-- RPCs for support/contact alerts and per-user read/delete states
create or replace function public.send_support_request(req_category text, req_subject text, req_body text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  sender_prof record;
  clean_type text := case when req_category = 'contact' then 'contact' else 'support' end;
  new_id uuid;
begin
  if uid is null or not public.is_active_user() then
    raise exception 'Unauthorized';
  end if;

  if length(trim(coalesce(req_subject, ''))) = 0 and length(trim(coalesce(req_body, ''))) = 0 then
    raise exception 'Message cannot be empty';
  end if;

  select display_name, avatar_url into sender_prof from public.profiles where id = uid;

  insert into public.notifications (type, title, body, target_id, target_tab, recipient_role, actor_id, actor_name, actor_avatar)
  values (
    clean_type,
    left(trim(coalesce(nullif(req_subject, ''), sender_prof.display_name, 'Support Request')), 120),
    left(trim(coalesce(req_body, '')), 500),
    uid,
    'accounts',
    'teacher',
    uid,
    coalesce(sender_prof.display_name, ''),
    coalesce(sender_prof.avatar_url, '')
  )
  returning id into new_id;

  return new_id;
end;
$$;

create or replace function public.mark_notification_read(notif_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_active_user() then
    raise exception 'Unauthorized';
  end if;

  insert into public.notification_states (user_id, notification_id, is_read, is_deleted, updated_at)
  values (auth.uid(), notif_id, true, false, now())
  on conflict (user_id, notification_id) do update
    set is_read = true,
        updated_at = now();
end;
$$;

create or replace function public.mark_all_notifications_read()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_active_user() then
    raise exception 'Unauthorized';
  end if;

  insert into public.notification_states (user_id, notification_id, is_read, is_deleted, updated_at)
  select auth.uid(), n.id, true, false, now()
  from public.notifications n
  where (n.actor_id is null or n.actor_id <> auth.uid())
    and (
      (public.is_teacher() and n.recipient_role in ('all', 'teacher'))
      or (not public.is_teacher() and n.recipient_role in ('all', 'student') and (n.target_user_id is null or n.target_user_id = auth.uid()))
    )
  on conflict (user_id, notification_id) do update
    set is_read = true,
        updated_at = now();
end;
$$;

create or replace function public.dismiss_notification(notif_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_active_user() then
    raise exception 'Unauthorized';
  end if;

  insert into public.notification_states (user_id, notification_id, is_read, is_deleted, updated_at)
  values (auth.uid(), notif_id, true, true, now())
  on conflict (user_id, notification_id) do update
    set is_read = true,
        is_deleted = true,
        updated_at = now();
end;
$$;

-- 4. ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.lessons enable row level security;
alter table public.announcements enable row level security;
alter table public.grades enable row level security;
alter table public.messages enable row level security;
alter table public.site_settings enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_states enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.code_snippets enable row level security;

-- Profiles policies (strictly private to own row for students; section-scoped for teachers)
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (
    auth.uid() = id
    or (
      public.is_teacher()
      and (
        role = 'teacher'
        or public.can_manage_section(section)
      )
    )
  );

drop policy if exists "profiles_insert_teacher" on public.profiles;
create policy "profiles_insert_teacher"
  on public.profiles for insert
  to authenticated
  with check (
    public.is_teacher()
    and role = 'student'
    and public.can_manage_section(section)
  );

drop policy if exists "profiles_update_own_or_teacher" on public.profiles;
create policy "profiles_update_own_or_teacher"
  on public.profiles for update
  to authenticated
  using (
    auth.uid() = id
    or (
      public.is_teacher()
      and role = 'student'
      and public.can_manage_section(section)
    )
  )
  with check (
    auth.uid() = id
    or (
      public.is_teacher()
      and role = 'student'
      and public.can_manage_section(section)
    )
  );

drop policy if exists "profiles_delete_teacher" on public.profiles;
create policy "profiles_delete_teacher"
  on public.profiles for delete
  to authenticated
  using (
    public.is_teacher()
    and role = 'student'
    and public.can_manage_section(section)
  );

-- Explicit PostgreSQL GRANTs (required alongside RLS; no access for anon)
grant usage on schema public to authenticated;
revoke all on table public.profiles from anon, public;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.folders to authenticated;
grant select, insert, update, delete on table public.lessons to authenticated;
grant select, insert, update, delete on table public.announcements to authenticated;
grant select, insert, update, delete on table public.grades to authenticated;
grant select, insert, update, delete on table public.messages to authenticated;
grant select, insert, update, delete on table public.site_settings to authenticated;
grant select, insert, update, delete on table public.notifications to authenticated;
grant select, insert, update, delete on table public.notification_states to authenticated;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;
grant select, insert, update, delete on table public.notification_preferences to authenticated;
grant select, insert, update, delete on table public.code_snippets to authenticated;
grant execute on function public.is_teacher() to authenticated;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.can_manage_section(text) to authenticated;
grant execute on function public.get_chat_authors() to authenticated;
grant execute on function public.ensure_own_profile() to authenticated;
grant execute on function public.increment_lesson_view(uuid) to authenticated;
grant execute on function public.toggle_message_reaction(uuid, text) to authenticated;
grant execute on function public.send_support_request(text, text, text) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.mark_all_notifications_read() to authenticated;
grant execute on function public.dismiss_notification(uuid) to authenticated;

-- Folders policies (students read-only, teachers full control)
drop policy if exists "folders_select_active" on public.folders;
create policy "folders_select_active"
  on public.folders for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "folders_insert_teacher" on public.folders;
create policy "folders_insert_teacher"
  on public.folders for insert
  to authenticated
  with check (public.is_teacher());

drop policy if exists "folders_update_teacher" on public.folders;
create policy "folders_update_teacher"
  on public.folders for update
  to authenticated
  using (public.is_teacher())
  with check (public.is_teacher());

drop policy if exists "folders_delete_teacher" on public.folders;
create policy "folders_delete_teacher"
  on public.folders for delete
  to authenticated
  using (public.is_teacher());

-- Lessons policies (students read-only, teachers full control)
drop policy if exists "lessons_select_active" on public.lessons;
create policy "lessons_select_active"
  on public.lessons for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "lessons_insert_teacher" on public.lessons;
create policy "lessons_insert_teacher"
  on public.lessons for insert
  to authenticated
  with check (public.is_teacher());

drop policy if exists "lessons_update_teacher" on public.lessons;
create policy "lessons_update_teacher"
  on public.lessons for update
  to authenticated
  using (public.is_teacher())
  with check (public.is_teacher());

drop policy if exists "lessons_delete_teacher" on public.lessons;
create policy "lessons_delete_teacher"
  on public.lessons for delete
  to authenticated
  using (public.is_teacher());

-- Announcements policies (students read-only, teachers full control)
drop policy if exists "announcements_select_active" on public.announcements;
create policy "announcements_select_active"
  on public.announcements for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "announcements_insert_teacher" on public.announcements;
create policy "announcements_insert_teacher"
  on public.announcements for insert
  to authenticated
  with check (public.is_teacher());

drop policy if exists "announcements_update_teacher" on public.announcements;
create policy "announcements_update_teacher"
  on public.announcements for update
  to authenticated
  using (public.is_teacher())
  with check (public.is_teacher());

drop policy if exists "announcements_delete_teacher" on public.announcements;
create policy "announcements_delete_teacher"
  on public.announcements for delete
  to authenticated
  using (public.is_teacher());

-- Messages policies (everyone active can read/write; owner or teacher can delete)
drop policy if exists "messages_select_active" on public.messages;
create policy "messages_select_active"
  on public.messages for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "messages_insert_own" on public.messages;
create policy "messages_insert_own"
  on public.messages for insert
  to authenticated
  with check (public.is_active_user() and auth.uid() = user_id);

drop policy if exists "messages_update_active" on public.messages;
create policy "messages_update_active"
  on public.messages for update
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "messages_delete_own_or_teacher" on public.messages;
create policy "messages_delete_own_or_teacher"
  on public.messages for delete
  to authenticated
  using (public.is_teacher() or auth.uid() = user_id);

-- Site settings policies
drop policy if exists "site_settings_select_active" on public.site_settings;
create policy "site_settings_select_active"
  on public.site_settings for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "site_settings_update_teacher" on public.site_settings;
create policy "site_settings_update_teacher"
  on public.site_settings for update
  to authenticated
  using (public.is_teacher())
  with check (public.is_teacher());

-- Grades policies (students read own or class-wide; teachers full control)
drop policy if exists "grades_select_scoped" on public.grades;
create policy "grades_select_scoped"
  on public.grades for select
  to authenticated
  using (
    public.is_teacher()
    or (
      public.is_active_user()
      and (student_id is null or student_id = auth.uid())
    )
  );

drop policy if exists "grades_insert_teacher" on public.grades;
create policy "grades_insert_teacher"
  on public.grades for insert
  to authenticated
  with check (public.is_teacher());

drop policy if exists "grades_update_teacher" on public.grades;
create policy "grades_update_teacher"
  on public.grades for update
  to authenticated
  using (public.is_teacher())
  with check (public.is_teacher());

drop policy if exists "grades_delete_teacher" on public.grades;
create policy "grades_delete_teacher"
  on public.grades for delete
  to authenticated
  using (public.is_teacher());

-- Notifications policies (role-scoped, excludes own actions at read/UI level)
drop policy if exists "notifications_select_active" on public.notifications;
create policy "notifications_select_active"
  on public.notifications for select
  to authenticated
  using (
    public.is_active_user()
    and (actor_id is null or actor_id <> auth.uid())
    and (
      (public.is_teacher() and recipient_role in ('all', 'teacher'))
      or (
        not public.is_teacher()
        and recipient_role in ('all', 'student')
        and (target_user_id is null or target_user_id = auth.uid())
      )
    )
  );

drop policy if exists "notifications_insert_teacher" on public.notifications;
create policy "notifications_insert_teacher"
  on public.notifications for insert
  to authenticated
  with check (public.is_teacher());

drop policy if exists "notifications_delete_teacher" on public.notifications;
create policy "notifications_delete_teacher"
  on public.notifications for delete
  to authenticated
  using (public.is_teacher());

-- Per-user notification states policies
drop policy if exists "notification_states_own" on public.notification_states;
create policy "notification_states_own"
  on public.notification_states for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Web Push subscriptions policies
drop policy if exists "push_subscriptions_own" on public.push_subscriptions;
create policy "push_subscriptions_own"
  on public.push_subscriptions for all
  to authenticated
  using (auth.uid() = user_id)
  with check (public.is_active_user() and auth.uid() = user_id);

-- Notification preferences policies
drop policy if exists "notification_preferences_own" on public.notification_preferences;
create policy "notification_preferences_own"
  on public.notification_preferences for all
  to authenticated
  using (auth.uid() = user_id)
  with check (public.is_active_user() and auth.uid() = user_id);

-- Code snippets policies (strictly private to own user_id)
drop policy if exists "code_snippets_select_own" on public.code_snippets;
create policy "code_snippets_select_own"
  on public.code_snippets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "code_snippets_insert_own" on public.code_snippets;
create policy "code_snippets_insert_own"
  on public.code_snippets for insert
  to authenticated
  with check (public.is_active_user() and auth.uid() = user_id);

drop policy if exists "code_snippets_update_own" on public.code_snippets;
create policy "code_snippets_update_own"
  on public.code_snippets for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "code_snippets_delete_own" on public.code_snippets;
create policy "code_snippets_delete_own"
  on public.code_snippets for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. STORAGE BUCKETS & POLICIES
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('covers', 'covers', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('lessons', 'lessons', true, 52428800, array['application/pdf']),
  ('grades', 'grades', true, 52428800, array['application/pdf']),
  ('chat', 'chat', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('voice-messages', 'voice-messages', false, 10485760, array['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/aac', 'audio/x-m4a'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Avatars bucket policies
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_user_upload" on storage.objects;
create policy "avatars_user_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_user_update" on storage.objects;
create policy "avatars_user_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_user_delete" on storage.objects;
create policy "avatars_user_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_teacher())
  );

-- Covers bucket policies (teachers only for mutations)
drop policy if exists "covers_public_read" on storage.objects;
create policy "covers_public_read"
  on storage.objects for select
  using (bucket_id = 'covers');

drop policy if exists "covers_teacher_insert" on storage.objects;
create policy "covers_teacher_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'covers' and public.is_teacher());

drop policy if exists "covers_teacher_update" on storage.objects;
create policy "covers_teacher_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'covers' and public.is_teacher());

drop policy if exists "covers_teacher_delete" on storage.objects;
create policy "covers_teacher_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'covers' and public.is_teacher());

-- Lessons bucket policies (PDFs, teachers only for mutations)
drop policy if exists "lessons_public_read" on storage.objects;
create policy "lessons_public_read"
  on storage.objects for select
  using (bucket_id = 'lessons');

drop policy if exists "lessons_teacher_insert" on storage.objects;
create policy "lessons_teacher_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'lessons' and public.is_teacher());

drop policy if exists "lessons_teacher_update" on storage.objects;
create policy "lessons_teacher_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'lessons' and public.is_teacher());

drop policy if exists "lessons_teacher_delete" on storage.objects;
create policy "lessons_teacher_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'lessons' and public.is_teacher());

-- Grades bucket policies (PDFs, teachers only for mutations)
drop policy if exists "grades_public_read" on storage.objects;
create policy "grades_public_read"
  on storage.objects for select
  using (bucket_id = 'grades');

drop policy if exists "grades_teacher_insert" on storage.objects;
create policy "grades_teacher_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'grades' and public.is_teacher());

drop policy if exists "grades_teacher_update" on storage.objects;
create policy "grades_teacher_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'grades' and public.is_teacher());

drop policy if exists "grades_teacher_delete" on storage.objects;
create policy "grades_teacher_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'grades' and public.is_teacher());

-- Chat bucket policies (active users upload to their own prefix; owner or teacher deletes)
drop policy if exists "chat_public_read" on storage.objects;
create policy "chat_public_read"
  on storage.objects for select
  using (bucket_id = 'chat');

drop policy if exists "chat_user_insert" on storage.objects;
create policy "chat_user_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'chat'
    and public.is_active_user()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "chat_owner_or_teacher_delete" on storage.objects;
create policy "chat_owner_or_teacher_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'chat'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_teacher())
  );

-- Voice messages bucket policies (PRIVATE bucket: authenticated active users only; strict path ownership)
drop policy if exists "voice_messages_public_read" on storage.objects;
drop policy if exists "voice_messages_authenticated_read" on storage.objects;
create policy "voice_messages_authenticated_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'voice-messages'
    and public.is_active_user()
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_teacher()
      or exists (
        select 1
        from public.messages m
        where m.audio_url like '%' || storage.objects.name
      )
    )
  );

drop policy if exists "voice_messages_user_insert" on storage.objects;
create policy "voice_messages_user_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'voice-messages'
    and public.is_active_user()
    and (storage.foldername(name))[1] = auth.uid()::text
    and lower(storage.extension(name)) in ('webm', 'mp4', 'm4a', 'ogg', 'mp3', 'wav', 'aac')
  );

drop policy if exists "voice_messages_owner_or_teacher_delete" on storage.objects;
create policy "voice_messages_owner_or_teacher_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'voice-messages'
    and public.is_active_user()
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_teacher()
    )
  );

-- 6. REALTIME PUBLICATION
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'folders'
  ) then
    alter publication supabase_realtime add table public.folders;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'lessons'
  ) then
    alter publication supabase_realtime add table public.lessons;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'announcements'
  ) then
    alter publication supabase_realtime add table public.announcements;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'grades'
  ) then
    alter publication supabase_realtime add table public.grades;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

notify pgrst, 'reload schema';

