// Supabase Edge Function: create-invite
// Generates a cryptographically secure invitation token for Bee to invite Honey
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const supabaseClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user is Bee
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "bee") {
      return new Response(JSON.stringify({ error: "Only Bee can create invitations." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { expiry = "24h" } = await req.json().catch(() => ({}));

    // Calculate expiry timestamp
    const now = Date.now();
    let durationMs = 24 * 60 * 60 * 1000; // 24 hours default
    if (expiry === "7d") durationMs = 7 * 24 * 60 * 60 * 1000;
    else if (expiry === "30d") durationMs = 30 * 24 * 60 * 60 * 1000;
    else if (expiry === "1y") durationMs = 365 * 24 * 60 * 60 * 1000;

    const expiresAt = new Date(now + durationMs).toISOString();

    // Generate high-entropy cryptographically secure token
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);
    const rawToken = Array.from(randomBytes).map((b) => b.toString(16).padStart(2, "0")).join("");

    // Compute SHA-256 hash to store in DB (Never store raw token)
    const tokenBuffer = new TextEncoder().encode(rawToken);
    const hashBuffer = await crypto.subtle.digest("SHA-256", tokenBuffer);
    const tokenHash = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");

    // Store in invitations table
    const { data: invite, error: insertError } = await supabaseAdmin
      .from("invitations")
      .insert({
        token_hash: tokenHash,
        created_by: user.id,
        expires_at: expiresAt,
      })
      .select("id, expires_at, created_at")
      .single();

    if (insertError) {
      throw insertError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        inviteId: invite.id,
        token: rawToken,
        expiresAt: invite.expires_at,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || "Failed to create invitation" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
