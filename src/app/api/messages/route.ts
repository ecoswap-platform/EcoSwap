import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { createAdminClient } from "@/lib/supabase/supabase-admin";

// GET /api/messages                → list all conversations
// GET /api/messages?with=<userId>  → get or create conversation + messages
export async function GET(request: NextRequest) {
  const supabase = createRouteClient(request);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const withUserId = request.nextUrl.searchParams.get("with");

  if (!withUserId) {
    const { data: convs, error } = await supabase
      .from("conversations")
      .select(`id, updated_at,
        participant_a:users!conversations_participant_a_id_fkey(id,full_name,username),
        participant_b:users!conversations_participant_b_id_fkey(id,full_name,username)
      `)
      .or(`participant_a_id.eq.${user.id},participant_b_id.eq.${user.id}`)
      .order("updated_at", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(convs ?? []);
  }

  const [a, b] = [user.id, withUserId].sort();
  let { data: conv } = await supabase
    .from("conversations").select("id").eq("participant_a_id", a).eq("participant_b_id", b).single();

  if (!conv) {
    const { data: newConv, error: createErr } = await supabase
      .from("conversations").insert({ participant_a_id: a, participant_b_id: b }).select("id").single();
    if (createErr) return NextResponse.json({ error: createErr.message }, { status: 500 });
    conv = newConv;
  }

  const { data: messages } = await supabase
    .from("messages")
    .select("id, content, sender_id, created_at, is_read, msg_type, item_id, item_title, item_image, item_status")
    .eq("conversation_id", conv!.id).order("created_at", { ascending: true });

  await supabase.from("messages").update({ is_read: true })
    .eq("conversation_id", conv!.id).neq("sender_id", user.id).eq("is_read", false);

  return NextResponse.json({ conversationId: conv!.id, messages: messages ?? [] });
}

// POST /api/messages — send a message
export async function POST(request: NextRequest) {
  const supabase = createRouteClient(request);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { conversationId, content, msg_type = "text", item_id, item_title, item_image, item_status } = await request.json();
  if (!conversationId || !content?.trim())
    return NextResponse.json({ error: "conversationId and content required" }, { status: 400 });

  const { data: conv } = await supabase
    .from("conversations").select("id,participant_a_id,participant_b_id").eq("id", conversationId).single();
  if (!conv) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

  // Insert the message
  // IMPORTANT: spread item/location fields based on msg_type, NOT item_id —
  // location messages have no item_id but still need item_title/item_image for coords.
  const extraFields: Record<string, any> = {};
  if (item_id) extraFields.item_id = item_id;
  if (["item", "location"].includes(msg_type) && item_title) extraFields.item_title = item_title;
  if (["item", "location"].includes(msg_type) && item_image) extraFields.item_image = item_image;
  if (["item", "location"].includes(msg_type) && item_status) extraFields.item_status = item_status;

  const { data: msg, error: msgErr } = await supabase.from("messages").insert({
    conversation_id: conversationId, sender_id: user.id,
    content: content.trim(), msg_type,
    ...extraFields,
  }).select().single();
  if (msgErr) return NextResponse.json({ error: msgErr.message }, { status: 500 });

  await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);

  // ── Smart notification: only send if recipient has unread messages in this
  //    conversation (meaning they are NOT currently viewing it).
  //    If all previous messages are already read, the recipient is likely active
  //    in the chat → skip the notification (they'll see the message via realtime).
  try {
    const admin = createAdminClient();
    const otherId = conv.participant_a_id === user.id ? conv.participant_b_id : conv.participant_a_id;

    // Check if recipient has any unread messages from the sender in this conversation
    // If count = 0, they are likely viewing the conversation right now
    const { count: unreadCount } = await admin
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversationId)
      .eq("sender_id", user.id)
      .eq("is_read", false);

    // Only send notification if there are already unread messages (meaning they weren't in chat)
    // OR if this is the first message (unreadCount is 0 but recipient may not be in chat)
    // We use a 2-message threshold: if 0 previous unread msgs exist (just this one that was just inserted),
    // we still send because the recipient likely wasn't watching
    const shouldNotify = (unreadCount ?? 0) <= 1; // ≤1 because the just-inserted message itself counts

    if (shouldNotify) {
      const { data: sender } = await admin.from("users").select("full_name,username").eq("id", user.id).single();
      const name = sender?.full_name ?? sender?.username ?? "Someone";
      await admin.from("notifications").insert({
        user_id: otherId,
        type: "message",
        title: `New message from ${name}`,
        body: msg_type === "location" ? "Shared a meet-up location" : msg_type === "item" ? "Shared an item listing" : content.trim().slice(0, 80),
        data: { conversation_id: conversationId, sender_id: user.id },
      });
    }
    // NOTE: Email notifications removed intentionally — messages are real-time
    // and sending an email per message would be excessive and unwanted.
  } catch (notifErr) {
    console.warn("Notification insert failed (non-fatal):", notifErr);
  }

  return NextResponse.json(msg, { status: 201 });
}
