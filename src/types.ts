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
  reactions: Record<string, UserId[]>; // emoji -> array of userIds
  isPinned?: boolean;
  pinnedAt?: string;
  pinnedBy?: UserId;
  favorites: UserId[]; // userIds who favorited it
  deliveryStatus: 'sending' | 'sent' | 'delivered' | 'read';
  readBy: Record<string, string>; // userId -> timestamp
  createdAt: string;
  updatedAt: string;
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

export interface CallState {
  isActive: boolean;
  isIncoming: boolean;
  isCalling: boolean;
  callType: 'audio' | 'video';
  partnerId: UserId;
  partnerName: string;
  isMuted: boolean;
  isCameraOff: boolean;
  durationSeconds: number;
}
