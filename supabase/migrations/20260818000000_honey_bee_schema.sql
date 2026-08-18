-- ============================================================================
-- HONEY & BEE — PRODUCTION SUPABASE SQL MIGRATION
-- Single Source of Truth for Database Schema, Constraints, RLS, Storage & Realtime
-- ============================================================================

-- Enable pgcrypto for UUID & cryptographic hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES TABLE (Associated with Supabase Auth Users)
-- Enforces strictly 2 identities: 'bee' (owner) and 'honey' (partner)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('bee', 'honey')) UNIQUE,
  display_name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT 'bee',
  custom_status TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- ----------------------------------------------------------------------------
-- 2. APP SETTINGS (Shared 2-person app settings singleton)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  read_receipts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  online_status_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  theme TEXT NOT NULL DEFAULT 'honey-rose',
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  custom_nicknames JSONB NOT NULL DEFAULT '{"beeName": "Bee 🐝", "honeyName": "Honey 🍯"}'::JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed singleton row if not present
INSERT INTO public.app_settings (id, read_receipts_enabled, online_status_enabled, last_seen_enabled, theme, sound_enabled)
VALUES (1, TRUE, TRUE, TRUE, 'honey-rose', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. INVITATIONS TABLE (Cryptographic Token Hashes for Honey Onboarding)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invitations_token_hash ON public.invitations(token_hash);
CREATE INDEX IF NOT EXISTS idx_invitations_expires_at ON public.invitations(expires_at);

-- ----------------------------------------------------------------------------
-- 4. CONVERSATIONS & PARTICIPANTS (Single Private 1-on-1 Sanctuary)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (conversation_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 5. MEDIA METADATA TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  duration_seconds NUMERIC,
  thumbnail_path TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_sender_id ON public.media(sender_id);

-- ----------------------------------------------------------------------------
-- 6. MESSAGES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL CHECK (message_type IN ('text', 'image', 'video', 'audio', 'document', 'gif', 'sticker')),
  content TEXT NOT NULL DEFAULT '',
  media_id UUID REFERENCES public.media(id) ON DELETE SET NULL,
  reply_to_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  is_edited BOOLEAN NOT NULL DEFAULT FALSE,
  edited_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_for_everyone BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_for_users JSONB NOT NULL DEFAULT '[]'::JSONB,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  pinned_at TIMESTAMPTZ,
  pinned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conv_created ON public.messages(conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_pinned ON public.messages(is_pinned) WHERE is_pinned = TRUE;

-- Full-text search index on message content
CREATE INDEX IF NOT EXISTS idx_messages_fts ON public.messages USING gin(to_tsvector('english', content));

-- ----------------------------------------------------------------------------
-- 7. MESSAGE DELIVERY & READ STATUS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.message_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  delivered_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  UNIQUE(message_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_message_status_user ON public.message_status(user_id, message_id);

-- ----------------------------------------------------------------------------
-- 8. MESSAGE REACTIONS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.message_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id, reaction)
);

CREATE INDEX IF NOT EXISTS idx_message_reactions_msg ON public.message_reactions(message_id);

-- ----------------------------------------------------------------------------
-- 9. MESSAGE FAVORITES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.message_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_message_favorites_user ON public.message_favorites(user_id, message_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) & AUTHORIZATION LOGIC
-- ============================================================================

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.is_member_of_haven()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('bee', 'honey')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_bee()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'bee'
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_favorites ENABLE ROW LEVEL SECURITY;

-- 1. Profiles Policies
CREATE POLICY "Profiles are viewable by sanctuary members"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.is_member_of_haven());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 2. App Settings Policies
CREATE POLICY "Settings viewable by sanctuary members"
  ON public.app_settings FOR SELECT
  TO authenticated
  USING (public.is_member_of_haven());

CREATE POLICY "Settings editable by sanctuary members"
  ON public.app_settings FOR UPDATE
  TO authenticated
  USING (public.is_member_of_haven());

-- 3. Invitations Policies (Bee Only)
CREATE POLICY "Bee can view invitations"
  ON public.invitations FOR SELECT
  TO authenticated
  USING (public.is_bee());

CREATE POLICY "Bee can manage invitations"
  ON public.invitations FOR ALL
  TO authenticated
  USING (public.is_bee())
  WITH CHECK (public.is_bee());

-- 4. Conversations & Participants Policies
CREATE POLICY "Conversations viewable by members"
  ON public.conversations FOR SELECT
  TO authenticated
  USING (public.is_member_of_haven());

CREATE POLICY "Participants viewable by members"
  ON public.conversation_participants FOR SELECT
  TO authenticated
  USING (public.is_member_of_haven());

-- 5. Media Policies
CREATE POLICY "Media viewable by sanctuary members"
  ON public.media FOR SELECT
  TO authenticated
  USING (public.is_member_of_haven());

CREATE POLICY "Members can insert media"
  ON public.media FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.is_member_of_haven());

-- 6. Messages Policies
CREATE POLICY "Messages viewable by sanctuary members"
  ON public.messages FOR SELECT
  TO authenticated
  USING (public.is_member_of_haven());

CREATE POLICY "Members can send messages"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.is_member_of_haven());

CREATE POLICY "Senders or members can update messages"
  ON public.messages FOR UPDATE
  TO authenticated
  USING (public.is_member_of_haven())
  WITH CHECK (public.is_member_of_haven());

CREATE POLICY "Senders can delete messages"
  ON public.messages FOR DELETE
  TO authenticated
  USING (sender_id = auth.uid() OR public.is_bee());

-- 7. Message Status Policies
CREATE POLICY "Status viewable by sanctuary members"
  ON public.message_status FOR SELECT
  TO authenticated
  USING (public.is_member_of_haven());

CREATE POLICY "Members can update their own message status"
  ON public.message_status FOR ALL
  TO authenticated
  USING (user_id = auth.uid() AND public.is_member_of_haven())
  WITH CHECK (user_id = auth.uid() AND public.is_member_of_haven());

-- 8. Message Reactions Policies
CREATE POLICY "Reactions viewable by sanctuary members"
  ON public.message_reactions FOR SELECT
  TO authenticated
  USING (public.is_member_of_haven());

CREATE POLICY "Members can insert own reactions"
  ON public.message_reactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_member_of_haven());

CREATE POLICY "Members can delete own reactions"
  ON public.message_reactions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND public.is_member_of_haven());

-- 9. Message Favorites Policies
CREATE POLICY "Favorites viewable by owner"
  ON public.message_favorites FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Members can insert own favorites"
  ON public.message_favorites FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_member_of_haven());

CREATE POLICY "Members can delete own favorites"
  ON public.message_favorites FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================================================
-- STORAGE CONFIGURATION & POLICIES
-- ============================================================================

-- Create private 'chat-media' bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-media',
  'chat-media',
  FALSE,
  52428800, -- 50 MB limit per file
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'application/pdf', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS
CREATE POLICY "Sanctuary members can download media"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'chat-media' AND public.is_member_of_haven());

CREATE POLICY "Sanctuary members can upload media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'chat-media' AND public.is_member_of_haven());

CREATE POLICY "Sanctuary members can delete own media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'chat-media' AND (auth.uid() = owner OR public.is_bee()));

-- ============================================================================
-- SUPABASE REALTIME REPLICATION
-- ============================================================================
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.message_status;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.message_reactions;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.message_favorites;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_settings;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;
