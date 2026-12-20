"use client";

import { Mail } from "lucide-react";

interface EmailVerificationGateProps {
  /** Email address the verification was sent to. */
  email?: string;
  /** Called when the user requests a resend. */
  onResend?: () => void;
}

/**
 * Renders a full-page verification prompt when a user has not yet confirmed
 * their email address. Children are only shown once the gate is bypassed;
 * when used as a standalone gate the caller controls routing away from it.
 */
export default function EmailVerificationGate({
  email,
  onResend,
}: EmailVerificationGateProps) {
  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0A] px-4 text-center"
      aria-labelledby="verify-heading"
    >
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#1A1A1A]">
        <Mail className="h-8 w-8 text-[#D2045B]" aria-hidden="true" />
      </div>

      <h1
        id="verify-heading"
        className="mb-2 text-2xl font-semibold text-white"
      >
        Verify your email
      </h1>

      <p className="mb-1 max-w-sm text-sm text-[#A3A3A3]">
        We sent a verification link to
      </p>
      {email && (
        <p className="mb-6 max-w-sm text-sm font-medium text-white">{email}</p>
      )}
      <p className="mb-8 max-w-sm text-sm text-[#A3A3A3]">
        Click the link in that email to continue. Check your spam folder if you
        don&apos;t see it.
      </p>

      {onResend && (
        <button
          type="button"
          onClick={onResend}
          className="rounded-full border border-[#2E2E2E] bg-[#111111] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#885FA8]"
        >
          Resend verification email
        </button>
      )}
    </main>
  );
}
