"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DomainError } from "@/server/errors";
import { completeWelcome } from "@/server/coop/welcome";
import { validateJoin } from "@/server/invitations/service";
import { PhotoError, processPhoto, savePhoto } from "@/server/storage/photos";
import type { JoinState } from "../join/[token]/actions";

/** D38: a co-op member finishes joining after their first portal sign-in. */
export async function welcomeAction(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");
  const values = {
    displayName: String(formData.get("displayName") ?? ""),
    generalArea: String(formData.get("generalArea") ?? ""),
    acceptedNotices: formData.get("acceptNotices") === "yes",
  };
  const timezone = String(formData.get("timezone") ?? "");
  try {
    validateJoin({ ...values, timezone }); // check the fields before storing a photo
    let photoKey: string | null = null;
    const photo = formData.get("photo");
    if (photo instanceof File && photo.size > 0) {
      const processed = await processPhoto(Buffer.from(await photo.arrayBuffer()), photo.type);
      photoKey = await savePhoto(processed, "profiles");
    }
    await completeWelcome(session.user.id, { ...values, timezone, photoKey });
  } catch (e) {
    if (e instanceof DomainError && e.code === "conflict") redirect("/");
    if (e instanceof DomainError || e instanceof PhotoError) return { status: "error", message: e.message, values };
    throw e;
  }
  redirect("/");
}
