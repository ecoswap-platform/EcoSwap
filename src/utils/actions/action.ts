
"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/supabase-admin";
import { sendWelcomeEmail } from "@/lib/resend";
import {
  SignupFormSchema,
  LoginFormSchema,
  FormState,
} from "@/lib/definations/defination";

// ─────────────────────────────────────────────────────────────────────────────
// SIGNUP — regular users only
// ─────────────────────────────────────────────────────────────────────────────
export default async function SignUp(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const raw = {
    firstName: formData.get("firstName") as string,
    lastName:  formData.get("lastName")  as string,
    email:     formData.get("email")     as string,
    password:  formData.get("password")  as string,
  };

  const validated = SignupFormSchema.safeParse(raw);
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors };
  }

  const { firstName, lastName, email, password } = validated.data;
  const fullName = `${firstName} ${lastName}`.trim();
  const username = email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "");

  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (authError) {
    if (authError.code === "user_already_exists" || authError.status === 422) {
      return { errors: { email: ["An account with this email already exists."] } };
    }
    return { errors: { general: [authError.message ?? "Failed to create account."] } };
  }

  const userId = authData.user?.id;
  if (!userId) {
    return { errors: { general: ["Signup succeeded but no user ID was returned."] } };
  }

  const admin = createAdminClient();
  const { error: upsertError } = await admin
    .from("users")
    .upsert(
      { id: userId, full_name: fullName, username, role: "user" },
      { onConflict: "id", ignoreDuplicates: false }
    );

  if (upsertError) {
    const { data: existingUser } = await admin.from("users").select("id").eq("id", userId).single();
    if (!existingUser) {
      await admin.auth.admin.deleteUser(userId);
      return { errors: { general: ["Account setup failed. Please try again."] } };
    }
  }

  try { await sendWelcomeEmail({ toEmail: email, toName: fullName, username }); } catch { /* non-fatal */ }

  redirect("/items");
}

// ─────────────────────────────────────────────────────────────────────────────
// LOGIN
// redirect() must NEVER be inside try/catch — Next.js uses thrown errors for
// redirects, so catch{} silently swallows them and the redirect never fires.
// ─────────────────────────────────────────────────────────────────────────────
export async function LoginAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const email      = formData.get("email")      as string;
  const password   = formData.get("password")   as string;
  const redirectTo = formData.get("redirectTo") as string | null;

  const validated = LoginFormSchema.safeParse({ email, password });
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors };
  }

  const supabase = await createClient();

  // Sign out any existing session first — prevents stale session from a
  // previously logged-in user interfering with the new login
  await supabase.auth.signOut();

  const { data: signInData, error } = await supabase.auth.signInWithPassword({
    email:    validated.data.email,
    password: validated.data.password,
  });

  if (error) {
    if (error.code === "invalid_credentials" || error.message?.toLowerCase().includes("invalid")) {
      return { errors: { general: ["Incorrect email or password."] } };
    }
    return { errors: { general: [error.message ?? "Login failed. Please try again."] } };
  }

  // Use signInData.user directly — no extra getUser() call needed
  const userId    = signInData.user?.id;
  const userEmail = signInData.user?.email ?? validated.data.email;

  if (userId) {
    const admin = createAdminClient();

    const { data: userRow } = await admin
      .from("users")
      .select("role")
      .eq("id", userId)
      .single();

    if (userRow?.role === "charity") {
      const { data: charity } = await admin
        .from("charities")
        .select("status, is_active")
        .eq("email", userEmail)
        .single();

      if (charity?.status === "ACTIVE" && charity?.is_active) {
        redirect("/charity/dashboard");
      }
      if (charity?.status === "FROZEN" || (charity?.status === "ACTIVE" && !charity?.is_active)) {
        redirect("/charity/pending?reason=frozen");
      }
      redirect("/charity/pending");
    }
  }

  redirect(redirectTo && redirectTo !== "/" ? redirectTo : "/items");
}

// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE OAUTH
// ─────────────────────────────────────────────────────────────────────────────
export async function signInWithGoogle(): Promise<void> {
  const supabase    = await createClient();
  const headersList = await headers();
  const origin      = headersList.get("origin") ??
                      process.env.NEXT_PUBLIC_SITE_URL ??
                      "http://localhost:3000";

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
      queryParams: { access_type: "offline", prompt: "consent" },
    },
  });

  if (error) throw new Error(error.message);
  if (data.url) redirect(data.url);
}

