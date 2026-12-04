import 'dotenv/config';
import express, {type Request, type Response, type NextFunction} from 'express';
import path from 'path';
import fs from 'fs';
import {createClient, type SupabaseClient} from '@supabase/supabase-js';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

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
    });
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
