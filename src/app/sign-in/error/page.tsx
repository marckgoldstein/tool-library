import type { Metadata } from "next";
import Link from "next/link";
import { coopPortal } from "@/auth";

export const metadata: Metadata = { title: "Sign-in problem" };

export default async function SignInErrorPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (coopPortal) {
    // D38: signing in through the co-op portal. AccessDenied means this group removed them.
    return (
      <>
        <h1>We couldn&apos;t sign you in</h1>
        <p>
          {error === "AccessDenied"
            ? "Your co-op membership is fine, but this account was removed from the Tool Library group. Ask the admin if you think that's a mistake."
            : "Something went wrong on the way back from the co-op sign-in. Try again."}
        </p>
        <p>
          <Link className="button" href="/sign-in">
            Try again
          </Link>
        </p>
      </>
    );
  }
  const expired = error === "Verification";
  return (
    <>
      <h1>{expired ? "That link has expired or was already used" : "We couldn't sign you in"}</h1>
      <p>
        {expired
          ? "Sign-in links work once and expire after 15 minutes. Request a new one."
          : "Only invited members can sign in. If you think this is a mistake, ask the person who invited you."}
      </p>
      <p>
        <Link className="button" href="/sign-in">
          Get a new link
        </Link>
      </p>
    </>
  );
}
