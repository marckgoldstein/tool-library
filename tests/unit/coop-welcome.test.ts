import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { db, pool } from "@/db";
import { memberships, users } from "@/db/schema";
import { completeWelcome, coopCommunityId, needsWelcome } from "@/server/coop/welcome";
import { DomainError } from "@/server/errors";
import { join, makeCommunity, makeUser, resetDb } from "../support/factories";

const profile = { displayName: "Rosa", generalArea: "Brewerytown", timezone: "America/New_York", acceptedNotices: true };

beforeEach(() => resetDb());
afterEach(() => {
  delete process.env.TOOL_LIBRARY_COMMUNITY_ID;
});
afterAll(() => pool.end());

describe("D38: co-op members join after their first portal sign-in", () => {
  it("a new co-op member finishes joining with a profile and the notices", async () => {
    const group = await makeCommunity();
    const user = await makeUser({ name: "Rosa from the portal" });
    expect(await needsWelcome(user.id)).toBe(true);

    await completeWelcome(user.id, profile);

    expect(await needsWelcome(user.id)).toBe(false);
    const [u] = await db.select().from(users).where(eq(users.id, user.id));
    expect(u).toMatchObject({ name: "Rosa", generalArea: "Brewerytown" });
    expect(u!.termsAcceptedAt).toBeInstanceOf(Date);
    const [m] = await db
      .select()
      .from(memberships)
      .where(and(eq(memberships.userId, user.id), eq(memberships.communityId, group.id)));
    expect(m?.role).toBe("member");
  });

  it("requires the notices", async () => {
    await makeCommunity();
    const user = await makeUser();
    await expect(completeWelcome(user.id, { ...profile, acceptedNotices: false })).rejects.toThrow(DomainError);
    expect(await needsWelcome(user.id)).toBe(true);
  });

  it("keeps someone the group removed out", async () => {
    const group = await makeCommunity();
    const user = await makeUser();
    await join(user.id, group.id);
    await db.update(memberships).set({ removedAt: new Date() }).where(eq(memberships.userId, user.id));
    await expect(completeWelcome(user.id, profile)).rejects.toThrow(/removed/);
  });

  it("needs to know which group when there's more than one", async () => {
    await makeCommunity();
    const second = await makeCommunity();
    await expect(coopCommunityId()).rejects.toThrow(/TOOL_LIBRARY_COMMUNITY_ID/);
    process.env.TOOL_LIBRARY_COMMUNITY_ID = second.id;
    expect(await coopCommunityId()).toBe(second.id);
  });
});
