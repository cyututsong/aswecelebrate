import Link from "next/link";
import { MdDashboard } from "react-icons/md";
import { GrAnalytics } from "react-icons/gr";
import { RiServiceBellLine } from "react-icons/ri";
import { AiOutlineMessage } from "react-icons/ai";
import { ImQuotesLeft } from "react-icons/im";
import { PiGearBold } from "react-icons/pi";
import { BiSupport } from "react-icons/bi";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
            href="/analytics"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <GrAnalytics className="mr-2 inline-block text-lg" />
            Analytics
          </Link>

          <Link
            href="/listing"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <RiServiceBellLine className="mr-2 inline-block text-lg" />
            My Listings
          </Link>

          <Link
            href="/inquiry"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <ImQuotesLeft className="mr-2 inline-block text-lg" />
            Inquiries
          </Link>

          <Link
            href="/reviews"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <AiOutlineMessage className="mr-2 inline-block text-lg" />
            Reviews
          </Link>

          <p className="mt-5 mb-2 text-xs font-semibold uppercase tracking-widest text-white/40">
            Account
          </p>

          <Link
            href="/settings"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <PiGearBold className="mr-2 inline-block text-lg" />
            Settings
          </Link>

          <Link
            href="/settings"
            className="rounded-lg px-4 py-3 text-sm text-white/60"
          >
            <BiSupport className="mr-2 inline-block text-lg" />
            Support
          </Link>
        </nav>

        <div className="mt-auto hidden border-t border-white/10 pt-5 lg:block">
          <p className="text-xs text-white/40">AsWeCelebrate Dashboard</p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-h-screen w-full p-5 sm:p-8 lg:ml-[260px] lg:p-10">
        {children}
      </main>
    </div>
  );
}
