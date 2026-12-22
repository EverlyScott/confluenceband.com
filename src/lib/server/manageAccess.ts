import "server-only";
import PocketBase from "pocketbase";
import { auth } from "@clerk/nextjs/server";
import { env } from "@/config/env";

export async function getManageAccess() {
  const { userId } = await auth();
  if (!userId) return null;

  const pb = new PocketBase(env.NEXT_PUBLIC_POCKETBASE_URL);
  await pb
    .collection("_superusers")
    .authWithPassword(
      env.POCKETBASE_SERVER_EMAIL,
      env.POCKETBASE_SERVER_PASSWORD,
    );

  const user = await pb
    .collection("users")
    .getFirstListItem(`clerkId="${userId}"`);

  return { pb, user };
}
