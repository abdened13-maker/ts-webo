# TS Webo — منصة تعلم تطوير الويب

TS Webo is a full-stack web development learning platform built for students and their teacher using **React + TypeScript + Tailwind CSS + Framer Motion + Monaco Editor**, backed by **Supabase (Auth, PostgreSQL, Storage, Realtime, Presence)** and a lightweight **Express** server for teacher-only account administration.

## Key Features

- **Username-Only Login**: Students and teachers sign in using `username` + `password` (internally mapped to `username@tswebo.app`). No public sign-up.
- **Role-Based Workspaces**:
  - **Student Area**: Ordered lesson folders with inline PDF viewer & download, software announcements, unlimited Monaco HTML/CSS/JS live code playground with local snippets, real-time group chat with image sharing & replies, and account settings (including live camera photo capture, Arabic RTL / English / French, Dark/Light mode).
  - **Teacher Area**: Drag-and-drop folder & PDF lesson manager with upload progress bars, software announcement manager, real-time user presence & account management (create/reset/disable/delete), chat moderation, site-wide settings, and full access to the Practice playground.
- **Extras & PWA**: Installable Progressive Web App (`vite-plugin-pwa`), offline shell indicator, `Ctrl+K` global command palette, real-time notifications bell, lesson view counter, and "continue where you left off".

---

## Setup Instructions

### 1. Environment Variables

Copy `.env.example` to `.env` (or configure secrets in your hosting environment):

```env
VITE_SUPABASE_URL="https://your-project-id.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"
```

> **Security Note:** Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `VITE_`. It is used exclusively on the server (`server.ts`) after verifying the caller's JWT and confirming `role === 'teacher'`.

### 2. Supabase Database, RLS & Storage Setup

1. Open your Supabase project dashboard and go to **SQL Editor**.
2. Paste and run the entire contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. This creates all tables (`profiles`, `folders`, `lessons`, `announcements`, `messages`, `site_settings`, `notifications`), Row Level Security policies, automatic notification triggers, `increment_lesson_view` RPC, Realtime publication, and the 4 storage buckets (`avatars`, `covers`, `lessons`, `chat`).

### 3. Create the First Teacher Account

1. In Supabase Dashboard → **Authentication → Users → Add user**, create a user with email `teacher@tswebo.app` and your chosen password (check **Auto Confirm User**).
2. In **SQL Editor**, promote that user to teacher:

```sql
update public.profiles
set role = 'teacher', display_name = 'الأستاذ'
where username = 'teacher';
```

3. Sign in on the app with username `teacher` and your password. From the **Accounts** tab, you can now create student and additional teacher accounts directly.

### 4. Local Development & Production Build

```bash
npm install
npm run dev
```

For production:

```bash
npm run build
npm start
```
