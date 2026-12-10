import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import {createSafeStorageFileName, normalizeUsername} from './sanitize';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key'),
);

const memoryStorage = new Map<string, string>();

const safeAuthStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Fallback when localStorage is blocked in restricted iframe contexts
    }
    return memoryStorage.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    memoryStorage.set(key, value);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Keep in-memory fallback
    }
  },
  removeItem(key: string): void {
    memoryStorage.delete(key);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage removal errors
    }
  },
};

const inTabLockQueues = new Map<string, Promise<unknown>>();

async function resilientInTabLock<R>(
  name: string,
  _acquireTimeout: number,
  fn: () => Promise<R>,
): Promise<R> {
  const previous = inTabLockQueues.get(name) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(() => fn());
  inTabLockQueues.set(name, next);
  try {
    return await next;
  } finally {
    if (inTabLockQueues.get(name) === next) {
      inTabLockQueues.delete(name);
    }
  }
}

export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: safeAuthStorage,
      lock: resilientInTabLock,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  },
);

export function usernameToEmail(username: string): string {
  return `${normalizeUsername(username)}@tswebo.app`;
}

/**
 * Uploads a file to a Supabase Storage bucket with real XMLHttpRequest upload progress
 * using the authenticated user's session JWT.
 */
export async function uploadToStorageWithProgress(params: {
  bucket: 'avatars' | 'covers' | 'lessons' | 'grades' | 'chat' | 'voice-messages';
  folderPrefix: string;
  file: File;
  fallbackExt: string;
  onProgress?: (percent: number) => void;
}): Promise<string> {
  const {bucket, folderPrefix, file, fallbackExt, onProgress} = params;
  const safeName = createSafeStorageFileName(file.name, fallbackExt);
  const objectPath = `${folderPrefix}/${safeName}`;

  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }

  const {data: sessionData} = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;

  const isPdfFile =
    bucket === 'lessons' ||
    bucket === 'grades' ||
    fallbackExt.toLowerCase() === 'pdf' ||
    file.name.toLowerCase().endsWith('.pdf');
  const rawMime = (file.type || '').split(';')[0].trim();
  const resolvedContentType = isPdfFile
    ? 'application/pdf'
    : bucket === 'voice-messages'
      ? rawMime || (fallbackExt === 'mp4' || fallbackExt === 'm4a' ? 'audio/mp4' : 'audio/webm')
      : rawMime || undefined;

  if (!accessToken || !onProgress) {
    const {error} = await supabase.storage.from(bucket).upload(objectPath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: resolvedContentType,
    });
    if (error) throw error;
    onProgress?.(100);
    const {data: urlData} = supabase.storage.from(bucket).getPublicUrl(objectPath);
    return urlData.publicUrl;
  }

  const endpoint = `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('apikey', supabaseAnonKey);
    xhr.setRequestHeader('x-upsert', 'true');
    if (resolvedContentType) {
      xhr.setRequestHeader('Content-Type', resolvedContentType);
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        const pct = Math.min(99, Math.round((evt.loaded / evt.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        try {
          const parsed = JSON.parse(xhr.responseText);
          reject(new Error(parsed.message || parsed.error || `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading file.'));
    xhr.send(file);
  });

  const {data: urlData} = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return urlData.publicUrl;
}
