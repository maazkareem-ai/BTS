import { WebSocketServer, WebSocket } from 'ws';
import { Server as HttpServer } from 'http';
import { db, UserId, Message } from './db.js';

interface AuthenticatedSocket extends WebSocket {
  userId?: UserId;
  isAlive?: boolean;
  sessionId?: string;
}

export function initWebSocketServer(server: HttpServer) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  // Map of active connected sockets by userId
  const activeClients = new Map<UserId, Set<AuthenticatedSocket>>();
  activeClients.set('bee', new Set());
  activeClients.set('honey', new Set());

  function broadcastToUser(userId: UserId, type: string, payload: any) {
    const sockets = activeClients.get(userId);
    if (!sockets) return;
    const data = JSON.stringify({ type, payload });
    for (const client of sockets) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    }
  }

  function broadcastToAll(type: string, payload: any) {
    broadcastToUser('bee', type, payload);
    broadcastToUser('honey', type, payload);
  }

  function getOtherUser(userId: UserId): UserId {
    return userId === 'bee' ? 'honey' : 'bee';
  }

  // Heartbeat ping interval
  const pingInterval = setInterval(() => {
    wss.clients.forEach((ws: WebSocket) => {
      const client = ws as AuthenticatedSocket;
      if (client.isAlive === false) {
        return client.terminate();
      }
      client.isAlive = false;
      client.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(pingInterval);
  });

  wss.on('connection', (ws: WebSocket, req) => {
    const client = ws as AuthenticatedSocket;
    client.isAlive = true;

    client.on('pong', () => {
      client.isAlive = true;
    });

    // Parse token from query parameter or authorization header if present
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const tokenFromQuery = url.searchParams.get('token');

    if (tokenFromQuery) {
      const auth = db.validateSession(tokenFromQuery);
      if (auth.valid && auth.user && auth.session) {
        attachUser(client, auth.user.id, auth.session.id);
      }
    }

    client.on('message', (rawData) => {
      try {
        const parsed = JSON.parse(rawData.toString());
        const { type, payload, token } = parsed;

        // If not authenticated yet, check if message is 'auth'
        if (!client.userId) {
          const authToken = token || payload?.token;
          if (authToken) {
            const auth = db.validateSession(authToken);
            if (auth.valid && auth.user && auth.session) {
              attachUser(client, auth.user.id, auth.session.id);
            } else {
              client.send(JSON.stringify({ type: 'auth:error', payload: { message: 'Invalid session' } }));
              return;
            }
          } else {
            client.send(JSON.stringify({ type: 'auth:required', payload: {} }));
            return;
          }
        }

        const userId = client.userId!;
        const partnerId = getOtherUser(userId);

        switch (type) {
          case 'auth:identify': {
            // Already handled, send state
            client.send(JSON.stringify({
              type: 'auth:success',
              payload: {
                user: db.getUser(userId),
                partner: db.getUser(partnerId),
                settings: db.getSettings(),
              },
            }));
            break;
          }

          case 'typing': {
            // Forward typing state to partner
            const isTyping = Boolean(payload?.isTyping);
            broadcastToUser(partnerId, 'typing:update', {
              userId,
              isTyping,
              timestamp: Date.now(),
            });
            break;
          }

          case 'message:read': {
            const messageIds = Array.isArray(payload?.messageIds) ? payload.messageIds : [];
            if (messageIds.length > 0) {
              const updatedIds = db.markMessagesRead(userId, messageIds);
              if (updatedIds.length > 0) {
                broadcastToAll('message:read_receipts', {
                  readBy: userId,
                  messageIds: updatedIds,
                  timestamp: new Date().toISOString(),
                });
              }
            }
            break;
          }

          case 'message:reaction': {
            const { messageId, emoji } = payload || {};
            if (messageId && emoji) {
              const updated = db.toggleReaction(messageId, userId, emoji);
              if (updated) {
                broadcastToAll('message:updated', { message: updated });
              }
            }
            break;
          }

          case 'message:pin': {
            const { messageId } = payload || {};
            if (messageId) {
              const updated = db.togglePin(messageId, userId);
              if (updated) {
                broadcastToAll('message:updated', { message: updated });
              }
            }
            break;
          }

          case 'message:favorite': {
            const { messageId } = payload || {};
            if (messageId) {
              const updated = db.toggleFavorite(messageId, userId);
              if (updated) {
                // Favorites are personal or shared notification
                broadcastToAll('message:updated', { message: updated });
              }
            }
            break;
          }

          // WebRTC Signaling Events for 1-to-1 Calling
          case 'call:signal': {
            const { signalType, data } = payload || {};
            broadcastToUser(partnerId, 'call:signal', {
              from: userId,
              signalType,
              data,
              timestamp: Date.now(),
            });
            break;
          }

          case 'call:initiate': {
            const { callType } = payload || {}; // 'audio' | 'video'
            broadcastToUser(partnerId, 'call:incoming', {
              from: userId,
              callerName: db.getUser(userId).displayName,
              callType: callType || 'audio',
              timestamp: Date.now(),
            });
            break;
          }

          case 'call:respond': {
            const { accepted, callType } = payload || {};
            broadcastToUser(partnerId, 'call:response', {
              from: userId,
              accepted: Boolean(accepted),
              callType,
              timestamp: Date.now(),
            });
            break;
          }

          case 'call:end': {
            broadcastToUser(partnerId, 'call:ended', {
              from: userId,
              reason: payload?.reason || 'hangup',
            });
            break;
          }

          default:
            break;
        }
      } catch (err) {
        console.error('Error handling WebSocket message:', err);
      }
    });

    client.on('close', () => {
      if (client.userId) {
        const userSockets = activeClients.get(client.userId);
        if (userSockets) {
          userSockets.delete(client);
          // If no more open connections for this user, mark as offline
          if (userSockets.size === 0) {
            db.setUserOnline(client.userId, false);
            broadcastToUser(getOtherUser(client.userId), 'presence:update', {
              userId: client.userId,
              isOnline: false,
              lastSeen: new Date().toISOString(),
            });
          }
        }
      }
    });

    function attachUser(socket: AuthenticatedSocket, userId: UserId, sessionId: string) {
      socket.userId = userId;
      socket.sessionId = sessionId;
      const userSockets = activeClients.get(userId);
      if (userSockets) {
        userSockets.add(socket);
      }

      // Mark user online
      db.setUserOnline(userId, true);

      // Check if any sent messages can now be marked delivered
      const deliveredIds = db.markAllAsDelivered(userId);
      if (deliveredIds.length > 0) {
        broadcastToAll('message:delivered_receipts', {
          recipientId: userId,
          messageIds: deliveredIds,
        });
      }

      // Send auth success to this socket
      socket.send(JSON.stringify({
        type: 'auth:success',
        payload: {
          user: db.getUser(userId),
          partner: db.getUser(getOtherUser(userId)),
          settings: db.getSettings(),
        },
      }));

      // Broadcast presence to partner
      broadcastToUser(getOtherUser(userId), 'presence:update', {
        userId,
        isOnline: true,
        lastSeen: new Date().toISOString(),
      });
    }
  });

  return {
    broadcastToUser,
    broadcastToAll,
  };
}

export type WebSocketBroadcaster = ReturnType<typeof initWebSocketServer>;
