import { ClientResponseError } from "pocketbase";
import { getManageAccess } from "@/lib/server/manageAccess";

const roles = ["owner", "director", "unassigned"] as const;
type Role = (typeof roles)[number];

export async function GET() {
  try {
    const access = await getManageAccess();
    if (!access) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (access.user.role !== "owner") {
      return Response.json(
        { error: "Owner access required." },
        { status: 403 },
      );
    }

    const users = await access.pb.collection("users").getFullList({
      sort: "+clerkEmail",
    });

    return Response.json(
      users.map(({ id, email, clerkEmail, role }) => ({
        id,
        email,
        clerkEmail,
        role,
      })),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not load management users:", error);
    return Response.json(
      { error: "Could not load management users." },
      { status: 502 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const access = await getManageAccess();
    if (!access) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (access.user.role !== "owner") {
      return Response.json(
        { error: "Owner access required." },
        { status: 403 },
      );
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return Response.json(
        { error: "The request body must be valid JSON." },
        { status: 400 },
      );
    }
    if (
      !payload ||
      typeof payload !== "object" ||
      !("id" in payload) ||
      !("role" in payload) ||
      typeof payload.id !== "string" ||
      typeof payload.role !== "string" ||
      !roles.includes(payload.role as Role)
    ) {
      return Response.json(
        { error: "Provide a user id and a valid role." },
        { status: 400 },
      );
    }

    const users = access.pb.collection("users");
    const target = await users.getOne(payload.id);
    const role = payload.role as Role;

    if (
      target.role === "owner" &&
      role !== "owner" &&
      (await users.getFullList({ filter: 'role = "owner"' })).length <= 1
    ) {
      return Response.json(
        { error: "The last owner cannot be demoted." },
        { status: 409 },
      );
    }

    const updated = await users.update(target.id, { role });
    return Response.json({
      id: updated.id,
      email: updated.email,
      clerkEmail: updated.clerkEmail,
      role: updated.role,
    });
  } catch (error) {
    if (error instanceof ClientResponseError && error.status === 404) {
      return Response.json({ error: "User not found." }, { status: 404 });
    }
    console.error("Could not update management user:", error);
    return Response.json(
      { error: "Could not update the management role." },
      { status: 502 },
    );
  }
}
