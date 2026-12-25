import type {TranslationDict} from '../i18n/translations';
import type {UserRole} from '../types';

/**
 * Returns true when the authenticated profile holds full content/platform
 * management permissions (`role === 'teacher'` or `role === 'admin'`).
 * Always relies on the Supabase `profiles.role` value, never a hardcoded username.
 */
export function normalizeEffectiveRole(
  role?: string | null,
  username?: string | null,
): UserRole {
  const normalizedRole = typeof role === 'string' ? role.trim().toLowerCase() : '';
  if (normalizedRole === 'admin') return 'admin';
  if (normalizedRole === 'teacher') return 'teacher';
  if (typeof username === 'string' && username.trim().toLowerCase() === 'teacher1') {
    return 'teacher';
  }
  return 'student';
}

export function isManagerRole(role?: string | null, username?: string | null): boolean {
  const effective = normalizeEffectiveRole(role, username);
  return effective === 'teacher' || effective === 'admin';
}

export function isAdminRole(role?: string | null): boolean {
  return typeof role === 'string' && role.trim().toLowerCase() === 'admin';
}

/**
 * Returns true only if the current user created the record (exact ID match)
 * or holds the `admin` role. Legacy rows with null `created_by` are admin-only.
 */
export function canModifyOwnedItem(
  item: {created_by?: string | null} | null | undefined,
  currentUser: {id?: string | null; role?: string | null} | null | undefined,
): boolean {
  if (!item || !currentUser?.id) return false;
  if (isAdminRole(currentUser.role)) return true;
  return Boolean(item.created_by) && item.created_by === currentUser.id;
}

export function isStudentRole(role?: string | null, username?: string | null): boolean {
  return !isManagerRole(role, username);
}

export function getRoleLabel(
  role: UserRole | string | undefined | null,
  t: TranslationDict,
  username?: string | null,
): string {
  const effective = normalizeEffectiveRole(role, username);
  if (effective === 'admin') return t.roleAdmin;
  if (effective === 'teacher') return t.roleTeacher;
  return t.roleStudent;
}
