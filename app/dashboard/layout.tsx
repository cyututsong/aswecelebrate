import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import DashboardShell from "@/components/dashboard/dashboard-shell";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login?next=/dashboard");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const displayName = profile?.display_name?.trim() || "User";
  const email = user.email || "Email unavailable";
  const avatarUrl = profile?.avatar_url || null;

  return (
    <DashboardShell
      displayName={displayName}
      email={email}
      avatarUrl={avatarUrl}
    >
      {children}
    </DashboardShell>
  );
}
