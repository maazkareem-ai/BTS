import { Router, Response } from 'express';
import { db, MessageType, UserId, MediaMeta } from '../db.js';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { WebSocketBroadcaster } from '../ws.js';
import { getSupabaseAdmin, isSupabaseBackendConfigured } from '../supabase.js';

export function createMessagesRouter(broadcaster: WebSocketBroadcaster) {
  const router = Router();
  router.use(authMiddleware);

  // Get messages with pagination & optional search query
  router.get('/', (req: AuthenticatedRequest, res: Response) => {
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const before = req.query.before as string | undefined;
    const search = req.query.search as string | undefined;
    const currentUserId = req.userId!;

    let messages = db.getMessages(500, before);

    // Filter out messages deleted for current user
    messages = messages.filter(m => !m.deletedForUsers || !m.deletedForUsers.includes(currentUserId));

    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      messages = messages.filter(m => 
        !m.isDeleted && (
          m.content.toLowerCase().includes(q) ||
          m.media?.filename.toLowerCase().includes(q)
        )
      );
    }

    // Slice to requested limit
    const paged = messages.slice(-limit);
    res.json({
      messages: paged,
      hasMore: messages.length > paged.length,
    });
  });

  // Post a new message (text, gif, sticker, or with uploaded media)
  router.post('/', async (req: AuthenticatedRequest, res: Response) => {
    const { type, content, media, replyToId } = req.body;
    const senderId = req.userId!;
    const msgType: MessageType = type || 'text';

    if (msgType === 'text' && (!content || !content.trim())) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }

    let replyPreview = undefined;
    if (replyToId) {
      const original = db.getMessageById(replyToId);
      if (original) {
        replyPreview = {
          senderId: original.senderId,
          type: original.type,
          content: original.isDeleted ? 'This message was deleted' : (original.content || `[${original.type}]`),
        };
      }
    }

    const newMessage = db.createMessage({
      conversationId: 'honey-and-bee-private',
      senderId,
      type: msgType,
      content: content ? content.trim() : '',
      media: media as MediaMeta | undefined,
      replyToId: replyToId || undefined,
      replyPreview,
    });

    // If Supabase is configured, persist to Supabase messages table too
    if (isSupabaseBackendConfigured()) {
      try {
        const supabase = getSupabaseAdmin();
        if (supabase) {
          await supabase.from('messages').insert({
            content: newMessage.content,
            message_type: newMessage.type,
            sender_id: req.user?.id === 'bee' || req.user?.id === 'honey' ? undefined : req.user?.id,
            is_pinned: false,
          });
        }
      } catch (err) {
        console.warn('Supabase message persist warning:', err);
      }
    }

    // Broadcast to both users
    broadcaster.broadcastToAll('message:new', { message: newMessage });

    res.status(201).json({ message: newMessage });
  });

  // Edit message
  router.patch('/:id', async (req: AuthenticatedRequest, res: Response) => {
    const messageId = req.params.id;
    const { content } = req.body;

    if (!content || !content.trim()) {
      res.status(400).json({ error: 'Content is required for editing' });
      return;
    }

    const updated = db.updateMessage(messageId, req.userId!, content.trim());
    if (!updated) {
      res.status(403).json({ error: 'Cannot edit this message' });
      return;
    }

    if (isSupabaseBackendConfigured()) {
      try {
        const supabase = getSupabaseAdmin();
        if (supabase) {
          await supabase.from('messages').update({
            content: updated.content,
            is_edited: true,
            edited_at: new Date().toISOString(),
          }).eq('id', messageId);
        }
      } catch (err) {
        console.warn('Supabase edit persist warning:', err);
      }
    }

    broadcaster.broadcastToAll('message:updated', { message: updated });
    res.json({ message: updated });
  });

  // Delete message
  router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
    const messageId = req.params.id;
    const deleteForEveryone = req.query.forEveryone === 'true';

    const updated = db.deleteMessage(messageId, req.userId!, deleteForEveryone);
    if (!updated) {
      res.status(403).json({ error: 'Cannot delete this message' });
      return;
    }

    if (isSupabaseBackendConfigured()) {
      try {
        const supabase = getSupabaseAdmin();
        if (supabase) {
          if (deleteForEveryone) {
            await supabase.from('messages').update({
              is_deleted: true,
              deleted_for_everyone: true,
              content: 'This message was deleted',
            }).eq('id', messageId);
          }
        }
      } catch (err) {
        console.warn('Supabase delete persist warning:', err);
      }
    }

    broadcaster.broadcastToAll('message:updated', { message: updated });
    res.json({ message: updated });
  });

  // Toggle reaction
  router.post('/:id/react', async (req: AuthenticatedRequest, res: Response) => {
    const messageId = req.params.id;
    const { emoji } = req.body;

    if (!emoji) {
      res.status(400).json({ error: 'Emoji is required' });
      return;
    }

    const updated = db.toggleReaction(messageId, req.userId!, emoji);
    if (!updated) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }

    broadcaster.broadcastToAll('message:updated', { message: updated });
    res.json({ message: updated });
  });

  // Toggle pin
  router.post('/:id/pin', async (req: AuthenticatedRequest, res: Response) => {
    const messageId = req.params.id;
    const updated = db.togglePin(messageId, req.userId!);
    if (!updated) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }

    broadcaster.broadcastToAll('message:updated', { message: updated });
    res.json({ message: updated });
  });

  // Toggle favorite
  router.post('/:id/favorite', async (req: AuthenticatedRequest, res: Response) => {
    const messageId = req.params.id;
    const updated = db.toggleFavorite(messageId, req.userId!);
    if (!updated) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }

    broadcaster.broadcastToAll('message:updated', { message: updated });
    res.json({ message: updated });
  });

  // Mark messages read
  router.post('/read', (req: AuthenticatedRequest, res: Response) => {
    const { messageIds } = req.body;
    if (!Array.isArray(messageIds) || messageIds.length === 0) {
      res.json({ updated: [] });
      return;
    }

    const updatedIds = db.markMessagesRead(req.userId!, messageIds);
    if (updatedIds.length > 0) {
      broadcaster.broadcastToAll('message:read_receipts', {
        readBy: req.userId!,
        messageIds: updatedIds,
        timestamp: new Date().toISOString(),
      });
    }

    res.json({ updated: updatedIds });
  });

  // Get pinned messages
  router.get('/pinned', (_req: AuthenticatedRequest, res: Response) => {
    const pinned = db.getPinnedMessages();
    res.json({ pinned });
  });

  // Get favorites for current user
  router.get('/favorites', (req: AuthenticatedRequest, res: Response) => {
    const favorites = db.getFavoriteMessages(req.userId!);
    res.json({ favorites });
  });

  // Get media browser items
  router.get('/media', (req: AuthenticatedRequest, res: Response) => {
    const typeFilter = req.query.type as MessageType | undefined;
    const items = db.getMediaMessages(typeFilter);
    res.json({ items });
  });

  return router;
}
