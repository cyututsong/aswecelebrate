"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MdDashboard } from "react-icons/md";
import { GrAnalytics } from "react-icons/gr";
import { RiServiceBellLine } from "react-icons/ri";
import { AiOutlineMessage } from "react-icons/ai";
import { ImQuotesLeft } from "react-icons/im";
import { PiGearBold } from "react-icons/pi";
import { BiSupport } from "react-icons/bi";

export default function DashboardNavigation() {
  const pathname = usePathname();

  const getNavClass = (href: string) => {
    const isActive =
      href === "/dashboard"
        ? pathname === href
        : pathname === href || pathname.startsWith(`${href}/`);

    return `rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
      isActive
        ? "bg-[#d9541e] text-white"
        : "text-white/60 hover:bg-white/10 hover:text-white"
    }`;
  };

  return (
    <nav className="flex flex-col gap-2">
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/40">
        Main Menu
      </p>

      <Link href="/dashboard" className={getNavClass("/dashboard")}>
        <MdDashboard className="mr-2 inline-block text-lg" />
        Overview
      </Link>

      <Link
        href="/dashboard/analytics"
        className={getNavClass("/dashboard/analytics")}
      >
        <GrAnalytics className="mr-2 inline-block text-lg" />
        Analytics
      </Link>

      <Link
        href="/dashboard/listings"
        className={getNavClass("/dashboard/listings")}
      >
        <RiServiceBellLine className="mr-2 inline-block text-lg" />
        My Listings
      </Link>

      <Link
        href="/dashboard/inquiries"
        className={getNavClass("/dashboard/inquiries")}
      >
        <ImQuotesLeft className="mr-2 inline-block text-lg" />
        Inquiries
      </Link>

      <Link
        href="/dashboard/reviews"
        className={getNavClass("/dashboard/reviews")}
      >
        <AiOutlineMessage className="mr-2 inline-block text-lg" />
        Reviews
      </Link>

      <p className="mt-5 mb-2 text-xs font-semibold uppercase tracking-widest text-white/40">
        Account
      </p>

      <Link
        href="/dashboard/settings"
        className={getNavClass("/dashboard/settings")}
      >
        <PiGearBold className="mr-2 inline-block text-lg" />
        Settings
      </Link>

      <Link
        href="/dashboard/support"
        className={getNavClass("/dashboard/support")}
      >
        <BiSupport className="mr-2 inline-block text-lg" />
        Support
      </Link>
    </nav>
  );
}
