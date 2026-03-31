import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/items";

  if (!code) return NextResponse.redirect(`${origin}/login?error=no_code`);

  const response = NextResponse.redirect(`${origin}${next}`);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options)),
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/login?error=oauth_failed`);

  if (data.user) {
    const meta       = data.user.user_metadata ?? {};
    const googleName = meta.full_name ?? meta.name ?? "";
    const username   = (data.user.email?.split("@")[0] ?? "").toLowerCase().replace(/[^a-z0-9_]/g, "");
    const avatarUrl  = meta.avatar_url ?? meta.picture ?? null;

    // Check if user already has a row in public.users
    const { data: existing } = await supabase
      .from("users")
      .select("id, full_name")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!existing) {
      // Brand new user — insert with Google name
      await supabase.from("users").insert({
        id:         data.user.id,
        full_name:  googleName,
        username,
        email:      data.user.email ?? "",
        avatar_url: avatarUrl,
      });
    } else {
      // Returning user — NEVER overwrite full_name (user may have manually set it)
      // Only update avatar and email
      await supabase.from("users")
        .update({ email: data.user.email ?? "", avatar_url: avatarUrl })
        .eq("id", data.user.id);

      // Sync auth metadata to match the DB name so navbar stays consistent
      if (existing.full_name && existing.full_name !== googleName) {
        await supabase.auth.updateUser({ data: { full_name: existing.full_name } });
      }
    }
  }

  return response;
}