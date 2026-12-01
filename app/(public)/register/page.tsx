"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setSuccessMessage(
        "Registration received! Please check your email for the confirmation link.",
      );
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMessage("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/dashboard")}`,
        },
      });

      if (error) {
        setErrorMessage("Unable to register with Google. Please try again.");
        setLoading(false);
      }
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3eee3] px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[28px] bg-white shadow-[0_20px_70px_rgba(17,17,17,0.08)] lg:min-h-[760px] lg:grid-cols-2">
        {/* LEFT BRAND PANEL */}
        <section className="relative flex min-h-[350px] flex-col justify-between overflow-hidden bg-[#f3eee3] p-8 sm:p-12 lg:min-h-[760px] lg:p-14">
          {/* Decorative elements */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-[#d9541e]/15" />
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full border border-[#d9541e]/15" />
          <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-[#d9541e]/[0.04] blur-2xl" />

          {/* Brand */}
          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111111] text-lg text-white">
                <span className="font-heading">A</span>
              </span>

              <span className="font-heading text-xl font-bold tracking-tight text-[#111111]">
                AsWeCelebrate
              </span>
            </Link>
          </div>

          {/* Main message */}
          <div className="relative z-10 my-12 max-w-md">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-[#d9541e]">
              Your celebration begins here
            </p>

            <h1 className="font-heading text-4xl font-semibold leading-[1.2] tracking-tight text-[#111111] sm:text-5xl lg:text-[52px]">
              Let&apos;s make something{" "}
              <span className="font-accent font-normal text-[#d9541e]">
                unforgettable.
              </span>
            </h1>

            <p className="mt-6 max-w-sm text-base leading-7 text-[#66615a]">
              Join our community and discover the venues, vendors, and
              professionals who can bring your special day to life.
            </p>
          </div>

          {/* Bottom message */}
          <div className="relative z-10">
            <div className="mb-5 h-px w-full bg-[#111111]/10" />

            <p className="font-accent text-lg text-[#d9541e]">
              Every great celebration starts somewhere.
            </p>

            <p className="mt-2 text-xs text-[#777168]">
              Your celebration. Your story. Your people.
            </p>
          </div>
        </section>

        {/* RIGHT REGISTER PANEL */}
        <section className="flex items-center justify-center bg-white px-7 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#d9541e]">
                Join AsWeCelebrate
              </p>

              <h2 className="font-heading text-2xl font-semibold tracking-tight text-[#111111] sm:text-3xl">
                Create your account
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#777777]">
                Start building your wedding vendor presence and connect with
                couples planning their special day.
              </p>
            </div>

            {/* Error message */}
            {errorMessage && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {errorMessage}
              </div>
            )}

            {/* Success message */}
            {successMessage && (
              <div
                role="status"
                className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-800"
              >
                <p className="mb-1 font-bold">Registration successful!</p>
                {successMessage}
              </div>
            )}

            {/* Registration form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-2 block text-sm font-semibold text-[#111111]"
                >
                  Full name
                </label>

                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-lg border border-[#e5dfd3] bg-white px-4 py-3 text-sm text-[#111111] outline-none transition placeholder:text-[#aaa49b] focus:border-[#d9541e] focus:ring-2 focus:ring-[#d9541e]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-[#111111]"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-lg border border-[#e5dfd3] bg-white px-4 py-3 text-sm text-[#111111] outline-none transition placeholder:text-[#aaa49b] focus:border-[#d9541e] focus:ring-2 focus:ring-[#d9541e]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-[#111111]"
                >
                  Password
                </label>

                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-lg border border-[#e5dfd3] bg-white px-4 py-3 text-sm text-[#111111] outline-none transition placeholder:text-[#aaa49b] focus:border-[#d9541e] focus:ring-2 focus:ring-[#d9541e]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold text-[#111111]"
                >
                  Confirm password
                </label>

                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-lg border border-[#e5dfd3] bg-white px-4 py-3 text-sm text-[#111111] outline-none transition placeholder:text-[#aaa49b] focus:border-[#d9541e] focus:ring-2 focus:ring-[#d9541e]/10"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#d9541e] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#bd4619] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#e9e5de]" />
              <span className="text-xs text-[#999999]">OR CONTINUE WITH</span>
              <div className="h-px flex-1 bg-[#e9e5de]" />
            </div>

            {/* Google registration */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#e5dfd3] bg-white px-5 py-3 text-sm font-semibold text-[#333333] transition hover:bg-[#faf8f3] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                  transform="translate(0 4)"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.9 46.98 31.8 46.98 24.55Z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z"
                  transform="translate(0 4)"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                />
              </svg>

              {loading ? "Connecting to Google..." : "Continue with Google"}
            </button>

            {/* Login link */}
            <p className="mt-7 text-center text-sm text-[#777777]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-[#d9541e] transition hover:text-[#bd4619]"
              >
                Sign in
              </Link>
            </p>

            <p className="mt-8 text-center text-xs text-[#aaa49b]">
              By creating an account, you agree to our terms and privacy policy.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
