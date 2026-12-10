import type {User} from '@supabase/supabase-js';
import type {Language, Profile, ThemeMode, UserRole} from '../types';
import {normalizeUsername} from './sanitize';
import {supabase} from './supabase';

export const PERSISTED_PROFILE_KEY = 'tswebo_auth_profile_v1';

export interface ProfileResolutionResult {
  profile: Profile;
  isExplicitlyDisabled: boolean;
  fromFallback: boolean;
}

function resolveRoleWithSafeFallback(username: string, rawRole: unknown): UserRole {
  const normalizedRole = typeof rawRole === 'string' ? rawRole.trim().toLowerCase() : '';
  if (normalizedRole === 'admin') {
    return 'admin';
  }
  if (normalizedRole === 'teacher' || username === 'teacher1') {
    return 'teacher';
  }
  return 'student';
}

export function savePersistedProfileSession(profile: Profile): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PERSISTED_PROFILE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Ignore storage quota or restricted iframe errors
  }
}

export function loadPersistedProfileSession(expectedUserId?: string): Profile | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PERSISTED_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Profile> | null;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.username !== 'string') {
      return null;
    }
    if (expectedUserId && parsed.id !== expectedUserId) {
      return null;
    }
    const role = resolveRoleWithSafeFallback(parsed.username, parsed.role);
    return {
      id: parsed.id,
      username: parsed.username,
      display_name:
        typeof parsed.display_name === 'string' && parsed.display_name.trim()
          ? parsed.display_name
          : parsed.username,
      role,
      section: typeof parsed.section === 'string' ? parsed.section : '',
      allowed_sections: Array.isArray(parsed.allowed_sections)
        ? parsed.allowed_sections
        : role === 'student'
          ? []
          : ['*'],
      avatar_url: typeof parsed.avatar_url === 'string' ? parsed.avatar_url : '',
      cover_url: typeof parsed.cover_url === 'string' ? parsed.cover_url : '',
      language:
        parsed.language === 'en' || parsed.language === 'fr' || parsed.language === 'ar'
          ? parsed.language
          : 'ar',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      is_active: parsed.is_active !== false,
      last_seen:
        typeof parsed.last_seen === 'string' ? parsed.last_seen : new Date().toISOString(),
      created_at:
        typeof parsed.created_at === 'string' ? parsed.created_at : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function clearPersistedProfileSession(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(PERSISTED_PROFILE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function buildSafeFallbackProfile(user: User): Profile {
  const rawMeta = (user.user_metadata || {}) as Record<string, unknown>;
  const emailPrefix = typeof user.email === 'string' ? user.email.split('@')[0] : '';
  const username =
    normalizeUsername(typeof rawMeta.username === 'string' ? rawMeta.username : '') ||
    normalizeUsername(emailPrefix) ||
    `user_${user.id.slice(0, 8)}`;

  const displayNameRaw =
    typeof rawMeta.display_name === 'string' && rawMeta.display_name.trim()
      ? rawMeta.display_name.trim().slice(0, 80)
      : username;

  const section =
    typeof rawMeta.section === 'string' ? rawMeta.section.trim().slice(0, 64) : '';

  const fallbackRole = resolveRoleWithSafeFallback(username, rawMeta.role);

  const langRaw = typeof rawMeta.language === 'string' ? rawMeta.language : 'ar';
  const language: Language =
    langRaw === 'en' || langRaw === 'fr' || langRaw === 'ar' ? langRaw : 'ar';

  const themeRaw = typeof rawMeta.theme === 'string' ? rawMeta.theme : 'dark';
  const theme: ThemeMode = themeRaw === 'light' ? 'light' : 'dark';

  return {
    id: user.id,
    username,
    display_name: displayNameRaw,
    role: fallbackRole,
    section,
    allowed_sections: fallbackRole === 'student' ? [] : ['*'],
    avatar_url: '',
    cover_url: '',
    language,
    theme,
    is_active: true,
    last_seen: new Date().toISOString(),
    created_at: user.created_at || new Date().toISOString(),
  };
}

function normalizeDatabaseProfile(raw: Profile): Profile {
  const normalizedRole = resolveRoleWithSafeFallback(raw.username, raw.role);
  return {
    ...raw,
    role: normalizedRole,
    allowed_sections:
      Array.isArray(raw.allowed_sections) && raw.allowed_sections.length > 0
        ? raw.allowed_sections
        : normalizedRole === 'student'
          ? []
          : ['*'],
    is_active: raw.is_active !== false,
  };
}

/**
 * Resolves the authenticated user's profile & role from `public.profiles`.
 * Never triggers an auto-signOut if the profile row is missing, delayed, or blocked by RLS;
 * instead logs a clear warning, attempts RPC / safe row creation, and falls back cleanly
 * to any persisted profile snapshot or session-derived profile.
 */
export async function resolveOrCreateProfile(user: User): Promise<ProfileResolutionResult> {
  const persisted = loadPersistedProfileSession(user.id);
  const fallback = persisted ?? buildSafeFallbackProfile(user);

  try {
    // 1. Primary lookup in public.profiles by auth.uid()
    const {data: existing, error: selectErr} = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (selectErr) {
      console.warn(
        '[TS Webo Auth] Failed to fetch profile from public.profiles (continuing without logout):',
        selectErr.message,
      );
    }

    if (!selectErr && existing) {
      const typed = normalizeDatabaseProfile(existing as Profile);
      return {
        profile: typed,
        isExplicitlyDisabled: (existing as Profile).is_active === false,
        fromFallback: false,
      };
    }

    if (!selectErr && !existing) {
      console.warn(
        '[TS Webo Auth] Profile row missing in public.profiles for user; attempting auto-provisioning:',
        user.id,
      );
    }

    // 2. Try server-side SECURITY DEFINER RPC backfill if row is missing or blocked by SELECT policy
    try {
      const {data: ensured, error: ensureErr} = await supabase.rpc('ensure_own_profile');
      if (ensureErr) {
        console.warn(
          '[TS Webo Auth] ensure_own_profile RPC warning (continuing without logout):',
          ensureErr.message,
        );
      } else if (ensured) {
        const typed = normalizeDatabaseProfile(ensured as Profile);
        return {
          profile: typed,
          isExplicitlyDisabled: (ensured as Profile).is_active === false,
          fromFallback: false,
        };
      }
    } catch (rpcErr) {
      console.warn('[TS Webo Auth] ensure_own_profile RPC threw (continuing without logout):', rpcErr);
    }

    // 3. Auto-create missing own profile row (safe student role per RLS) without overwriting existing rows
    if (!selectErr && !existing) {
      const {data: inserted, error: insertErr} = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          username: fallback.username,
          display_name: fallback.display_name,
          role: 'student',
          section: fallback.section,
          allowed_sections: [],
          is_active: true,
          language: fallback.language,
          theme: fallback.theme,
        })
        .select('*')
        .maybeSingle();

      if (insertErr) {
        console.warn(
          '[TS Webo Auth] Auto-create profile row blocked or failed; using safe fallback profile:',
          insertErr.message,
        );
      } else if (inserted) {
        const typed = normalizeDatabaseProfile(inserted as Profile);
        return {
          profile: typed,
          isExplicitlyDisabled: (inserted as Profile).is_active === false,
          fromFallback: false,
        };
      }
    }
  } catch (err) {
    console.warn('[TS Webo Auth] Unexpected profile resolution error; using safe fallback profile:', err);
  }

  return {
    profile: fallback,
    isExplicitlyDisabled: false,
    fromFallback: true,
  };
}
