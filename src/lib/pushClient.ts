import type {
  NotificationEventType,
  NotificationPreferences,
  PushConfigStatus,
} from '../types';
import {supabase, isSupabaseConfigured} from './supabase';

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: true,
  soundEnabled: true,
  volume: 80,
  eventToggles: {
    message: true,
    lesson: true,
    announcement: true,
    grade: true,
    registration: true,
    comment: true,
    contact: true,
    support: true,
    system: true,
  },
  soundMap: {
    message: 'pulse',
    comment: 'pulse',
    lesson: 'chime',
    grade: 'chime',
    announcement: 'chord',
    registration: 'alert',
    contact: 'alert',
    support: 'alert',
    system: 'alert',
  },
};

function mergePreferences(raw: Partial<NotificationPreferences> | null | undefined): NotificationPreferences {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      eventToggles: {...DEFAULT_NOTIFICATION_PREFERENCES.eventToggles},
      soundMap: {...DEFAULT_NOTIFICATION_PREFERENCES.soundMap},
    };
  }
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULT_NOTIFICATION_PREFERENCES.enabled,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.soundEnabled,
    volume:
      typeof raw.volume === 'number' && Number.isFinite(raw.volume)
        ? Math.min(100, Math.max(0, raw.volume))
        : DEFAULT_NOTIFICATION_PREFERENCES.volume,
    eventToggles: {
      ...DEFAULT_NOTIFICATION_PREFERENCES.eventToggles,
      ...(raw.eventToggles || {}),
    },
    soundMap: {
      ...DEFAULT_NOTIFICATION_PREFERENCES.soundMap,
      ...(raw.soundMap || {}),
    },
  };
}

export async function loadNotificationPreferences(
  userId: string,
): Promise<NotificationPreferences> {
  let localPrefs: NotificationPreferences | null = null;
  try {
    const rawLocal = localStorage.getItem(`tswebo_notif_prefs_${userId}`);
    if (rawLocal) {
      localPrefs = mergePreferences(JSON.parse(rawLocal) as Partial<NotificationPreferences>);
    }
  } catch {
    // ignore invalid local cache
  }

  if (isSupabaseConfigured) {
    try {
      const {data, error} = await supabase
        .from('notification_preferences')
        .select('enabled, sound_enabled, volume, event_toggles, sound_map')
        .eq('user_id', userId)
        .maybeSingle();

      if (!error && data) {
        const merged = mergePreferences({
          enabled: data.enabled,
          soundEnabled: data.sound_enabled,
          volume: data.volume,
          eventToggles: data.event_toggles as Record<NotificationEventType, boolean>,
          soundMap: data.sound_map as NotificationPreferences['soundMap'],
        });
        try {
          localStorage.setItem(`tswebo_notif_prefs_${userId}`, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      }
    } catch {
      // gracefully fallback to localStorage if table doesn't exist yet
    }
  }

  return localPrefs || mergePreferences(null);
}

export async function saveNotificationPreferences(
  userId: string,
  prefs: NotificationPreferences,
): Promise<void> {
  const sanitized = mergePreferences(prefs);
  try {
    localStorage.setItem(`tswebo_notif_prefs_${userId}`, JSON.stringify(sanitized));
  } catch {
    // ignore storage quota errors
  }

  if (!isSupabaseConfigured) return;

  try {
    await supabase.from('notification_preferences').upsert({
      user_id: userId,
      enabled: sanitized.enabled,
      sound_enabled: sanitized.soundEnabled,
      volume: sanitized.volume,
      event_toggles: sanitized.eventToggles,
      sound_map: sanitized.soundMap,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // non-blocking fallback when schema hasn't been migrated yet
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export interface BrowserPushState {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  serviceWorkerReady: boolean;
  subscribed: boolean;
  endpoint: string | null;
}

export async function fetchPushConfig(): Promise<PushConfigStatus> {
  try {
    const res = await fetch('/api/push/config');
    if (!res.ok) {
      return {configured: false, publicKey: '', hasServiceRole: false};
    }
    const data = (await res.json()) as Partial<PushConfigStatus>;
    return {
      configured: Boolean(data.configured),
      publicKey: typeof data.publicKey === 'string' ? data.publicKey : '',
      hasServiceRole: Boolean(data.hasServiceRole),
    };
  } catch {
    return {configured: false, publicKey: '', hasServiceRole: false};
  }
}

export async function getBrowserPushState(): Promise<BrowserPushState> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  ) {
    return {
      supported: false,
      permission: 'unsupported',
      serviceWorkerReady: false,
      subscribed: false,
      endpoint: null,
    };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      return {
        supported: true,
        permission: Notification.permission,
        serviceWorkerReady: false,
        subscribed: false,
        endpoint: null,
      };
    }
    const sub = await registration.pushManager.getSubscription();
    return {
      supported: true,
      permission: Notification.permission,
      serviceWorkerReady: true,
      subscribed: Boolean(sub),
      endpoint: sub?.endpoint || null,
    };
  } catch {
    return {
      supported: true,
      permission: Notification.permission,
      serviceWorkerReady: false,
      subscribed: false,
      endpoint: null,
    };
  }
}

async function getAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const {data} = await supabase.auth.getSession();
  return data.session?.access_token || null;
}

export async function subscribeBrowserPush(vapidPublicKey: string): Promise<{
  ok: boolean;
  permission: NotificationPermission;
  subscribed: boolean;
  error?: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {ok: false, permission: 'denied', subscribed: false, error: 'Notifications unsupported'};
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      permission,
      subscribed: false,
      error: permission === 'denied' ? 'Permission denied in browser settings' : 'Permission dismissed',
    };
  }

  if (!vapidPublicKey || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return {ok: true, permission, subscribed: false};
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }

    const token = await getAccessToken();
    if (!token) {
      return {ok: false, permission, subscribed: false, error: 'Missing active session'};
    }

    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        userAgent: navigator.userAgent.slice(0, 180),
      }),
    });

    if (!res.ok) {
      const payload = (await res.json().catch(() => ({}))) as {error?: string};
      return {
        ok: false,
        permission,
        subscribed: false,
        error: payload.error || `Subscription failed (${res.status})`,
      };
    }

    return {ok: true, permission, subscribed: true};
  } catch (err) {
    return {
      ok: false,
      permission,
      subscribed: false,
      error: err instanceof Error ? err.message : 'Unable to subscribe push',
    };
  }
}

