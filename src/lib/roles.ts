import type {TranslationDict} from '../i18n/translations';
import type {UserRole} from '../types';

/**
 * Returns true when the authenticated profile holds full content/platform
 * management permissions (`role === 'teacher'` or `role === 'admin'`).
 * Always relies on the Supabase `profiles.role` value, never a hardcoded username.
 */
export function isManagerRole(role?: string | null): boolean {
  return role === 'teacher' || role === 'admin';
}

export function isAdminRole(role?: string | null): boolean {
  return role === 'admin';
}

export function isStudentRole(role?: string | null): boolean {
  return !isManagerRole(role);
}

export function getRoleLabel(
  role: UserRole | string | undefined | null,
  t: TranslationDict,
): string {
  if (role === 'admin') return t.roleAdmin;
  if (role === 'teacher') return t.roleTeacher;
  return t.roleStudent;
}
