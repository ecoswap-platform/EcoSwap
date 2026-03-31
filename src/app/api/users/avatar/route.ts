import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { createAdminClient } from "@/lib/supabase/supabase-admin";

export async function POST(request: NextRequest) {
  const supabase = createRouteClient(request);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

  // Validate file type & size (max 5MB)
  if (!file.type.startsWith("image/")) return NextResponse.json({ error: "File must be an image" }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Image must be under 5MB" }, { status: 400 });

  const admin = createAdminClient();
  const ext   = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path  = `avatars/${user.id}.${ext}`;
  const bytes = await file.arrayBuffer();

  // Upsert into the avatars bucket (create bucket if it doesn't exist yet)
  const { error: uploadErr } = await admin.storage
    .from("avatars")
    .upload(path, bytes, { contentType: file.type, upsert: true });

  if (uploadErr) {
    // If bucket doesn't exist, create it then retry
    if (uploadErr.message?.includes("bucket") || uploadErr.message?.includes("Bucket")) {
      await admin.storage.createBucket("avatars", { public: true });
      const { error: retryErr } = await admin.storage
        .from("avatars")
        .upload(path, bytes, { contentType: file.type, upsert: true });
      if (retryErr) return NextResponse.json({ error: retryErr.message }, { status: 500 });
    } else {
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }
  }

  // Get public URL
  const { data: { publicUrl } } = admin.storage.from("avatars").getPublicUrl(path);
  // Add cache-bust so browser always fetches the new image
  const avatarUrl = `${publicUrl}?t=${Date.now()}`;

  // Update user profile in DB
  await admin.from("users").update({ avatar_url: avatarUrl }).eq("id", user.id);

  return NextResponse.json({ avatar_url: avatarUrl });
}

export async function DELETE(request: NextRequest) {
  const supabase = createRouteClient(request);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  // Remove from storage (both jpg and png variants)
  await Promise.allSettled([
    admin.storage.from("avatars").remove([`avatars/${user.id}.jpg`]),
    admin.storage.from("avatars").remove([`avatars/${user.id}.png`]),
    admin.storage.from("avatars").remove([`avatars/${user.id}.webp`]),
  ]);
  // Clear from DB
  await admin.from("users").update({ avatar_url: null }).eq("id", user.id);
  return NextResponse.json({ success: true });
}
