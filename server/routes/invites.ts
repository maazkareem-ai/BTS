import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, beeOnlyMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { getSupabaseAdmin, isSupabaseBackendConfigured, hashToken } from '../supabase.js';

export function createAdminRouter() {
  const router = Router();
  router.use(authMiddleware);
  router.use(beeOnlyMiddleware);

  // List all invitations
  router.get('/invites', (_req: AuthenticatedRequest, res: Response) => {
    const invites = db.getInvitations();
    res.json({ invites });
  });

  // Generate new invitation for Honey
  router.post('/invites/generate', async (req: AuthenticatedRequest, res: Response) => {
    const hours = parseInt(req.body.expiresInHours) || 168; // default 7 days
    const { invite, rawToken } = db.createInvitation(hours);

    // If Supabase is configured, record in Supabase invitations table too
    if (isSupabaseBackendConfigured()) {
      try {
        const supabase = getSupabaseAdmin();
        if (supabase) {
          await supabase.from('invitations').insert({
            token_hash: hashToken(rawToken),
            expires_at: invite.expiresAt,
          });
        }
      } catch (e) {
        console.warn('Supabase invite sync warning:', e);
      }
    }

    res.status(201).json({
      invite,
      token: rawToken,
      inviteUrl: `/invite?token=${rawToken}`,
    });
  });

  // Revoke an invitation
  router.post('/invites/:id/revoke', async (req: AuthenticatedRequest, res: Response) => {
    const inviteId = req.params.id;
    const success = db.revokeInvitation(inviteId);

    if (isSupabaseBackendConfigured()) {
      try {
        const supabase = getSupabaseAdmin();
        if (supabase) {
          await supabase.from('invitations').update({ revoked_at: new Date().toISOString() }).eq('id', inviteId);
        }
      } catch (e) {
        console.warn('Supabase invite revocation sync warning:', e);
      }
    }

    if (!success) {
      res.status(404).json({ error: 'Invitation not found' });
      return;
    }

    res.json({ success: true });
  });

  // List active sessions
  router.get('/sessions', (_req: AuthenticatedRequest, res: Response) => {
    const sessions = db.getActiveSessions();
    res.json({ sessions });
  });

  // Revoke a session
  router.post('/sessions/:id/revoke', (req: AuthenticatedRequest, res: Response) => {
    const sessionId = req.params.id;
    const success = db.revokeSession(sessionId);

    if (!success) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    res.json({ success: true });
  });

  // Revoke all Honey sessions
  router.post('/sessions/revoke-honey', (_req: AuthenticatedRequest, res: Response) => {
    const count = db.revokeAllHoneySessions();
    res.json({ success: true, count });
  });

  // Get and update application settings
  router.get('/settings', (_req: AuthenticatedRequest, res: Response) => {
    res.json({ settings: db.getSettings() });
  });

  router.patch('/settings', (req: AuthenticatedRequest, res: Response) => {
    const updated = db.updateSettings(req.body);
    res.json({ success: true, settings: updated });
  });

  return router;
}
