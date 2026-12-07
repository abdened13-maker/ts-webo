/**
 * Sanitizes plain user-submitted text by trimming, stripping control characters,
 * and capping maximum length. React text bindings automatically escape HTML.
 */
export function sanitizeText(value: string, maxLength = 2000): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Normalizes a login username into safe lowercase characters matching email mapping.
 */
export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
}

/**
 * Validates external URLs to strictly allow http:// or https:// protocols,
 * blocking javascript:, data:, vbscript:, and malformed URLs.
 */
export function sanitizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates PDF source URLs: allows http://, https://, blob:, and base64 PDF data URLs.
 */
export function sanitizePdfUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^data:application\/(?:pdf|octet-stream);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'blob:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Generates a collision-resistant safe filename for Supabase Storage uploads.
 */
export function createSafeStorageFileName(originalName: string, fallbackExt: string): string {
  const extMatch = originalName.toLowerCase().match(/\.([a-z0-9]{1,8})$/);
  const ext = extMatch ? extMatch[1] : fallbackExt;
  const base = originalName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '_')
    .slice(0, 32) || 'file';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}_${rand}_${base}.${ext}`;
}

/**
 * Formats byte sizes cleanly with tabular-ready units.
 */
export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const num = bytes / Math.pow(1024, i);
  return `${num.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
