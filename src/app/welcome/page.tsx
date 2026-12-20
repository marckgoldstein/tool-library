import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { communities } from "@/db/schema";
import { FormValidation } from "@/components/form-validation";
import { JOIN_NOTICES } from "@/content/notices";
import { coopCommunityId } from "@/server/coop/welcome";
import { GENERAL_AREA_MAX } from "@/server/invitations/service";
import { JoinForm } from "../join/[token]/join-form";
import { welcomeAction } from "./actions";

export const metadata: Metadata = { title: "Welcome", robots: { index: false } };
export const dynamic = "force-dynamic";

/** D38: first visit after signing in through the co-op portal. */
export default async function WelcomePage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (!session.user.needsWelcome) redirect("/");
  const [community] = await db
    .select({ name: communities.name })
    .from(communities)
    .where(eq(communities.id, await coopCommunityId()));

  return (
    <>
      <h1 id="join-heading">Welcome to {community?.name ?? "the Tool Library"}</h1>
      <p className="lead">
        You&apos;re signed in with your co-op membership. Members lend each other tools and gear: no fees, no deposits,
        and owners approve every loan.
      </p>
      <p>Set up your profile and read the notices below to finish joining.</p>
      <FormValidation />
      <JoinForm
        action={welcomeAction}
        submitLabel="Finish joining"
        suggestedName={session.user.name ?? ""}
        notices={JOIN_NOTICES}
        generalAreaMax={GENERAL_AREA_MAX}
      />
    </>
  );
}
