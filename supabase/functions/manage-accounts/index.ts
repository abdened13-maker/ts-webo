import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.49.8';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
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

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function canManageSection(allowedSections: unknown, targetSection: string): boolean {
  const list = Array.isArray(allowedSections)
    ? allowedSections.filter((s): s is string => typeof s === 'string')
    : ['*'];
  if (list.includes('*')) return true;
  if (!targetSection) return false;
  return list.includes(targetSection);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {headers: corsHeaders});
  }

  if (req.method !== 'POST') {
    return jsonResponse({error: 'Method not allowed'}, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(
        {error: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY secret is not configured in Edge Function.'},
        503,
      );
    }

    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return jsonResponse({error: 'Missing Bearer authorization token'}, 401);
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return jsonResponse({error: 'Empty authorization token'}, 401);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const {data: authData, error: authErr} = await admin.auth.getUser(token);
    if (authErr || !authData.user) {
      return jsonResponse({error: 'Invalid or expired session token'}, 401);
    }

    const {data: callerProfile, error: callerErr} = await admin
      .from('profiles')
      .select('id, role, is_active, allowed_sections')
      .eq('id', authData.user.id)
      .single();

    if (callerErr || !callerProfile || callerProfile.role !== 'teacher' || !callerProfile.is_active) {
      return jsonResponse({error: 'Teacher permissions required'}, 403);
    }

    const body = await req.json();
    const action = typeof body?.action === 'string' ? body.action : 'create';
    const callerSections: unknown = callerProfile.allowed_sections ?? ['*'];
    const isFullScopeTeacher = Array.isArray(callerSections) && callerSections.includes('*');

    if (action === 'create') {
      const requestedRole = typeof body?.role === 'string' ? body.role.trim().toLowerCase() : 'student';
      if (requestedRole === 'admin') {
        return jsonResponse({error: 'Assigning admin role is strictly prohibited.'}, 403);
      }
      const role = requestedRole === 'teacher' ? 'teacher' : 'student';

      if (role === 'teacher' && !isFullScopeTeacher) {
        return jsonResponse(
          {error: 'Only full-scope teachers can create another teacher account.'},
          403,
        );
      }

      const username = normalizeUsername(body?.username);
      const displayName = sanitizeText(body?.displayName, 80);
      const password = typeof body?.password === 'string' ? body.password : '';
      const section = sanitizeText(body?.section, 64);

      if (!username || username.length < 3 || username.length > 32) {
        return jsonResponse(
          {error: 'Username must be 3-32 characters (letters, numbers, ., _, -).'},
          400,
        );
      }
      if (!displayName) {
        return jsonResponse({error: 'Full name is required.'}, 400);
      }
      if (password.length < 6 || password.length > 128) {
        return jsonResponse({error: 'Password must be at least 6 characters.'}, 400);
      }
      if (role === 'student' && !section) {
        return jsonResponse({error: 'Class section is required for student accounts.'}, 400);
      }
      if (role === 'student' && !canManageSection(callerSections, section)) {
        return jsonResponse(
          {error: `You are not authorized to add students in section "${section}".`},
          403,
        );
      }

      const {data: existingUser} = await admin
        .from('profiles')
        .select('id')
        .eq('username', username)
        .maybeSingle();

      if (existingUser) {
        return jsonResponse({error: `Username "${username}" is already taken.`}, 409);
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
        return jsonResponse(
          {error: createErr?.message || 'Unable to create Supabase Auth user.'},
          400,
        );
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
        // Compensating rollback: remove newly created auth.users record if profile insertion failed
        await admin.auth.admin.deleteUser(created.user.id);
        return jsonResponse(
          {
            error: `Profile creation failed (${profileErr?.message || 'unknown error'}). Auth account was rolled back cleanly.`,
          },
          400,
        );
      }

      return jsonResponse({user: profile}, 201);
    }

    if (action === 'reset-password') {
      const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
      const password = typeof body?.password === 'string' ? body.password : '';
      if (!userId || password.length < 6 || password.length > 128) {
        return jsonResponse({error: 'Valid userId and password (min 6 chars) are required.'}, 400);
      }

      const {data: targetProfile} = await admin
        .from('profiles')
        .select('id, role, section')
        .eq('id', userId)
        .single();

      if (!targetProfile) {
        return jsonResponse({error: 'Target user not found.'}, 404);
      }
      if (
        targetProfile.id !== callerProfile.id &&
        (targetProfile.role === 'teacher' ? !isFullScopeTeacher : !canManageSection(callerSections, targetProfile.section))
      ) {
        return jsonResponse({error: 'You are not authorized to manage this student section.'}, 403);
      }

      const {error} = await admin.auth.admin.updateUserById(userId, {password});
      if (error) {
        return jsonResponse({error: error.message}, 400);
      }
      return jsonResponse({ok: true});
    }

    if (action === 'set-status') {
      const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
      const isActive = Boolean(body?.isActive);
      if (!userId) {
        return jsonResponse({error: 'Missing userId'}, 400);
      }
      if (userId === callerProfile.id && !isActive) {
        return jsonResponse({error: 'You cannot disable your own active teacher account.'}, 400);
      }

      const {data: targetProfile} = await admin
        .from('profiles')
        .select('id, role, section')
        .eq('id', userId)
        .single();

      if (!targetProfile) {
        return jsonResponse({error: 'Target user not found.'}, 404);
      }
      if (targetProfile.role === 'teacher' && !isFullScopeTeacher) {
        return jsonResponse({error: 'You cannot modify another teacher account.'}, 403);
      }
      if (targetProfile.role === 'student' && !canManageSection(callerSections, targetProfile.section)) {
        return jsonResponse({error: 'You are not authorized to manage this student section.'}, 403);
      }

      const {error: authErr} = await admin.auth.admin.updateUserById(userId, {
        ban_duration: isActive ? 'none' : '876000h',
      });
      if (authErr) {
        return jsonResponse({error: authErr.message}, 400);
      }

      const {data: updated, error: profErr} = await admin
        .from('profiles')
        .update({is_active: isActive})
        .eq('id', userId)
        .select('*')
        .single();

      if (profErr) {
        return jsonResponse({error: profErr.message}, 400);
      }
      return jsonResponse({user: updated});
    }

    if (action === 'delete') {
      const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
      if (!userId) {
        return jsonResponse({error: 'Missing userId'}, 400);
      }
      if (userId === callerProfile.id) {
        return jsonResponse({error: 'You cannot delete your own account.'}, 400);
      }

      const {data: targetProfile} = await admin
        .from('profiles')
        .select('id, role, section')
        .eq('id', userId)
        .single();

      if (!targetProfile) {
        return jsonResponse({error: 'Target user not found.'}, 404);
      }
      if (targetProfile.role === 'teacher' && !isFullScopeTeacher) {
        return jsonResponse({error: 'Only full-scope teachers can delete another teacher account.'}, 403);
      }
      if (targetProfile.role === 'student' && !canManageSection(callerSections, targetProfile.section)) {
        return jsonResponse({error: 'You are not authorized to delete students outside your sections.'}, 403);
      }

      const {error} = await admin.auth.admin.deleteUser(userId);
      if (error) {
        return jsonResponse({error: error.message}, 400);
      }
      return jsonResponse({ok: true});
    }

    return jsonResponse({error: 'Unknown action'}, 400);
  } catch (err) {
    console.error('manage-accounts Edge Function error:', err);
    return jsonResponse(
      {error: err instanceof Error ? err.message : 'Internal Edge Function error'},
      500,
    );
  }
});
