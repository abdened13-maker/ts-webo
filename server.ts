import 'dotenv/config';
import express, {type Request, type Response, type NextFunction} from 'express';
import path from 'path';
import fs from 'fs';
import {createClient, type SupabaseClient, type User} from '@supabase/supabase-js';
import * as webpush from 'web-push';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const vapidPublicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
const vapidPrivateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
const vapidSubject = (process.env.VAPID_SUBJECT || 'mailto:admin@tswebo.app').trim();

let vapidConfigured = false;
if (vapidPublicKey && vapidPrivateKey) {
  try {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    vapidConfigured = true;
  } catch (err) {
    console.warn('Invalid VAPID configuration, Web Push disabled:', err);
    vapidConfigured = false;
  }
}

function getAdminClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function getAnonClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function getUserScopedClient(token: string): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function getAuthedUserFromReq(req: Request): Promise<{
  user: User;
  token: string;
  dbClient: SupabaseClient;
} | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const admin = getAdminClient();
  const verifier = admin || getAnonClient();
  if (!verifier) return null;

  const {data, error} = await verifier.auth.getUser(token);
  if (error || !data.user) return null;

  const dbClient = admin || getUserScopedClient(token);
  if (!dbClient) return null;

  return {user: data.user, token, dbClient};
}

function normalizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
}

function canManageSection(allowedSections: unknown, targetSection: string): boolean {
  const list = Array.isArray(allowedSections)
    ? allowedSections.filter((s): s is string => typeof s === 'string')
    : ['*'];
  if (list.includes('*')) return true;
  if (!targetSection) return false;
  return list.includes(targetSection);
}

interface AuthedRequest extends Request {
  teacherId?: string;
  allowedSections?: string[];
  isFullScopeTeacher?: boolean;
}

