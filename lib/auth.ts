import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import type { Profile } from "@/types/database";

export interface AdminSession {
  userId: string;
  email: string;
  profile: Profile;
}

/**
 * Checks whether the current request has an authenticated admin user.
 * Returns null if unauthenticated or not an admin.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, role, coins_balance, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "admin") {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    profile: profile as Profile,
  };
}

/**
 * Server Component / Server Action guard for admin pages.
 */
export async function requireAdminPage(): Promise<AdminSession> {
  await io();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, role, coins_balance, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin") {
    redirect("/");
  }

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    profile: profile as Profile,
  };
}
