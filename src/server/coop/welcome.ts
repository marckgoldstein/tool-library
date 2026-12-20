/**
 * Joining through the co-op portal (D38). A co-op member's first sign-in creates
 * their account here (Auth.js); this finishes it: profile, the required notices,
 * and membership of the group, in one transaction.
 */
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { communities, memberships, users } from "@/db/schema";
import { DomainError, forbidden } from "../errors";
import { validateJoin, type JoinInput } from "../invitations/service";

/**
 * The group co-op members join. Set TOOL_LIBRARY_COMMUNITY_ID when there's more
 * than one group; with exactly one, it's that one.
 */
export async function coopCommunityId(): Promise<string> {
  const configured = process.env.TOOL_LIBRARY_COMMUNITY_ID;
  if (configured) return configured;
  const rows = await db.select({ id: communities.id }).from(communities).limit(2);
  if (rows.length !== 1) throw new Error("Set TOOL_LIBRARY_COMMUNITY_ID: co-op members need one group to join.");
  return rows[0]!.id;
}

export async function needsWelcome(userId: string) {
  const [row] = await db
    .select({ communityId: memberships.communityId })
    .from(memberships)
    .where(and(eq(memberships.userId, userId), isNull(memberships.removedAt)));
  return !row;
}

export async function completeWelcome(userId: string, input: JoinInput, now = new Date()) {
  const clean = validateJoin(input);
  const communityId = await coopCommunityId();
  return db.transaction(async (tx) => {
    const [user] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
    if (!user || user.status !== "active") throw forbidden("This account can't join the group.");
    const [existing] = await tx
      .select()
      .from(memberships)
      .where(and(eq(memberships.userId, userId), eq(memberships.communityId, communityId)));
    if (existing && !existing.removedAt) throw new DomainError("conflict", "You've already joined.");
    // Someone the group removed doesn't get back in by signing in again.
    if (existing?.removedAt) throw forbidden("You were removed from this group. Ask the admin if you think that's a mistake.");
    await tx
      .update(users)
      .set({
        name: clean.displayName,
        generalArea: clean.generalArea,
        timezone: clean.timezone,
        termsAcceptedAt: now,
        ...(input.photoKey ? { image: input.photoKey } : {}),
      })
      .where(eq(users.id, userId));
    await tx.insert(memberships).values({ userId, communityId, role: "member" });
  });
}
