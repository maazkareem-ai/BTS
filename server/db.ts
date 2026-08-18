import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type UserRole = 'owner' | 'partner';
export type UserId = 'bee' | 'honey';

export interface UserProfile {
  id: UserId;
  role: UserRole;
  displayName: string;
  email?: string;
  avatar: string;
  customStatus?: string;
  bio?: string;
  createdAt: string;
  lastSeen: string;
  isOnline: boolean;
}

export interface Invitation {
  id: string;
  tokenHash: string;
  rawToken?: string;
  createdBy: UserId;
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
  revokedAt?: string;
  status: 'active' | 'used' | 'revoked' | 'expired';
}

export interface Session {
  id: string;
  tokenHash: string;
  userId: UserId;
  role: UserRole;
  createdAt: string;
  lastUsedAt: string;
  userAgent?: string;
  ip?: string;
  revokedAt?: string;
}

export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'document' | 'gif' | 'sticker';

export interface MediaMeta {
  url: string;
  filename: string;
  size: number;
  mimeType: string;
  duration?: number;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: UserId;
  type: MessageType;
  content: string;
  media?: MediaMeta;
  replyToId?: string;
  replyPreview?: {
    senderId: UserId;
    type: MessageType;
    content: string;
  };
  isEdited?: boolean;
  editedAt?: string;
  isDeleted?: boolean;
  deletedForEveryone?: boolean;
  deletedForUsers?: string[];
  reactions: Record<string, UserId[]>; // emoji -> [userIds]
  isPinned?: boolean;
  pinnedAt?: string;
  pinnedBy?: UserId;
  favorites: UserId[]; // userIds who favorited it
  deliveryStatus: 'sending' | 'sent' | 'delivered' | 'read';
  readBy: Record<string, string>; // userId -> timestamp
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  readReceiptsEnabled: boolean;
  onlineStatusEnabled: boolean;
  lastSeenEnabled: boolean;
  theme: 'honey-rose' | 'soft-blush' | 'midnight-love' | 'warm-cream';
  soundEnabled: boolean;
  customNicknames?: {
    beeName: string;
    honeyName: string;
  };
}

