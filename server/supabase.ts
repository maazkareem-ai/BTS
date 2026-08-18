import { createClient, SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

let supabaseAdminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('your-project')) {
    return null;
  }
  if (!supabaseAdminClient) {
    supabaseAdminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return supabaseAdminClient;
}

export function isSupabaseBackendConfigured(): boolean {
  return getSupabaseAdmin() !== null;
}

// Compute SHA-256 hash of token
export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

// Helper: Setup Bee via Supabase Auth
export async function supabaseSetupBee(password: string, email: string = 'bee@honeyandbee.local') {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Supabase is not configured');

  // Check if Bee exists
  const { data: usersData } = await supabase.auth.admin.listUsers();
  const usersList: any[] = usersData?.users || [];
  const existingBee = usersList.find((u) => u.user_metadata?.role === 'bee' || u.email === email);

  let userId: string;
  if (existingBee) {
    userId = existingBee.id;
    await supabase.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
      user_metadata: { role: 'bee' },
    });
  } else {
    const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: 'bee' },
    });
    if (createErr || !newUser.user) {
      throw new Error(createErr?.message || 'Failed to create Bee user');
    }
    userId = newUser.user.id;
  }

  // Ensure Bee Profile
  await supabase.from('profiles').upsert({
    id: userId,
    role: 'bee',
    display_name: 'Bee 🐝',
    avatar: 'bee',
    custom_status: 'Always buzzing for you',
    bio: 'The owner & keeper of our little hive.',
    last_seen_at: new Date().toISOString(),
  });

  // Ensure Conversation
  const { data: convs } = await supabase.from('conversations').select('id').limit(1);
  let conversationId: string;
  if (!convs || convs.length === 0) {
    const { data: newConv } = await supabase.from('conversations').insert({}).select('id').single();
    conversationId = newConv!.id;
  } else {
    conversationId = convs[0].id;
  }

  await supabase.from('conversation_participants').upsert({
    conversation_id: conversationId,
    user_id: userId,
  });

  return { userId, email };
}

// Helper: Validate Invitation Token
export async function supabaseValidateInvite(rawToken: string) {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Supabase is not configured');

  const tokenHash = hashToken(rawToken);
  const { data: invite, error } = await supabase
    .from('invitations')
    .select('*')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !invite) {
    return { valid: false, error: 'Invitation not found or invalid.' };
  }
  if (invite.revoked_at) {
    return { valid: false, error: 'This invitation was revoked by Bee.' };
  }
  if (invite.used_at) {
    return { valid: false, error: 'This invitation has already been claimed.' };
  }
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return { valid: false, error: 'This invitation has expired.' };
  }

  return {
    valid: true,
    expiresAt: invite.expires_at,
    createdBy: invite.created_by,
  };
}

// Helper: Claim Invitation for Honey
export async function supabaseClaimInvite(rawToken: string, displayName: string = 'Honey 🍯', avatar: string = 'honey') {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error('Supabase is not configured');

  const tokenHash = hashToken(rawToken);
  const { data: invite, error } = await supabase
    .from('invitations')
    .select('*')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !invite || invite.revoked_at || invite.used_at || new Date(invite.expires_at).getTime() < Date.now()) {
    throw new Error('Invalid or expired invitation.');
  }

  const HONEY_EMAIL = 'honey@internal.honeybee.local';
  const internalPassword = crypto.randomBytes(32).toString('hex');

  const { data: usersData } = await supabase.auth.admin.listUsers();
  const honeyUsersList: any[] = usersData?.users || [];
  const existingHoney = honeyUsersList.find((u) => u.email === HONEY_EMAIL);

  let userId: string;
  if (existingHoney) {
    userId = existingHoney.id;
    await supabase.auth.admin.updateUserById(userId, {
      password: internalPassword,
      email_confirm: true,
      user_metadata: { role: 'honey' },
    });
  } else {
    const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
      email: HONEY_EMAIL,
      password: internalPassword,
      email_confirm: true,
      user_metadata: { role: 'honey' },
    });
    if (createErr || !newUser.user) {
      throw new Error(createErr?.message || 'Failed to create Honey user');
    }
    userId = newUser.user.id;
  }

  // Profile
  await supabase.from('profiles').upsert({
    id: userId,
    role: 'honey',
    display_name: displayName,
    avatar: avatar,
    custom_status: 'Sweetest part of my day',
    bio: 'My one and only sweetness.',
    last_seen_at: new Date().toISOString(),
  });

  // Conversation participant
  const { data: convs } = await supabase.from('conversations').select('id').limit(1);
  if (convs && convs.length > 0) {
    await supabase.from('conversation_participants').upsert({
      conversation_id: convs[0].id,
      user_id: userId,
    });
  }

  // Mark invitation used
  await supabase.from('invitations').update({ used_at: new Date().toISOString() }).eq('id', invite.id);

  return {
    userId,
    email: HONEY_EMAIL,
    role: 'honey',
    displayName,
    avatar,
  };
}
