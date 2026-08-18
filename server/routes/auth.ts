import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { 
  isSupabaseBackendConfigured, 
  supabaseSetupBee, 
  supabaseValidateInvite, 
  supabaseClaimInvite 
} from '../supabase.js';

export function createAuthRouter() {
  const router = Router();

  // Public status check
  router.get('/status', (_req, res) => {
    res.json({
      initialized: db.isInitialized(),
      appName: 'Honey & Bee',
      supabaseConnected: isSupabaseBackendConfigured(),
    });
  });

  // Initial setup for Bee (Owner)
  router.post('/setup', async (req, res) => {
    if (db.isInitialized()) {
      res.status(400).json({ error: 'Application is already initialized.' });
      return;
    }

    const { email, password } = req.body;
    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    // If Supabase is configured, initialize Bee in Supabase Auth as well
    if (isSupabaseBackendConfigured()) {
      try {
        await supabaseSetupBee(password, email || 'bee@honeyandbee.local');
      } catch (err) {
        console.warn('Supabase setup warning (falling back to database):', err);
      }
    }

    const result = db.initializeBee(email || 'bee@honeyandbee.local', password);
    res.json({
      success: true,
      token: result.sessionToken,
      user: result.user,
    });
  });

  // Login for Bee
  router.post('/login', (req, res) => {
    const { password } = req.body;
    if (!password) {
      res.status(400).json({ error: 'Password is required' });
      return;
    }

    const result = db.verifyBeeLogin(password);
    if (!result.success || !result.sessionToken || !result.user) {
      res.status(401).json({ error: result.error || 'Authentication failed' });
      return;
    }

    res.json({
      success: true,
      token: result.sessionToken,
      user: result.user,
    });
  });

  // Validate Honey invitation token (public)
  router.get('/invite/validate', async (req, res) => {
    const token = req.query.token as string;
    if (!token) {
      res.status(400).json({ valid: false, error: 'Invitation token is required' });
      return;
    }

    // Try Supabase validation if active
    if (isSupabaseBackendConfigured()) {
      try {
        const supRes = await supabaseValidateInvite(token);
        if (supRes.valid) {
          res.json({
            valid: true,
            expiresAt: supRes.expiresAt,
            createdBy: 'Bee 🐝',
          });
          return;
        }
      } catch (e) {
        console.warn('Supabase invite validation fallback:', e);
      }
    }

    const result = db.validateInvitation(token);
    if (!result.valid) {
      res.status(400).json({ valid: false, error: result.error });
      return;
    }

    res.json({
      valid: true,
      expiresAt: result.invite?.expiresAt,
      createdBy: 'Bee 🐝',
    });
  });

  // Claim Honey invitation (no email or phone required)
  router.post('/invite/claim', async (req, res) => {
    const { token, displayName, avatar } = req.body;
    if (!token) {
      res.status(400).json({ error: 'Invitation token is required' });
      return;
    }

    // If Supabase is active, claim in Supabase
    if (isSupabaseBackendConfigured()) {
      try {
        await supabaseClaimInvite(token, displayName, avatar);
      } catch (e) {
        console.warn('Supabase claim invite fallback:', e);
      }
    }

    const result = db.claimInvitation(token, displayName, avatar);
    if (!result.success || !result.sessionToken || !result.user) {
      res.status(400).json({ error: result.error || 'Failed to claim invitation' });
      return;
    }

    res.json({
      success: true,
      token: result.sessionToken,
      user: result.user,
    });
  });

  // Get current user, partner & settings (authenticated)
  router.get('/me', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const partnerId = user.id === 'bee' ? 'honey' : 'bee';
    const partner = db.getUser(partnerId);
    const settings = db.getSettings();

    res.json({
      user,
      partner,
      settings,
    });
  });

  // Update profile
  router.patch('/profile', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    const { displayName, avatar, bio, customStatus } = req.body;
    const updated = db.updateUserProfile(req.userId!, {
      displayName: typeof displayName === 'string' ? displayName.trim() : undefined,
      avatar: typeof avatar === 'string' ? avatar : undefined,
      bio: typeof bio === 'string' ? bio.trim() : undefined,
      customStatus: typeof customStatus === 'string' ? customStatus.trim() : undefined,
    });

    res.json({ success: true, user: updated });
  });

  // Logout
  router.post('/logout', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    if (req.session) {
      db.revokeSession(req.session.id);
    }
    res.json({ success: true });
  });

  return router;
}
