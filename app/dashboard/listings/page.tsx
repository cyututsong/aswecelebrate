import React from "react";
import Link from "next/link";

export default function Listings() {
  return (
    <>
      <h2>Hello, Listings!</h2>
      <Link
        href="/dashboard/listings/new"
        className="text-blue-500 hover:underline"
      >
        Create New Listing
      </Link>
    </>
  );
}
