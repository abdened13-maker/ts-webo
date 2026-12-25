import 'dotenv/config';
import express, {type Request, type Response, type NextFunction} from 'express';
import path from 'path';
import fs from 'fs';
import {createClient, type SupabaseClient, type User} from '@supabase/supabase-js';
import * as webpush from 'web-push';
import {GoogleGenAI, Type} from '@google/genai';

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

function isManagerRole(role: unknown): boolean {
  return role === 'teacher' || role === 'admin';
}

function isAdminRole(role: unknown): boolean {
  return role === 'admin';
}

interface AuthedRequest extends Request {
  teacherId?: string;
  callerRole?: string;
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

    if (profileErr || !profile || !isManagerRole(profile.role) || !profile.is_active) {
      res.status(403).json({error: 'Teacher or admin permissions required'});
      return;
    }

    const rawAllowed = Array.isArray(profile.allowed_sections)
      ? (profile.allowed_sections as string[])
      : [];
    const allowed = rawAllowed.length > 0 ? rawAllowed : ['*'];

    req.teacherId = userData.user.id;
    req.callerRole = String(profile.role);
    req.allowedSections = allowed;
    req.isFullScopeTeacher = isAdminRole(profile.role) || allowed.includes('*');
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
        if (!callerProfile || !isManagerRole(callerProfile.role) || !callerProfile.is_active) {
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
          profQuery = profQuery.in('role', ['teacher', 'admin']);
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

      const callerIsAdmin = isAdminRole(req.callerRole);
      const requestedRole =
        typeof req.body?.role === 'string' ? req.body.role.trim().toLowerCase() : 'student';
      if (requestedRole === 'admin' && !callerIsAdmin) {
        res.status(403).json({error: 'Only administrators can create admin accounts.'});
        return;
      }

      const role =
        requestedRole === 'admin'
          ? 'admin'
          : requestedRole === 'teacher'
            ? 'teacher'
            : 'student';
      if (role === 'teacher' && !req.isFullScopeTeacher) {
        res.status(403).json({error: 'Only full-scope teachers or admins can create another teacher account.'});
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
          allowed_sections: isManagerRole(role) ? ['*'] : [],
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
        (isAdminRole(targetProfile.role)
          ? !isAdminRole(req.callerRole)
          : targetProfile.role === 'teacher'
            ? !req.isFullScopeTeacher
            : !canManageSection(req.allowedSections, targetProfile.section))
      ) {
        res.status(403).json({error: 'You are not authorized to manage this account.'});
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
      if (isAdminRole(targetProfile.role) && !isAdminRole(req.callerRole)) {
        res.status(403).json({error: 'Only administrators can modify admin accounts.'});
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
      if (isAdminRole(targetProfile.role) && !isAdminRole(req.callerRole)) {
        res.status(403).json({error: 'Only administrators can delete admin accounts.'});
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

  // AI Smart Lesson Scanner & Visual Study Note Generator (Gemini Vision)
  const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  app.post(
    '/api/extensions/scan-lesson',
    express.json({limit: '16mb'}),
    async (req: Request, res: Response) => {
      try {
        const auth = await getAuthedUserFromReq(req);
        if (!auth) {
          console.error('[scan-lesson error] 401 UNAUTHORIZED: missing or invalid Supabase bearer token');
          res.status(401).json({
            code: 'UNAUTHORIZED',
            error: 'Unauthorized: missing or expired session token.',
          });
          return;
        }

        const geminiApiKey = (
          process.env.GEMINI_API_KEY ||
          process.env.VITE_GEMINI_API_KEY ||
          ''
        ).trim();
        if (!geminiApiKey || geminiApiKey === 'MY_GEMINI_API_KEY') {
          console.error('[scan-lesson error] 503 MISSING_KEY: GEMINI_API_KEY is not configured');
          res.status(503).json({
            code: 'MISSING_KEY',
            error: 'GEMINI_API_KEY is not configured on the server.',
          });
          return;
        }

        const rawImageInput =
          typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
        let inferredMime = '';
        let rawBase64 = rawImageInput;

        const dataUriMatch = rawImageInput.match(/^data:([^;]+);base64,([\s\S]+)$/i);
        if (dataUriMatch) {
          inferredMime = dataUriMatch[1].trim().toLowerCase();
          rawBase64 = dataUriMatch[2].replace(/\s+/g, '');
        } else {
          rawBase64 = rawImageInput
            .replace(/^data:[^;]+;base64,/i, '')
            .replace(/\s+/g, '');
        }

        let normalizedMime = (
          typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()
            ? req.body.mimeType.trim().toLowerCase()
            : inferredMime
        ).split(';')[0];

        if (normalizedMime === 'image/jpg' || normalizedMime === 'image/pjpeg') {
          normalizedMime = 'image/jpeg';
        }
        if (!normalizedMime || !ALLOWED_IMAGE_MIMES.has(normalizedMime)) {
          if (inferredMime && ALLOWED_IMAGE_MIMES.has(inferredMime)) {
            normalizedMime = inferredMime;
          } else if (normalizedMime.startsWith('image/')) {
            // Fallback to JPEG only if an uncommon browser MIME slipped through without data-URI header
            normalizedMime = 'image/jpeg';
          } else {
            console.error('[scan-lesson error] 400 INVALID_IMAGE: unsupported mimeType', {
              rawMime: req.body?.mimeType,
              inferredMime,
            });
            res.status(400).json({
              code: 'INVALID_IMAGE',
              error: `Unsupported image format (${normalizedMime || 'unknown'}). Use JPEG, PNG, WebP, or GIF.`,
            });
            return;
          }
        }

        if (!rawBase64 || rawBase64.length > 14_000_000 || !/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
          console.error('[scan-lesson error] 400 INVALID_IMAGE: empty, oversized, or invalid base64 payload', {
            length: rawBase64.length,
          });
          res.status(400).json({
            code: 'INVALID_IMAGE',
            error: 'Invalid or oversized image base64 payload.',
          });
          return;
        }

        const reqLang = req.body?.language;
        const outputLanguage: 'ar' | 'en' | 'fr' =
          reqLang === 'en' || reqLang === 'fr' ? reqLang : 'ar';

        const langInstruction =
          outputLanguage === 'ar'
            ? 'Target output language: Arabic (العربية). Write 100% of the lesson title, overview, section headings, summaries, bullet point explanations, callout labels/text, diagramFlow titles/steps, code captions, and keyTakeaways in clear, natural Modern Standard Arabic. Keep all programming code snippets (codeBlock.code), HTML/CSS/JS/Java/SQL tags, syntax keywords, and technical identifiers exact and unmodified in clean English/code syntax.'
            : outputLanguage === 'fr'
              ? 'Target output language: French (Français). Write 100% of the lesson title, overview, section headings, summaries, bullet point explanations, callout labels/text, diagramFlow titles/steps, code captions, and keyTakeaways in clear, natural, academic French. Keep all programming code snippets (codeBlock.code), HTML/CSS/JS/Java/SQL tags, syntax keywords, and technical identifiers exact and unmodified.'
              : 'Target output language: English. Write 100% of the lesson title, overview, section headings, summaries, bullet point explanations, callout labels/text, diagramFlow titles/steps, code captions, and keyTakeaways in clear, natural English. Keep all programming code snippets (codeBlock.code), HTML/CSS/JS/Java/SQL tags, syntax keywords, and technical identifiers exact and unmodified.';

        const ai = new GoogleGenAI({
          apiKey: geminiApiKey,
        });

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    data: rawBase64,
                    mimeType: normalizedMime,
                  },
                },
                {
                  text: `Analyze this lesson image (whiteboard, notebook, textbook, slides, or code sheet). Extract every key concept, fix any OCR/spelling errors, clean up and accurately format any code snippets, and produce a clean, well-structured visual study note sheet strictly following the target output language.\n\n${langInstruction}`,
                },
              ],
            },
          ],
          config: {
            systemInstruction:
              'You are a master Computer Science and Web Development instructor creating crisp, scannable, visually structured study sheets (inspired by clean HTML & Java study notes). Be concise, accurate, and pedagogical. Never invent unrelated content; faithfully structure what is shown in the lesson image, strictly write all prose in the requested target language, and keep all programming code blocks and syntax keywords cleanly formatted in exact code syntax.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: {type: Type.STRING, description: 'Clear main lesson title'},
                subjectTag: {
                  type: Type.STRING,
                  description: 'Short subject/topic tag like HTML, CSS, JavaScript, Java, SQL, Algorithms',
                },
                dateLabel: {
                  type: Type.STRING,
                  description: 'Detected date on board/notes or current lesson revision label',
                },
                overview: {
                  type: Type.STRING,
                  description: 'Concise 1-2 sentence overview of the lesson',
                },
                sections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      number: {type: Type.STRING, description: 'Section number like 01, 02, 03'},
                      heading: {type: Type.STRING, description: 'Section title'},
                      summary: {type: Type.STRING, description: 'Short explanation of this section'},
                      points: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            text: {type: Type.STRING, description: 'Scannable bullet explanation'},
                            highlight: {
                              type: Type.STRING,
                              description: 'Optional key term or syntax keyword to highlight',
                            },
                          },
                          required: ['text'],
                        },
                      },
                      codeBlock: {
                        type: Type.OBJECT,
                        properties: {
                          language: {type: Type.STRING, description: 'html, css, js, java, sql, python, or code'},
                          caption: {type: Type.STRING, description: 'Optional short label for this snippet'},
                          code: {type: Type.STRING, description: 'Cleanly indented source code'},
                        },
                        required: ['language', 'code'],
                      },
                      callout: {
                        type: Type.OBJECT,
                        properties: {
                          label: {type: Type.STRING, description: 'Short label such as Note / ملاحظة مهمة'},
                          text: {type: Type.STRING, description: 'Key rule, tip, or exam warning'},
                        },
                        required: ['label', 'text'],
                      },
                      diagramFlow: {
                        type: Type.OBJECT,
                        properties: {
                          title: {type: Type.STRING, description: 'Optional process or hierarchy flow title'},
                          steps: {
                            type: Type.ARRAY,
                            items: {type: Type.STRING},
                          },
                        },
                        required: ['title', 'steps'],
                      },
                    },
                    required: ['number', 'heading', 'points'],
                  },
                },
                keyTakeaways: {
                  type: Type.ARRAY,
                  items: {type: Type.STRING},
                  description: '2-5 crisp revision takeaways',
                },
              },
              required: ['title', 'subjectTag', 'overview', 'sections', 'keyTakeaways'],
            },
          },
        });

        let rawText = (response.text || '').trim();
        if (!rawText) {
          const finishReason = response.candidates?.[0]?.finishReason;
          console.error('[scan-lesson error] 422 UNREADABLE: empty response.text from Gemini', {
            finishReason,
          });
          res.status(422).json({
            code: 'UNREADABLE',
            error: finishReason
              ? `Gemini returned an empty response (finishReason: ${finishReason}).`
              : 'Gemini returned an empty response for this image.',
          });
          return;
        }

        // Strip optional ```json ... ``` markdown fences if present
        rawText = rawText
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        let parsed: {
          title?: string;
          subjectTag?: string;
          dateLabel?: string;
          overview?: string;
          sections?: Array<{
            number?: string;
            heading?: string;
            summary?: string;
            points?: Array<{text?: string; highlight?: string}>;
            codeBlock?: {language?: string; caption?: string; code?: string};
            callout?: {label?: string; text?: string};
            diagramFlow?: {title?: string; steps?: string[]};
          }>;
          keyTakeaways?: string[];
        };

        try {
          parsed = JSON.parse(rawText);
        } catch (parseErr) {
          const firstBrace = rawText.indexOf('{');
          const lastBrace = rawText.lastIndexOf('}');
          if (firstBrace !== -1 && lastBrace > firstBrace) {
            try {
              parsed = JSON.parse(rawText.slice(firstBrace, lastBrace + 1));
            } catch {
              console.error('[scan-lesson error] 422 UNREADABLE: malformed JSON from Gemini', {
                parseErr,
                preview: rawText.slice(0, 300),
              });
              res.status(422).json({
                code: 'UNREADABLE',
                error: 'Gemini returned malformed JSON that could not be parsed.',
              });
              return;
            }
          } else {
            console.error('[scan-lesson error] 422 UNREADABLE: non-JSON text from Gemini', {
              parseErr,
              preview: rawText.slice(0, 300),
            });
            res.status(422).json({
              code: 'UNREADABLE',
              error: 'Gemini returned a non-JSON response.',
            });
            return;
          }
        }

        const todayLabel = new Date().toLocaleDateString(
          outputLanguage === 'ar' ? 'ar-DZ' : outputLanguage === 'fr' ? 'fr-FR' : 'en-US',
        );

        const normalizedNote = {
          id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          title: String(parsed.title || 'Lesson Notes').trim(),
          subjectTag: String(parsed.subjectTag || 'TS Webo').trim(),
          dateLabel: String(parsed.dateLabel || todayLabel).trim(),
          overview: String(parsed.overview || '').trim(),
          language: outputLanguage,
          sections: Array.isArray(parsed.sections)
            ? parsed.sections.map((sec, idx) => ({
                number: String(sec.number || String(idx + 1).padStart(2, '0')).trim(),
                heading: String(sec.heading || `Section ${idx + 1}`).trim(),
                summary: sec.summary ? String(sec.summary).trim() : undefined,
                points: Array.isArray(sec.points)
                  ? sec.points
                      .filter((p) => p && typeof p.text === 'string' && p.text.trim())
                      .map((p) => ({
                        text: String(p.text).trim(),
                        highlight: p.highlight ? String(p.highlight).trim() : undefined,
                      }))
                  : [],
                codeBlock:
                  sec.codeBlock && sec.codeBlock.code
                    ? {
                        language: String(sec.codeBlock.language || 'code').trim(),
                        caption: sec.codeBlock.caption ? String(sec.codeBlock.caption).trim() : undefined,
                        code: String(sec.codeBlock.code),
                      }
                    : undefined,
                callout:
                  sec.callout && sec.callout.text
                    ? {
                        label: String(sec.callout.label || 'Note').trim(),
                        text: String(sec.callout.text).trim(),
                      }
                    : undefined,
                diagramFlow:
                  sec.diagramFlow && Array.isArray(sec.diagramFlow.steps) && sec.diagramFlow.steps.length > 0
                    ? {
                        title: String(sec.diagramFlow.title || '').trim(),
                        steps: sec.diagramFlow.steps.map((s) => String(s).trim()).filter(Boolean),
                      }
                    : undefined,
              }))
            : [],
          keyTakeaways: Array.isArray(parsed.keyTakeaways)
            ? parsed.keyTakeaways.map((k) => String(k).trim()).filter(Boolean)
            : [],
          createdAt: new Date().toISOString(),
        };

        res.json({note: normalizedNote});
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : typeof err === 'string'
              ? err
              : 'Failed to analyze lesson image.';
        const upper = msg.toUpperCase();
        const statusNum =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as {status?: unknown}).status)
            : 0;

        console.error('[scan-lesson error] Gemini request failed:', {
          statusNum,
          message: msg,
          err,
        });

        if (
          statusNum === 401 ||
          statusNum === 403 ||
          upper.includes('API_KEY_INVALID') ||
          upper.includes('API KEY NOT VALID') ||
          upper.includes('PERMISSION_DENIED') ||
          upper.includes('UNAUTHENTICATED')
        ) {
          res.status(401).json({code: 'INVALID_KEY', error: msg});
          return;
        }

        if (
          statusNum === 404 ||
          upper.includes('NOT_FOUND') ||
          (upper.includes('MODEL') && upper.includes('NOT FOUND'))
        ) {
          res.status(404).json({code: 'MODEL_NOT_FOUND', error: msg});
          return;
        }

        if (
          statusNum === 429 ||
          upper.includes('RESOURCE_EXHAUSTED') ||
          upper.includes('QUOTA') ||
          upper.includes('RATE_LIMIT')
        ) {
          res.status(429).json({code: 'QUOTA_EXCEEDED', error: msg});
          return;
        }

        if (
          statusNum === 400 ||
          upper.includes('INVALID_ARGUMENT') ||
          upper.includes('UNABLE TO PROCESS INPUT IMAGE') ||
          upper.includes('UNSUPPORTED MIME')
        ) {
          res.status(400).json({code: 'INVALID_IMAGE', error: msg});
          return;
        }

        if (
          upper.includes('FETCH FAILED') ||
          upper.includes('ENOTFOUND') ||
          upper.includes('ECONNREFUSED') ||
          upper.includes('ETIMEDOUT') ||
          upper.includes('NETWORK')
        ) {
          res.status(502).json({code: 'NETWORK_ERROR', error: msg});
          return;
        }

        res.status(500).json({code: 'SERVER_ERROR', error: msg});
      }
    },
  );

  // Instant 5-Question Lesson Quiz Generator (Gemini 4 Hydrogen)
  app.post('/api/extensions/generate-quiz', async (req: Request, res: Response) => {
    try {
      const auth = await getAuthedUserFromReq(req);
      if (!auth) {
        res.status(401).json({
          code: 'UNAUTHORIZED',
          error: 'Unauthorized: missing or expired session token.',
        });
        return;
      }

      const geminiApiKey = (
        process.env.GEMINI_API_KEY ||
        process.env.VITE_GEMINI_API_KEY ||
        ''
      ).trim();

      if (!geminiApiKey || geminiApiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          code: 'MISSING_KEY',
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const lessonTitle =
        typeof req.body?.lessonTitle === 'string' ? req.body.lessonTitle.trim().slice(0, 140) : '';
      if (!lessonTitle) {
        res.status(400).json({
          code: 'INVALID_INPUT',
          error: 'Lesson title is required.',
        });
        return;
      }

      const lessonDescription =
        typeof req.body?.lessonDescription === 'string'
          ? req.body.lessonDescription.trim().slice(0, 500)
          : '';
      const reqLang = req.body?.language;
      const outputLanguage: 'ar' | 'en' | 'fr' =
        reqLang === 'en' || reqLang === 'fr' ? reqLang : 'ar';

      const rawSeen: unknown[] = Array.isArray(req.body?.seenQuestions)
        ? req.body.seenQuestions
        : [];
      const seenQuestions: string[] = rawSeen
        .filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item: string) => item.trim().slice(0, 220))
        .slice(-35);

      const batchSeed =
        typeof req.body?.batchIndex === 'number' && Number.isFinite(req.body.batchIndex)
          ? Math.max(1, Math.floor(req.body.batchIndex))
          : Math.floor(Math.random() * 1000) + 1;

      const langRule =
        outputLanguage === 'ar'
          ? 'Write 100% of every question, option (A, B, C), focusTag, and explanation in crisp, natural Modern Standard Arabic. Keep code tokens/syntax identifiers in clean English code formatting.'
          : outputLanguage === 'fr'
            ? 'Write 100% of every question, option (A, B, C), focusTag, and explanation in crisp, natural French. Keep code tokens/syntax identifiers intact.'
            : 'Write 100% of every question, option (A, B, C), focusTag, and explanation in clear, natural English.';

      const avoidBlock =
        seenQuestions.length > 0
          ? `\nCRITICAL ANTI-REPEAT RULE: Do NOT repeat, paraphrase, or overlap with any of these previously asked questions:\n${seenQuestions.map((q: string, idx: number) => `${idx + 1}. ${q}`).join('\n')}`
          : '';

      const contextBlock = lessonDescription
        ? `\nLesson context summary: ${lessonDescription}`
        : '';

      const ai = new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate exactly 5 fresh, distinct, non-repeating multiple-choice questions (with options A, B, and C only) for the lesson titled: "${lessonTitle}".${contextBlock}
Generation batch number: ${batchSeed}.
Ensure the 5 questions cover different angles of the lesson: (1) core concept, (2) practical code/syntax usage, (3) edge cases, (4) common student pitfalls/debugging, and (5) real-world best practices.
Vary which letter (A, B, or C) holds the correct answer evenly across the 5 questions.
Each explanation must be 1–2 crisp sentences explaining why the correct choice is right.
${langRule}${avoidBlock}`,
        config: {
          systemInstruction:
            'You are a Computer Science & Web Development professor creating concise, high-signal 5-question multiple-choice quizzes with exactly 3 options (A, B, C) per question.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: {type: Type.STRING},
                    optionA: {type: Type.STRING},
                    optionB: {type: Type.STRING},
                    optionC: {type: Type.STRING},
                    correctOption: {
                      type: Type.STRING,
                      description: 'Must be exactly A, B, or C',
                    },
                    explanation: {type: Type.STRING},
                    focusTag: {type: Type.STRING},
                  },
                  required: [
                    'question',
                    'optionA',
                    'optionB',
                    'optionC',
                    'correctOption',
                    'explanation',
                    'focusTag',
                  ],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      let rawText = (response.text ?? '').trim();
      rawText = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      if (!rawText) {
        res.status(422).json({code: 'EMPTY_RESPONSE', error: 'Empty quiz response from Gemini.'});
        return;
      }

      const parsed = JSON.parse(rawText) as {
        questions?: Array<{
          question?: string;
          optionA?: string;
          optionB?: string;
          optionC?: string;
          correctOption?: string;
          explanation?: string;
          focusTag?: string;
        }>;
      };

      const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
      const normalized = rawList
        .filter(
          (q) =>
            q &&
            typeof q.question === 'string' &&
            q.question.trim() &&
            typeof q.optionA === 'string' &&
            typeof q.optionB === 'string' &&
            typeof q.optionC === 'string',
        )
        .slice(0, 5)
        .map((q, idx) => {
          const rawCorrect = String(q.correctOption || 'A')
            .trim()
            .toUpperCase();
          const correctOption: 'A' | 'B' | 'C' =
            rawCorrect === 'B' ? 'B' : rawCorrect === 'C' ? 'C' : 'A';
          return {
            id: `gq_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
            question: String(q.question).trim(),
            options: {
              A: String(q.optionA).trim(),
              B: String(q.optionB).trim(),
              C: String(q.optionC).trim(),
            },
            correctOption,
            explanation: String(q.explanation || '').trim(),
            focusTag: String(q.focusTag || '').trim(),
          };
        });

      if (normalized.length < 5) {
        res.status(422).json({
          code: 'INCOMPLETE_QUIZ',
          error: 'Quiz generator returned fewer than 5 valid questions.',
        });
        return;
      }

      res.json({questions: normalized, source: 'gemini'});
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message ? err.message : 'Failed to generate lesson quiz.';
      console.error('[generate-quiz error]', msg);
      res.status(500).json({code: 'QUIZ_SERVER_ERROR', error: msg});
    }
  });

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    // Express mounts Vite middleware without attaching an HTTP upgrade server,
    // so keep HMR/WebSocket disabled in middleware mode to avoid failed client WS connections.
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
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
