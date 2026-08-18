import { tokenStorage } from './api';
import { supabase, isSupabaseConfigured } from './supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

type MessageHandler = (data: { type: string; payload: any }) => void;

class RealtimeClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<MessageHandler>();
  private reconnectTimeout: any = null;
  private isExplicitlyClosed = false;
  private reconnectAttempts = 0;
  private sendQueue: string[] = [];
  private supabaseChannel: RealtimeChannel | null = null;

  public connect() {
    this.isExplicitlyClosed = false;
    const token = tokenStorage.get();
    if (!token) return;

    // Connect to Supabase Realtime channel if Supabase is active
    if (isSupabaseConfigured && supabase && !this.supabaseChannel) {
      try {
        this.supabaseChannel = supabase.channel('honey-bee-realtime', {
          config: {
            broadcast: { self: false },
            presence: { key: tokenStorage.get() || 'anonymous' },
          },
        });

        // Listen for broadcast events (typing, calling)
        this.supabaseChannel
          .on('broadcast', { event: 'typing:update' }, ({ payload }) => {
            this.emitToListeners({ type: 'typing:update', payload });
          })
          .on('broadcast', { event: 'call:incoming' }, ({ payload }) => {
            this.emitToListeners({ type: 'call:incoming', payload });
          })
          .on('broadcast', { event: 'call:response' }, ({ payload }) => {
            this.emitToListeners({ type: 'call:response', payload });
          })
          .on('broadcast', { event: 'call:ended' }, ({ payload }) => {
            this.emitToListeners({ type: 'call:ended', payload });
          })
          // Listen for postgres changes on messages
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
            this.emitToListeners({ type: 'message:new', payload: { message: payload.new } });
          })
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, (payload) => {
            this.emitToListeners({ type: 'message:updated', payload: { message: payload.new } });
          })
          .subscribe();
      } catch (sbErr) {
        console.warn('Supabase realtime channel subscription error:', sbErr);
      }
    }

    // Connect WebSocket server transport
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        // Flush any queued messages
        while (this.sendQueue.length > 0) {
          const item = this.sendQueue.shift();
          if (item) this.ws?.send(item);
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          this.emitToListeners(parsed);
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      this.ws.onclose = () => {
        this.ws = null;
        if (!this.isExplicitlyClosed) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = () => {
        // Socket error handled in onclose
      };
    } catch (err) {
      console.error('WebSocket connection error:', err);
      this.scheduleReconnect();
    }
  }

  private emitToListeners(data: { type: string; payload: any }) {
    this.listeners.forEach((handler) => handler(data));
  }

  private scheduleReconnect() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 10000);
    this.reconnectAttempts++;
    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, delay);
  }

  public send(type: string, payload: any = {}) {
    const raw = JSON.stringify({ type, payload, token: tokenStorage.get() });

    // Send to Supabase Broadcast channel if active
    if (this.supabaseChannel && isSupabaseConfigured) {
      try {
        this.supabaseChannel.send({
          type: 'broadcast',
          event: type,
          payload,
        });
      } catch {}
    }

    // Also send via WebSocket
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(raw);
    } else {
      this.sendQueue.push(raw);
      this.connect();
    }
  }

  public subscribe(handler: MessageHandler): () => void {
    this.listeners.add(handler);
    return () => {
      this.listeners.delete(handler);
    };
  }

  public disconnect() {
    this.isExplicitlyClosed = true;
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.supabaseChannel) {
      this.supabaseChannel.unsubscribe();
      this.supabaseChannel = null;
    }
    this.listeners.clear();
  }

  public isConnected(): boolean {
    return (this.ws !== null && this.ws.readyState === WebSocket.OPEN) || (this.supabaseChannel !== null);
  }
}

export const realtime = new RealtimeClient();
