// Supabase Edge Function: claim-invite
// Securely claims an invitation for Honey, creates internal Supabase identity, and issues a session
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const HONEY_INTERNAL_EMAIL = "honey@internal.honeybee.local";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { token, displayName = "Honey 🍯", avatar = "honey" } = await req.json();

    if (!token || typeof token !== "string" || token.length < 16) {
      return new Response(JSON.stringify({ error: "Invalid invitation token." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Hash incoming token
    const tokenBuffer = new TextEncoder().encode(token);
    const hashBuffer = await crypto.subtle.digest("SHA-256", tokenBuffer);
    const tokenHash = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");

    // 2. Validate invitation in database
    const { data: invite, error: inviteErr } = await supabaseAdmin
      .from("invitations")
      .select("*")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (inviteErr || !invite) {
      return new Response(JSON.stringify({ error: "Invalid or expired invitation token." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (invite.revoked_at) {
      return new Response(JSON.stringify({ error: "This invitation has been revoked." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (invite.used_at) {
      return new Response(JSON.stringify({ error: "This invitation has already been claimed." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (new Date(invite.expires_at).getTime() < Date.now()) {
      return new Response(JSON.stringify({ error: "This invitation has expired." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Generate high-entropy internal secret for Honey
    const secretBytes = new Uint8Array(32);
    crypto.getRandomValues(secretBytes);
    const internalPassword = Array.from(secretBytes).map((b) => b.toString(16).padStart(2, "0")).join("");

    // 4. Create or Retrieve Honey user in Supabase Auth via Admin API
    let honeyUserId: string | null = null;
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingHoney = existingUsers?.users?.find((u) => u.email === HONEY_INTERNAL_EMAIL);

    if (existingHoney) {
      honeyUserId = existingHoney.id;
      // Update password
      await supabaseAdmin.auth.admin.updateUserById(honeyUserId, {
        password: internalPassword,
        email_confirm: true,
        user_metadata: { role: "honey" },
      });
    } else {
      // Create new user in Supabase Auth with synthetic internal email
      const { data: newUser, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email: HONEY_INTERNAL_EMAIL,
        password: internalPassword,
        email_confirm: true,
        user_metadata: { role: "honey" },
      });

      if (createErr || !newUser.user) {
        throw new Error(createErr?.message || "Failed to provision Honey identity.");
      }
      honeyUserId = newUser.user.id;
    }

    // 5. Upsert Honey Profile
    const { error: profileErr } = await supabaseAdmin
      .from("profiles")
      .upsert({
        id: honeyUserId,
        role: "honey",
        display_name: displayName,
        avatar: avatar,
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (profileErr) {
      throw profileErr;
    }

    // 6. Ensure Conversation exists and add Honey as participant
    let conversationId: string;
    const { data: convs } = await supabaseAdmin.from("conversations").select("id").limit(1);
    if (convs && convs.length > 0) {
      conversationId = convs[0].id;
    } else {
      const { data: newConv } = await supabaseAdmin.from("conversations").insert({}).select("id").single();
      conversationId = newConv!.id;
    }

    await supabaseAdmin
      .from("conversation_participants")
      .upsert({
        conversation_id: conversationId,
        user_id: honeyUserId,
      });

    // 7. Mark invitation permanently consumed
    await supabaseAdmin
      .from("invitations")
      .update({ used_at: new Date().toISOString() })
      .eq("id", invite.id);

    // 8. Sign in Honey to generate real session tokens
    const { data: sessionData, error: signinErr } = await supabaseAdmin.auth.signInWithPassword({
      email: HONEY_INTERNAL_EMAIL,
      password: internalPassword,
    });

    if (signinErr || !sessionData.session) {
      throw new Error(signinErr?.message || "Failed to establish session for Honey.");
    }

    return new Response(
      JSON.stringify({
        success: true,
        session: sessionData.session,
        user: {
          id: honeyUserId,
          role: "honey",
          displayName,
          avatar,
        },
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || "Failed to claim invitation." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