async function requireTeacher(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({error: 'Missing authorization token'});
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({error: 'Empty authorization token'});
      return;
    }

    const admin = getAdminClient();
    const verifier = admin || getAnonClient();
    if (!verifier) {
      res.status(503).json({
        error: 'Supabase environment variables are not configured on the server.',
      });
      return;
    }

    const {data: userData, error: userErr} = await verifier.auth.getUser(token);
    if (userErr || !userData.user) {
      res.status(401).json({error: 'Invalid or expired session token'});
      return;
    }

    if (!admin) {
      res.status(503).json({
        error: 'SUPABASE_SERVICE_ROLE_KEY is required on the server for account administration.',
      });
      return;
    }

    const {data: profile, error: profileErr} = await admin
      .from('profiles')
      .select('id, role, is_active, allowed_sections')
      .eq('id', userData.user.id)
      .single();

    if (profileErr || !profile || profile.role !== 'teacher' || !profile.is_active) {
      res.status(403).json({error: 'Teacher permissions required'});
      return;
    }

    const allowed = Array.isArray(profile.allowed_sections)
      ? (profile.allowed_sections as string[])
      : ['*'];

    req.teacherId = userData.user.id;
    req.allowedSections = allowed;
    req.isFullScopeTeacher = allowed.includes('*');
    next();
  } catch (err) {
    console.error('Teacher auth error:', err);
    res.status(500).json({error: 'Failed to verify teacher permissions'});
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  // Health & config status endpoint (never exposes secret values)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      supabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
      adminConfigured: Boolean(supabaseUrl && supabaseServiceRoleKey),
      pushConfigured: vapidConfigured,
    });
  });

  // Public Web Push status & public VAPID key (never exposes private key)
  app.get('/api/push/config', (_req, res) => {
    res.json({
      configured: vapidConfigured,
      publicKey: vapidConfigured ? vapidPublicKey : '',
      hasServiceRole: Boolean(supabaseUrl && supabaseServiceRoleKey),
    });
  });

  // Save authenticated user's browser Web Push subscription
  app.post('/api/push/subscribe', async (req, res) => {
    try {
      const auth = await getAuthedUserFromReq(req);
      if (!auth) {
        res.status(401).json({error: 'Unauthorized'});
        return;
      }

      const rawSub = (req.body?.subscription || req.body) as {
        endpoint?: unknown;
        keys?: {p256dh?: unknown; auth?: unknown};
      };
      const endpoint = typeof rawSub?.endpoint === 'string' ? rawSub.endpoint.trim() : '';
      const p256dh = typeof rawSub?.keys?.p256dh === 'string' ? rawSub.keys.p256dh.trim() : '';
      const authKey = typeof rawSub?.keys?.auth === 'string' ? rawSub.keys.auth.trim() : '';

      if (!endpoint || !p256dh || !authKey || !endpoint.startsWith('https://')) {
        res.status(400).json({error: 'Invalid Web Push subscription payload'});
        return;
      }

      const userAgent =
        typeof req.body?.userAgent === 'string' ? req.body.userAgent.slice(0, 180) : '';

      const {error} = await auth.dbClient.from('push_subscriptions').upsert(
        {
          user_id: auth.user.id,
          endpoint,
          p256dh,
          auth: authKey,
          user_agent: userAgent,
          updated_at: new Date().toISOString(),
        },
        {onConflict: 'user_id,endpoint'},
      );

      if (error) {
        res.status(400).json({error: error.message});
        return;
      }

      res.json({ok: true});
    } catch (err) {
      console.error('Push subscribe error:', err);
      res.status(500).json({error: 'Failed to store push subscription'});
    }
  });

  // Remove a browser Web Push subscription
  app.delete('/api/push/subscribe', async (req, res) => {
    try {
      const auth = await getAuthedUserFromReq(req);
      if (!auth) {
        res.status(401).json({error: 'Unauthorized'});
        return;
      }
      const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';
      if (!endpoint) {
        res.status(400).json({error: 'Missing subscription endpoint'});
        return;
      }

      await auth.dbClient
        .from('push_subscriptions')
        .delete()
        .eq('user_id', auth.user.id)
        .eq('endpoint', endpoint);

      res.json({ok: true});
    } catch (err) {
      console.error('Push unsubscribe error:', err);
      res.status(500).json({error: 'Failed to remove push subscription'});
    }
  });

  // Send a test Web Push notification to the authenticated user's devices
  app.post('/api/push/test', async (req, res) => {
    try {
      if (!vapidConfigured) {
        res.status(503).json({error: 'VAPID keys are not configured on the server.'});
        return;
      }
      const auth = await getAuthedUserFromReq(req);
      if (!auth) {
        res.status(401).json({error: 'Unauthorized'});
        return;
      }

      const {data: subs, error} = await auth.dbClient
        .from('push_subscriptions')
        .select('id, endpoint, p256dh, auth')
        .eq('user_id', auth.user.id);

      if (error) {
        res.status(400).json({error: error.message});
        return;
      }

      const list = (subs || []) as Array<{
        id: string;
        endpoint: string;
        p256dh: string;
        auth: string;
      }>;

      if (list.length === 0) {
        res.json({sent: 0, failed: 0, pruned: 0});
        return;
      }

      const title =
        typeof req.body?.title === 'string' && req.body.title.trim()
          ? req.body.title.trim().slice(0, 120)
          : 'Web D Ghazwet';
      const body =
        typeof req.body?.body === 'string' && req.body.body.trim()
          ? req.body.body.trim().slice(0, 220)
          : 'Push notifications are active and connected.';

      const payload = JSON.stringify({
        title,
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: `tswebo-test-${Date.now()}`,
        data: {tab: 'settings'},
      });

      let sent = 0;
      let failed = 0;
      const expiredIds: string[] = [];

      await Promise.all(
        list.map(async (sub) => {
          try {
            await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: {p256dh: sub.p256dh, auth: sub.auth},
              },
              payload,
            );
            sent += 1;
          } catch (pushErr: unknown) {
            failed += 1;
            const statusCode =
              typeof pushErr === 'object' && pushErr !== null && 'statusCode' in pushErr
                ? Number((pushErr as {statusCode?: number}).statusCode)
                : 0;
            if (statusCode === 404 || statusCode === 410) {
              expiredIds.push(sub.id);
            }
          }
        }),
      );

      if (expiredIds.length > 0) {
        await auth.dbClient.from('push_subscriptions').delete().in('id', expiredIds);
      }

      res.json({sent, failed, pruned: expiredIds.length});
    } catch (err) {
      console.error('Push test error:', err);
      res.status(500).json({error: 'Failed to dispatch test push notification'});
    }
  });

  // Dispatch Web Push notifications for a real persisted DB notification (never notifies the actor)
  app.post('/api/push/dispatch', async (req, res) => {
    try {
      if (!vapidConfigured) {
        res.json({skipped: true, reason: 'vapid_unconfigured', sent: 0});
        return;
      }
      const admin = getAdminClient();
      if (!admin) {
        res.json({skipped: true, reason: 'service_role_unconfigured', sent: 0});
        return;
      }

      const auth = await getAuthedUserFromReq(req);
      if (!auth) {
        res.status(401).json({error: 'Unauthorized'});
        return;
      }

      const notificationId =
        typeof req.body?.notificationId === 'string' ? req.body.notificationId.trim() : '';
      const notifType = typeof req.body?.type === 'string' ? req.body.type.trim() : '';

      let notifQuery = admin
        .from('notifications')
        .select('id, type, title, body, target_id, target_tab, target_user_id, recipient_role, actor_id, created_at')
        .order('created_at', {ascending: false})
        .limit(1);

      if (notificationId) {
        notifQuery = notifQuery.eq('id', notificationId);
      } else {
        const sinceIso = new Date(Date.now() - 30_000).toISOString();
        notifQuery = notifQuery.eq('actor_id', auth.user.id).gte('created_at', sinceIso);
        if (notifType) {
          notifQuery = notifQuery.eq('type', notifType);
        }
      }

      const {data: notifRows, error: notifErr} = await notifQuery;
      if (notifErr || !notifRows || notifRows.length === 0) {
        res.json({sent: 0, skipped: true});
        return;
      }

      const notif = notifRows[0] as {
        id: string;
        type: string;
        title: string;
        body: string;
        target_id: string | null;
        target_tab: string | null;
        target_user_id: string | null;
        recipient_role: string | null;
        actor_id: string | null;
      };

      // Verify caller matches notification actor or is an active teacher
      if (notif.actor_id && notif.actor_id !== auth.user.id) {
        const {data: callerProfile} = await admin
          .from('profiles')
          .select('role, is_active')
          .eq('id', auth.user.id)
          .maybeSingle();
        if (!callerProfile || callerProfile.role !== 'teacher' || !callerProfile.is_active) {
          res.status(403).json({error: 'Forbidden'});
          return;
        }
      }

      // Resolve eligible recipient user IDs
      let recipientIds: string[] = [];
      if (notif.target_user_id) {
        recipientIds = [notif.target_user_id];
      } else {
        let profQuery = admin.from('profiles').select('id').eq('is_active', true);
        if (notif.recipient_role === 'teacher') {
          profQuery = profQuery.eq('role', 'teacher');
        } else if (notif.recipient_role === 'student') {
          profQuery = profQuery.eq('role', 'student');
        }
        const {data: profs} = await profQuery;
        recipientIds = ((profs || []) as Array<{id: string}>).map((p) => p.id);
      }

      // Never notify the actor about their own action
      const actorId = notif.actor_id || auth.user.id;
      recipientIds = recipientIds.filter((id) => id !== actorId);

      if (recipientIds.length === 0) {
        res.json({sent: 0, failed: 0, pruned: 0});
        return;
      }

      // Respect recipient notification preferences
      const {data: prefRows} = await admin
        .from('notification_preferences')
        .select('user_id, enabled, event_toggles')
        .in('user_id', recipientIds);

      const prefMap = new Map<
        string,
        {enabled?: boolean; event_toggles?: Record<string, boolean>}
      >();
      ((prefRows || []) as Array<{user_id: string; enabled: boolean; event_toggles: Record<string, boolean>}>).forEach(
        (row) => {
          prefMap.set(row.user_id, row);
        },
      );

      const allowedRecipients = recipientIds.filter((uid) => {
        const pref = prefMap.get(uid);
        if (!pref) return true;
        if (pref.enabled === false) return false;
        if (pref.event_toggles && pref.event_toggles[notif.type] === false) return false;
        return true;
      });

      if (allowedRecipients.length === 0) {
        res.json({sent: 0, failed: 0, pruned: 0});
        return;
      }

      const {data: subs} = await admin
        .from('push_subscriptions')
        .select('id, endpoint, p256dh, auth')
        .in('user_id', allowedRecipients);

      const subList = (subs || []) as Array<{
        id: string;
        endpoint: string;
        p256dh: string;
        auth: string;
      }>;

      if (subList.length === 0) {
        res.json({sent: 0, failed: 0, pruned: 0});
        return;
      }

      const pushPayload = JSON.stringify({
        title: notif.title,
        body: notif.body || notif.title,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: `tswebo-notif-${notif.id}`,
        data: {
          notificationId: notif.id,
          type: notif.type,
          tab: notif.target_tab || 'lessons',
          targetId: notif.target_id || '',
        },
      });

      let sent = 0;
      let failed = 0;
      const expiredIds: string[] = [];

      await Promise.all(
        subList.map(async (sub) => {
          try {
            await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: {p256dh: sub.p256dh, auth: sub.auth},
              },
              pushPayload,
            );
            sent += 1;
          } catch (pushErr: unknown) {
            failed += 1;
            const statusCode =
              typeof pushErr === 'object' && pushErr !== null && 'statusCode' in pushErr
                ? Number((pushErr as {statusCode?: number}).statusCode)
                : 0;
            if (statusCode === 404 || statusCode === 410) {
              expiredIds.push(sub.id);
            }
          }
        }),
      );

      if (expiredIds.length > 0) {
        await admin.from('push_subscriptions').delete().in('id', expiredIds);
      }

      res.json({sent, failed, pruned: expiredIds.length});
    } catch (err) {
      console.error('Push dispatch error:', err);
      res.status(500).json({error: 'Failed to dispatch Web Push notification'});
    }
  });

  // Create a new student or teacher account
  app.post('/api/admin/users', requireTeacher, async (req: AuthedRequest, res: Response) => {
    try {
      const admin = getAdminClient();
      if (!admin) {
        res.status(503).json({error: 'SUPABASE_SERVICE_ROLE_KEY not configured'});
        return;
      }

      const requestedRole =
        typeof req.body?.role === 'string' ? req.body.role.trim().toLowerCase() : 'student';
      if (requestedRole === 'admin') {
        res.status(403).json({error: 'Assigning admin role is strictly prohibited.'});
        return;
      }

      const role = requestedRole === 'teacher' ? 'teacher' : 'student';
      if (role === 'teacher' && !req.isFullScopeTeacher) {
        res.status(403).json({error: 'Only full-scope teachers can create another teacher account.'});
        return;
      }

      const username = normalizeUsername(req.body?.username);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const displayName =
        typeof req.body?.displayName === 'string' && req.body.displayName.trim()
          ? req.body.displayName.trim().slice(0, 80)
          : '';
      const section =
        typeof req.body?.section === 'string' ? req.body.section.trim().slice(0, 64) : '';

      if (!username || username.length < 3 || username.length > 32) {
        res.status(400).json({error: 'Username must be 3–32 characters (letters, numbers, ., _, -).'});
        return;
      }
      if (!displayName) {
        res.status(400).json({error: 'Full name is required.'});
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({error: 'Password must be at least 6 characters.'});
        return;
      }
      if (role === 'student' && !section) {
        res.status(400).json({error: 'Class section is required for student accounts.'});
        return;
      }
      if (role === 'student' && !canManageSection(req.allowedSections, section)) {
        res.status(403).json({error: `You are not authorized to add students in section "${section}".`});
        return;
      }

      const {data: existingUser} = await admin
        .from('profiles')
        .select('id')
        .eq('username', username)
        .maybeSingle();

      if (existingUser) {
        res.status(409).json({error: `Username "${username}" is already taken.`});
        return;
      }

      const email = `${username}@tswebo.app`;

      const {data: created, error: createErr} = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          username,
          display_name: displayName,
          role,
          section,
        },
      });

      if (createErr || !created.user) {
        res.status(400).json({error: createErr?.message || 'Unable to create account'});
        return;
      }

      const {data: profile, error: profileErr} = await admin
        .from('profiles')
        .upsert({
          id: created.user.id,
          username,
          display_name: displayName,
          role,
          section,
          allowed_sections: role === 'teacher' ? ['*'] : [],
          is_active: true,
          language: 'ar',
          theme: 'dark',
        })
        .select('*')
        .single();

      if (profileErr || !profile) {
        // Compensating rollback: prevent orphaned auth.users account if profile insert fails
        await admin.auth.admin.deleteUser(created.user.id);
        res.status(400).json({
          error: `Profile creation failed (${profileErr?.message || 'unknown error'}). Auth account was rolled back.`,
        });
        return;
      }

      res.status(201).json({user: profile});
    } catch (err) {
      console.error('Create user error:', err);
      res.status(500).json({error: 'Server error creating user'});
    }
  });

  // Reset a user's password
  app.patch('/api/admin/users/:id/password', requireTeacher, async (req: AuthedRequest, res: Response) => {
    try {
      const admin = getAdminClient();
      if (!admin) {
        res.status(503).json({error: 'SUPABASE_SERVICE_ROLE_KEY not configured'});
        return;
      }

      const targetId = String(req.params.id || '').trim();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!targetId) {
        res.status(400).json({error: 'Missing user ID'});
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({error: 'Password must be at least 6 characters.'});
        return;
      }

      const {data: targetProfile} = await admin
        .from('profiles')
        .select('id, role, section')
        .eq('id', targetId)
        .single();

      if (!targetProfile) {
        res.status(404).json({error: 'User not found'});
        return;
      }
      if (
        targetProfile.id !== req.teacherId &&
        (targetProfile.role === 'teacher'
          ? !req.isFullScopeTeacher
          : !canManageSection(req.allowedSections, targetProfile.section))
      ) {
        res.status(403).json({error: 'You are not authorized to manage this student section.'});
        return;
      }

      const {error} = await admin.auth.admin.updateUserById(targetId, {password});
      if (error) {
        res.status(400).json({error: error.message});
        return;
      }

      res.json({ok: true});
    } catch (err) {
      console.error('Reset password error:', err);
      res.status(500).json({error: 'Server error resetting password'});
    }
  });

  // Disable or enable a user account
  app.patch('/api/admin/users/:id/status', requireTeacher, async (req: AuthedRequest, res: Response) => {
    try {
      const admin = getAdminClient();
      if (!admin) {
        res.status(503).json({error: 'SUPABASE_SERVICE_ROLE_KEY not configured'});
        return;
      }

      const targetId = String(req.params.id || '').trim();
      const isActive = Boolean(req.body?.isActive);
      if (!targetId) {
        res.status(400).json({error: 'Missing user ID'});
        return;
      }
      if (targetId === req.teacherId && !isActive) {
        res.status(400).json({error: 'You cannot disable your own active teacher account.'});
        return;
      }

      const {data: targetProfile} = await admin
        .from('profiles')
        .select('id, role, section')
        .eq('id', targetId)
        .single();

      if (!targetProfile) {
        res.status(404).json({error: 'User not found'});
        return;
      }
      if (targetProfile.role === 'teacher' && !req.isFullScopeTeacher) {
        res.status(403).json({error: 'Only full-scope teachers can modify another teacher account.'});
        return;
      }
      if (
        targetProfile.role === 'student' &&
        !canManageSection(req.allowedSections, targetProfile.section)
      ) {
        res.status(403).json({error: 'You are not authorized to manage this student section.'});
        return;
      }

      const {error: authErr} = await admin.auth.admin.updateUserById(targetId, {
        ban_duration: isActive ? 'none' : '876000h',
      });
      if (authErr) {
        res.status(400).json({error: authErr.message});
        return;
      }

      const {data: profile, error: profErr} = await admin
        .from('profiles')
        .update({is_active: isActive})
        .eq('id', targetId)
        .select('*')
        .single();

      if (profErr) {
        res.status(400).json({error: profErr.message});
        return;
      }

      res.json({user: profile});
    } catch (err) {
      console.error('Toggle status error:', err);
      res.status(500).json({error: 'Server error updating user status'});
    }
  });

  // Delete a user account
  app.delete('/api/admin/users/:id', requireTeacher, async (req: AuthedRequest, res: Response) => {
    try {
      const admin = getAdminClient();
      if (!admin) {
        res.status(503).json({error: 'SUPABASE_SERVICE_ROLE_KEY not configured'});
        return;
      }

      const targetId = String(req.params.id || '').trim();
      if (!targetId) {
        res.status(400).json({error: 'Missing user ID'});
        return;
      }
      if (targetId === req.teacherId) {
        res.status(400).json({error: 'You cannot delete your own account.'});
        return;
      }

      const {data: targetProfile} = await admin
        .from('profiles')
        .select('id, role, section')
        .eq('id', targetId)
        .single();

      if (!targetProfile) {
        res.status(404).json({error: 'User not found'});
        return;
      }
      if (targetProfile.role === 'teacher' && !req.isFullScopeTeacher) {
        res.status(403).json({error: 'Only full-scope teachers can delete another teacher account.'});
        return;
      }
      if (
        targetProfile.role === 'student' &&
        !canManageSection(req.allowedSections, targetProfile.section)
      ) {
        res.status(403).json({error: 'You are not authorized to delete students outside your sections.'});
        return;
      }

      const {error} = await admin.auth.admin.deleteUser(targetId);
      if (error) {
        res.status(400).json({error: error.message});
        return;
      }

      res.json({ok: true});
    } catch (err) {
      console.error('Delete user error:', err);
      res.status(500).json({error: 'Server error deleting user'});
    }
  });

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TS Webo server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
