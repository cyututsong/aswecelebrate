import Link from "next/link";
import { MdDashboard } from "react-icons/md";
import { GrAnalytics } from "react-icons/gr";
import { RiServiceBellLine } from "react-icons/ri";
import { AiOutlineMessage } from "react-icons/ai";
import { ImQuotesLeft } from "react-icons/im";
import { PiGearBold } from "react-icons/pi";
import { BiSupport } from "react-icons/bi";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/auth/logout-button";
import { redirect } from "next/navigation";
import { error } from "console";
import Images from "next/image";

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
  const email = user?.email || "Email unavailable";
  const avatarUrl = profile?.avatar_url || null;

  return (
    <div className="min-h-screen bg-[#f3eee3] lg:flex">
      {/* SIDEBAR */}
      <aside className="flex w-full flex-col bg-[#111111] p-5 text-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-[260px] lg:p-6">
        {/* BRAND */}
        <Link href="/dashboard" className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d9541e]">
            <span className="font-heading text-xl font-bold">A</span>
          </div>

          <span className="font-heading text-lg font-bold">AsWeCelebrate</span>
        </Link>

        {/* NAVIGATION */}
        <nav className="flex flex-col gap-2">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/40">
            Main Menu
          </p>

          <Link
            href="/dashboard"
            className="rounded-lg bg-[#d9541e] px-4 py-3 text-sm font-semibold text-white"
          >
            <MdDashboard className="mr-2 inline-block text-lg" />
            Overview
          </Link>

          <Link
            href="/dashboard/analytics"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <GrAnalytics className="mr-2 inline-block text-lg" />
            Analytics
          </Link>

          <Link
            href="/dashboard/listings"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <RiServiceBellLine className="mr-2 inline-block text-lg" />
            My Listings
          </Link>

          <Link
            href="/dashboard/inquiries"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <ImQuotesLeft className="mr-2 inline-block text-lg" />
            Inquiries
          </Link>

          <Link
            href="/dashboard/reviews"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <AiOutlineMessage className="mr-2 inline-block text-lg" />
            Reviews
          </Link>

          <p className="mt-5 mb-2 text-xs font-semibold uppercase tracking-widest text-white/40">
            Account
          </p>

          <Link
            href="/dashboard/settings"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <PiGearBold className="mr-2 inline-block text-lg" />
            Settings
          </Link>

          <Link
            href="/dashboard/support"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <BiSupport className="mr-2 inline-block text-lg" />
            Support
          </Link>
        </nav>

        <div className="mt-auto hidden border-t border-white/10 pt-5 lg:block">
          <LogoutButton />
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-h-screen w-full p-5 sm:p-8 lg:ml-[260px] lg:p-10 bg-[#ffffff]">
        {/* GLOBAL PAGE HEADER */}
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="mt-2 font-heading text-xl font-semibold text-[#111111]">
              Welcome back, {displayName.split(" ")[0]}!
            </h3>

            <p className="mt-2 text-sm text-[#777777]">
              Track key metrics, manage your listings, and respond to inquiries
              all in one place.
            </p>
          </div>

          <div className="flex flex-row gap-4">
            <div className="flex">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ffffff]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="User Avatar"
                    width={50}
                    height={50}
                    className="rounded-full object-cover"
                  />
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="50"
                    height="50"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#d9541e"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="8" r="5" />
                    <path d="M20 21a8 8 0 0 0-16 0" />
                  </svg>
                )}
              </div>
            </div>
            <div className="flex flex-col">
              <h5 className="text-xl font-bold text-[#111111]">
                {displayName}
              </h5>
              <p className="text-xs text-white/40">{email}</p>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        {children}
      </main>
    </div>
  );
}
