import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { ForbiddenError, USER_ROLES, type UserRole } from "@/domain/rbac/permissions";

export interface SessionActor {
  id: string;
  username: string;
  name: string;
  role: UserRole;
}

function normalizeRole(raw: unknown): UserRole {
  if (typeof raw === "string" && (USER_ROLES as readonly string[]).includes(raw)) {
    return raw as UserRole;
  }
  return "viewer";
}

export async function getOptionalSession(): Promise<SessionActor | null> {
  const reqHeaders = await headers();
  const session = await auth.api.getSession({
    headers: reqHeaders,
  });
  if (!session?.user) {
    return null;
  }
  const u = session.user as Record<string, unknown>;
  return {
    id: session.user.id,
    username: typeof u.username === "string" ? u.username : session.user.name.toLowerCase(),
    name: session.user.name,
    role: normalizeRole(u.role),
  };
}

/**
 * Protects Server Components & Server Actions.
 * Redirects unauthenticated visitors to /login.
 * If `allowedRoles` is provided, throws ForbiddenError when role is not allowed.
 */
export async function requireAuth(allowedRoles?: readonly UserRole[]): Promise<SessionActor> {
  const actor = await getOptionalSession();
  if (!actor) {
    redirect("/login");
  }
  if (allowedRoles && !allowedRoles.includes(actor.role)) {
    throw new ForbiddenError("Bu sayfaya veya işleme erişim yetkiniz yok.");
  }
  return actor;
}