export async function unsubscribeBrowserPush(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    const endpoint = subscription?.endpoint;
    if (subscription) {
      await subscription.unsubscribe();
    }
    if (endpoint) {
      const token = await getAccessToken();
      if (token) {
        await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({endpoint}),
        });
      }
    }
  } catch {
    // ignore cleanup failure
  }
}

export async function sendTestPushNotification(
  fallbackTitle: string,
  fallbackBody: string,
): Promise<{
  mode: 'server' | 'local' | 'failed';
  sentCount?: number;
  error?: string;
}> {
  try {
    const token = await getAccessToken();
    const state = await getBrowserPushState();

    if (token && state.subscribed) {
      const res = await fetch('/api/push/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: fallbackTitle,
          body: fallbackBody,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {sent?: number};
        if ((data.sent || 0) > 0) {
          return {mode: 'server', sentCount: data.sent};
        }
      }
    }

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.showNotification(fallbackTitle, {
            body: fallbackBody,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: 'tswebo-local-test',
            data: {tab: 'settings'},
          });
          return {mode: 'local', sentCount: 1};
        }
      }
      new Notification(fallbackTitle, {
        body: fallbackBody,
        icon: '/pwa-192x192.png',
      });
      return {mode: 'local', sentCount: 1};
    }

    return {mode: 'failed', error: 'Browser notification permission is not granted.'};
  } catch (err) {
    return {
      mode: 'failed',
      error: err instanceof Error ? err.message : 'Test push failed',
    };
  }
}

export async function dispatchServerPush(params: {
  notificationId?: string;
  type?: NotificationEventType;
  targetId?: string;
}): Promise<void> {
  try {
    const token = await getAccessToken();
    if (!token) return;
    await fetch('/api/push/dispatch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });
  } catch {
    // non-blocking best-effort server push
  }
}
