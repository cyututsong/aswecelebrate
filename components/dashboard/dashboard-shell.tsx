"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/auth/logout-button";
import DashboardNavigation from "@/components/dashboard/dashboard-navigation";

type Props = {
  children: React.ReactNode;
  displayName: string;
  email: string;
  avatarUrl: string | null;
};

export default function DashboardShell({
  children,
  displayName,
  email,
  avatarUrl,
}: Props) {
  const pathname = usePathname();

  const isNewListingPage = pathname === "/dashboard/listings/new";

  if (isNewListingPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#f3eee3] lg:flex">
      <aside className="flex w-full flex-col bg-[#111111] p-5 text-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-[260px] lg:p-6">
        <Link href="/dashboard" className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d9541e]">
            <span className="font-heading text-xl font-bold">A</span>
          </div>

          <span className="font-heading text-lg font-bold">AsWeCelebrate</span>
        </Link>

        <DashboardNavigation />

        <div className="mt-auto hidden border-t border-white/10 pt-5 lg:block">
          <LogoutButton />
        </div>
      </aside>

      <main className="min-h-screen w-full bg-white p-5 sm:p-8 lg:ml-[260px] lg:p-10">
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

          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="User Avatar"
                  width={50}
                  height={50}
                  className="h-12 w-12 rounded-full object-cover"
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

            <div className="flex flex-col">
              <h5 className="text-lg font-bold text-[#111111]">
                {displayName}
              </h5>
              <p className="text-xs text-black/45">{email}</p>
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
