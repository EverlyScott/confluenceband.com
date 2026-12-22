import PocketBase, { ClientResponseError } from "pocketbase";
import { randomBytes } from "node:crypto";
import { env } from "@/config/env";
import { auth, currentUser } from "@clerk/nextjs/server";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  const { userId } = await auth();

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers });
  }

  const clerkUser = await currentUser();
  const email = clerkUser?.primaryEmailAddress?.emailAddress;

  if (clerkUser?.id !== userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers });
  }

  if (!email) {
    return Response.json(
      {
        error:
          "Your Clerk account needs an email address to access management.",
      },
      { status: 403, headers },
    );
  }

  const pb = new PocketBase(env.NEXT_PUBLIC_POCKETBASE_URL);

  try {
    await pb
      .collection("_superusers")
      .authWithPassword(
        env.POCKETBASE_SERVER_EMAIL,
        env.POCKETBASE_SERVER_PASSWORD,
      );

    let user;

    try {
      user = await pb
        .collection("users")
        .getFirstListItem(`clerkId="${userId}"`);
    } catch (error) {
      if (!(error instanceof ClientResponseError) || error.status !== 404) {
        throw error;
      }

      const password = randomBytes(32).toString("base64url");
      user = await pb.collection("users").create({
        clerkId: userId,
        clerkEmail: email,
        verified: true,
        role: "unassigned",
        password,
        passwordConfirm: password,
      });
    }

    if (user.clerkEmail !== email) {
      user = await pb
        .collection("users")
        .update(user.id, { clerkEmail: email });
    }

    const impersonated = await pb.collection("users").impersonate(user.id, 3600);
    const authRecord = impersonated.authStore.record;
    const token = impersonated.authStore.token;
    if (!authRecord || !token) {
      throw new Error("PocketBase did not return an impersonated user session.");
    }

    const role = authRecord.role;
    if (role !== "owner" && role !== "director" && role !== "unassigned") {
      throw new Error("PocketBase returned an unsupported management role.");
    }

    return Response.json(
      {
        token,
        user: {
          id: authRecord.id,
          collectionId: authRecord.collectionId,
          collectionName: authRecord.collectionName,
          clerkId: authRecord.clerkId,
          role,
        },
      },
      { headers },
    );
  } catch (error) {
    console.error("PocketBase management authentication failed:", error);
    return Response.json(
      { error: "Could not establish your PocketBase session." },
      { status: 502, headers },
    );
  }
}

export interface IPBAuth {
  token: string;
  user: {
    id: string;
    collectionId: string;
    collectionName: string;
    clerkId: string;
    role: "owner" | "director" | "unassigned";
  };
}
