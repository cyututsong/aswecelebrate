import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/auth/logout-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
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

  const { data: roleRecord, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || !roleRecord) {
    console.error("Could not load user role:", roleError?.message);
  }

  const displayName = profile?.display_name?.trim() || "User";

  const email = user.email || "Email unavailable";
  const role = roleRecord?.role ?? "Role not available";

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* ACCOUNT INFORMATIONS */}
      <section className="rounded-2xl border border-[#e5dfd3] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-4">
          <div>
            <h2 className="font-heading text-xl font-semibold text-[#111111]">
              Account Information
            </h2>

            <p className="mt-1 text-sm text-[#888888]">
              Your registered account details.
            </p>
          </div>
        </div>

        <div className="my-6 h-px bg-[#eee9e0]" />

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#999999]">
              Full Name
            </p>

            <p className="mt-2 font-medium text-[#111111]">{displayName}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#999999]">
              Email Address
            </p>

            <p className="mt-2 break-all font-medium text-[#111111]">{email}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#999999]">
              Account Role
            </p>

            <div className="mt-2">
              <span className="inline-flex rounded-full bg-[#f3eee3] px-3 py-1 text-sm font-semibold capitalize text-[#111111]">
                {role}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