interface DatabaseSchema {
  isInitialized: boolean;
  beePasswordHash?: string;
  beePasswordSalt?: string;
  users: Record<UserId, UserProfile>;
  invitations: Invitation[];
  sessions: Session[];
  messages: Message[];
  settings: AppSettings;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'honey_bee_db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getDefaultData(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    isInitialized: false,
    users: {
      bee: {
        id: 'bee',
        role: 'owner',
        displayName: 'Bee 🐝',
        avatar: 'bee',
        customStatus: 'Always buzzing for you',
        bio: 'The owner & keeper of our little hive.',
        createdAt: now,
        lastSeen: now,
        isOnline: false,
      },
      honey: {
        id: 'honey',
        role: 'partner',
        displayName: 'Honey 🍯',
        avatar: 'honey',
        customStatus: 'Sweetest part of my day',
        bio: 'My one and only sweetness.',
        createdAt: now,
        lastSeen: now,
        isOnline: false,
      },
    },
    invitations: [],
    sessions: [],
    messages: [],
    settings: {
      readReceiptsEnabled: true,
      onlineStatusEnabled: true,
      lastSeenEnabled: true,
      theme: 'honey-rose',
      soundEnabled: true,
      customNicknames: {
        beeName: 'Bee 🐝',
        honeyName: 'Honey 🍯',
      },
    },
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // Merge with defaults to guarantee all schema fields exist
        const defaults = getDefaultData();
        return {
          ...defaults,
          ...parsed,
          users: { ...defaults.users, ...parsed.users },
          settings: { ...defaults.settings, ...parsed.settings },
        };
      }
    } catch (err) {
      console.error('Failed to read database file, initializing defaults:', err);
    }
    const initial = getDefaultData();
    this.saveDirect(initial);
    return initial;
  }

  private saveDirect(data: DatabaseSchema) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write database file:', err);
    }
  }

  public save() {
    this.saveDirect(this.data);
  }

  // Auth & Setup
  public isInitialized(): boolean {
    return this.data.isInitialized;
  }

  public initializeBee(email: string, passwordPlain: string): { success: boolean; sessionToken: string; user: UserProfile } {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(passwordPlain, salt, 64).toString('hex');
    const now = new Date().toISOString();

    this.data.isInitialized = true;
    this.data.beePasswordSalt = salt;
    this.data.beePasswordHash = hash;
    this.data.users.bee.email = email;
    this.data.users.bee.createdAt = now;
    this.data.users.bee.lastSeen = now;

    // Create session for Bee
    const rawSessionToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawSessionToken).digest('hex');

    const session: Session = {
      id: crypto.randomUUID(),
      tokenHash,
      userId: 'bee',
      role: 'owner',
      createdAt: now,
      lastUsedAt: now,
    };

    this.data.sessions.push(session);
    this.save();

    return {
      success: true,
      sessionToken: rawSessionToken,
      user: this.data.users.bee,
    };
  }

  public verifyBeeLogin(passwordPlain: string): { success: boolean; sessionToken?: string; user?: UserProfile; error?: string } {
    if (!this.data.isInitialized || !this.data.beePasswordHash || !this.data.beePasswordSalt) {
      return { success: false, error: 'Application has not been initialized yet' };
    }

    const calculatedHash = crypto.scryptSync(passwordPlain, this.data.beePasswordSalt, 64).toString('hex');
    if (calculatedHash !== this.data.beePasswordHash) {
      return { success: false, error: 'Incorrect password' };
    }

    const now = new Date().toISOString();
    const rawSessionToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawSessionToken).digest('hex');

    const session: Session = {
      id: crypto.randomUUID(),
      tokenHash,
      userId: 'bee',
      role: 'owner',
      createdAt: now,
      lastUsedAt: now,
    };

    this.data.sessions.push(session);
    this.data.users.bee.lastSeen = now;
    this.save();

    return {
      success: true,
      sessionToken: rawSessionToken,
      user: this.data.users.bee,
    };
  }

  public validateSession(rawToken: string): { valid: boolean; user?: UserProfile; session?: Session } {
    if (!rawToken) return { valid: false };
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const session = this.data.sessions.find(s => s.tokenHash === tokenHash && !s.revokedAt);

    if (!session) return { valid: false };

    const user = this.data.users[session.userId];
    if (!user) return { valid: false };

    session.lastUsedAt = new Date().toISOString();
    return { valid: true, user, session };
  }

  public revokeSession(sessionId: string): boolean {
    const session = this.data.sessions.find(s => s.id === sessionId);
    if (session) {
      session.revokedAt = new Date().toISOString();
      this.save();
      return true;
    }
    return false;
  }

  public revokeAllHoneySessions(): number {
    let count = 0;
    const now = new Date().toISOString();
    for (const session of this.data.sessions) {
      if (session.userId === 'honey' && !session.revokedAt) {
        session.revokedAt = now;
        count++;
      }
    }
    if (count > 0) this.save();
    return count;
  }

  public getActiveSessions(): Session[] {
    return this.data.sessions.filter(s => !s.revokedAt);
  }

  // Invitation Management
  public createInvitation(expiresInHours = 168): { invite: Invitation; rawToken: string } {
    const rawToken = 'hb_' + crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + expiresInHours * 60 * 60 * 1000).toISOString();

    const invite: Invitation = {
      id: crypto.randomUUID(),
      tokenHash,
      createdBy: 'bee',
      createdAt: now.toISOString(),
      expiresAt,
      status: 'active',
    };

    this.data.invitations.push(invite);
    this.save();

    return { invite, rawToken };
  }

  public getInvitations(): Invitation[] {
    const now = new Date().toISOString();
    // Update expired statuses
    for (const inv of this.data.invitations) {
      if (inv.status === 'active' && inv.expiresAt < now) {
        inv.status = 'expired';
      }
    }
    return this.data.invitations;
  }

  public validateInvitation(rawToken: string): { valid: boolean; error?: string; invite?: Invitation } {
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const invite = this.data.invitations.find(i => i.tokenHash === tokenHash);

    if (!invite) {
      return { valid: false, error: 'Invitation link is invalid or does not exist.' };
    }

    if (invite.status === 'revoked' || invite.revokedAt) {
      return { valid: false, error: 'This invitation has been revoked by Bee.' };
    }

    if (invite.status === 'used') {
      return { valid: false, error: 'This invitation has already been claimed.' };
    }

    const now = new Date().toISOString();
    if (invite.expiresAt < now || invite.status === 'expired') {
      invite.status = 'expired';
      this.save();
      return { valid: false, error: 'This invitation has expired. Ask Bee for a new link.' };
    }

    return { valid: true, invite };
  }

  public claimInvitation(rawToken: string, displayName?: string, avatar?: string): { success: boolean; sessionToken?: string; user?: UserProfile; error?: string } {
    const validation = this.validateInvitation(rawToken);
    if (!validation.valid || !validation.invite) {
      return { success: false, error: validation.error };
    }

    const invite = validation.invite;
    const now = new Date().toISOString();
    invite.status = 'used';
    invite.usedAt = now;

    // Update Honey's profile
    if (displayName && displayName.trim()) {
      this.data.users.honey.displayName = displayName.trim();
    }
    if (avatar) {
      this.data.users.honey.avatar = avatar;
    }
    this.data.users.honey.lastSeen = now;

    // Generate persistent session for Honey
    const rawSessionToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawSessionToken).digest('hex');

    const session: Session = {
      id: crypto.randomUUID(),
      tokenHash,
      userId: 'honey',
      role: 'partner',
      createdAt: now,
      lastUsedAt: now,
    };

    this.data.sessions.push(session);
    this.save();

    return {
      success: true,
      sessionToken: rawSessionToken,
      user: this.data.users.honey,
    };
  }

  public revokeInvitation(inviteId: string): boolean {
    const invite = this.data.invitations.find(i => i.id === inviteId);
    if (invite) {
      invite.status = 'revoked';
      invite.revokedAt = new Date().toISOString();
      this.save();
      return true;
    }
    return false;
  }

  // Users & Presence
  public getUser(userId: UserId): UserProfile {
    return this.data.users[userId];
  }

  public getAllUsers(): Record<UserId, UserProfile> {
    return this.data.users;
  }

  public updateUserProfile(userId: UserId, updates: Partial<UserProfile>): UserProfile {
    const user = this.data.users[userId];
    if (user) {
      if (updates.displayName !== undefined) user.displayName = updates.displayName;
      if (updates.avatar !== undefined) user.avatar = updates.avatar;
      if (updates.customStatus !== undefined) user.customStatus = updates.customStatus;
      if (updates.bio !== undefined) user.bio = updates.bio;
      this.save();
    }
    return user;
  }

  public setUserOnline(userId: UserId, isOnline: boolean): UserProfile {
    const user = this.data.users[userId];
    if (user) {
      user.isOnline = isOnline;
      user.lastSeen = new Date().toISOString();
      this.save();
    }
    return user;
  }

  // Messages
  public getMessages(limit = 100, beforeDate?: string): Message[] {
    let list = this.data.messages;
    if (beforeDate) {
      list = list.filter(m => m.createdAt < beforeDate);
    }
    // Return chronological order
    return list.slice(-limit);
  }

  public getMessageById(messageId: string): Message | undefined {
    return this.data.messages.find(m => m.id === messageId);
  }

  public createMessage(msg: Omit<Message, 'id' | 'createdAt' | 'updatedAt' | 'reactions' | 'favorites' | 'deliveryStatus' | 'readBy'>): Message {
    const now = new Date().toISOString();
    const newMessage: Message = {
      ...msg,
      id: crypto.randomUUID(),
      conversationId: 'honey-and-bee-private',
      reactions: {},
      favorites: [],
      deliveryStatus: 'sent',
      readBy: { [msg.senderId]: now },
      createdAt: now,
      updatedAt: now,
    };

    this.data.messages.push(newMessage);
    this.save();
    return newMessage;
  }

  public updateMessage(messageId: string, senderId: UserId, newContent: string): Message | null {
    const msg = this.getMessageById(messageId);
    if (!msg || msg.senderId !== senderId || msg.isDeleted) {
      return null;
    }
    msg.content = newContent;
    msg.isEdited = true;
    msg.editedAt = new Date().toISOString();
    msg.updatedAt = msg.editedAt;
    this.save();
    return msg;
  }

  public deleteMessage(messageId: string, userId: UserId, deleteForEveryone: boolean): Message | null {
    const msg = this.getMessageById(messageId);
    if (!msg) return null;

    const now = new Date().toISOString();
    if (deleteForEveryone) {
      // Only sender can delete for everyone
      if (msg.senderId !== userId) return null;
      msg.isDeleted = true;
      msg.deletedForEveryone = true;
      msg.content = 'This message was deleted';
      msg.media = undefined;
      msg.updatedAt = now;
    } else {
      // Delete for me
      if (!msg.deletedForUsers) msg.deletedForUsers = [];
      if (!msg.deletedForUsers.includes(userId)) {
        msg.deletedForUsers.push(userId);
      }
      msg.updatedAt = now;
    }

    this.save();
    return msg;
  }

  public toggleReaction(messageId: string, userId: UserId, emoji: string): Message | null {
    const msg = this.getMessageById(messageId);
    if (!msg || msg.isDeleted) return null;

    if (!msg.reactions) msg.reactions = {};
    if (!msg.reactions[emoji]) msg.reactions[emoji] = [];

    const index = msg.reactions[emoji].indexOf(userId);
    if (index > -1) {
      // Remove reaction
      msg.reactions[emoji].splice(index, 1);
      if (msg.reactions[emoji].length === 0) {
        delete msg.reactions[emoji];
      }
    } else {
      // Add reaction (allow multiple or toggle)
      msg.reactions[emoji].push(userId);
    }

    msg.updatedAt = new Date().toISOString();
    this.save();
    return msg;
  }

  public togglePin(messageId: string, userId: UserId): Message | null {
    const msg = this.getMessageById(messageId);
    if (!msg) return null;

    msg.isPinned = !msg.isPinned;
    if (msg.isPinned) {
      msg.pinnedAt = new Date().toISOString();
      msg.pinnedBy = userId;
    } else {
      msg.pinnedAt = undefined;
      msg.pinnedBy = undefined;
    }
    msg.updatedAt = new Date().toISOString();
    this.save();
    return msg;
  }

  public toggleFavorite(messageId: string, userId: UserId): Message | null {
    const msg = this.getMessageById(messageId);
    if (!msg) return null;

    if (!msg.favorites) msg.favorites = [];
    const index = msg.favorites.indexOf(userId);
    if (index > -1) {
      msg.favorites.splice(index, 1);
    } else {
      msg.favorites.push(userId);
    }
    msg.updatedAt = new Date().toISOString();
    this.save();
    return msg;
  }

  public markMessagesRead(recipientId: UserId, messageIds: string[]): string[] {
    const now = new Date().toISOString();
    const updatedIds: string[] = [];

    for (const id of messageIds) {
      const msg = this.getMessageById(id);
      if (msg && msg.senderId !== recipientId) {
        if (!msg.readBy) msg.readBy = {};
        if (!msg.readBy[recipientId]) {
          msg.readBy[recipientId] = now;
          msg.deliveryStatus = 'read';
          msg.updatedAt = now;
          updatedIds.push(id);
        }
      }
    }

    if (updatedIds.length > 0) {
      this.save();
    }
    return updatedIds;
  }

  public markAllAsDelivered(recipientId: UserId): string[] {
    const now = new Date().toISOString();
    const updatedIds: string[] = [];

    for (const msg of this.data.messages) {
      if (msg.senderId !== recipientId && msg.deliveryStatus === 'sent') {
        msg.deliveryStatus = 'delivered';
        msg.updatedAt = now;
        updatedIds.push(msg.id);
      }
    }

    if (updatedIds.length > 0) {
      this.save();
    }
    return updatedIds;
  }

  public getPinnedMessages(): Message[] {
    return this.data.messages.filter(m => m.isPinned && !m.isDeleted);
  }

  public getFavoriteMessages(userId: UserId): Message[] {
    return this.data.messages.filter(m => m.favorites && m.favorites.includes(userId) && !m.isDeleted);
  }

  public getMediaMessages(typeFilter?: MessageType): Message[] {
    return this.data.messages.filter(m => {
      if (m.isDeleted) return false;
      if (typeFilter) return m.type === typeFilter;
      return ['image', 'video', 'audio', 'document', 'gif', 'sticker'].includes(m.type);
    });
  }

  // Settings
  public getSettings(): AppSettings {
    return this.data.settings;
  }

  public updateSettings(updates: Partial<AppSettings>): AppSettings {
    this.data.settings = {
      ...this.data.settings,
      ...updates,
    };
    this.save();
    return this.data.settings;
  }
}

export const db = new Database();
