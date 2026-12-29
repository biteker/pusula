/**
 * Pure TypeScript RBAC & Privacy permission matrix for Pusula Family Edition.
 * Roles:
 *  - coach   (Baba — Matematik Öğretmeni & LGS Koçu)
 *  - student (Kızım — Öğrenci)
 *  - viewer  (Anne — Salt-okunur İzleyici)
 */

export const USER_ROLES = ["coach", "student", "viewer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  coach: "Baba (Öğretmen & Koç)",
  student: "Öğrenci",
  viewer: "İzleyici (Salt Okunur)",
};

export type PermissionAction =
  | "settings:manage"
  | "curriculum:read"
  | "curriculum:manage"
  | "private_coach_notes:read_write"
  | "resources:manage"
  | "tasks:read"
  | "tasks:manage"
  | "tasks:complete_or_move"
  | "questions:read"
  | "questions:create"
  | "questions:solve_and_schedule"
  | "questions:retry_attempt"
  | "sessions:read_shared"
  | "sessions:manage"
  | "exams:read"
  | "exams:create";

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<PermissionAction>> = {
  coach: new Set<PermissionAction>([
    "settings:manage",
    "curriculum:read",
    "curriculum:manage",
    "private_coach_notes:read_write",
    "resources:manage",
    "tasks:read",
    "tasks:manage",
    "tasks:complete_or_move",
    "questions:read",
    "questions:create",
    "questions:solve_and_schedule",
    "questions:retry_attempt",
    "sessions:read_shared",
    "sessions:manage",
    "exams:read",
    "exams:create",
  ]),
  student: new Set<PermissionAction>([
    "curriculum:read",
    "tasks:read",
    "tasks:complete_or_move",
    "questions:read",
    "questions:create",
    "questions:retry_attempt",
    "sessions:read_shared",
    "exams:read",
    "exams:create",
  ]),
  viewer: new Set<PermissionAction>([
    "curriculum:read",
    "tasks:read",
    "questions:read",
    "sessions:read_shared",
    "exams:read",
  ]),
};

export class ForbiddenError extends Error {
  public readonly statusCode = 403;
  constructor(message = "Bu işlem için yetkiniz bulunmuyor.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export function canPerform(role: UserRole, action: PermissionAction): boolean {
  return ROLE_PERMISSIONS[role]?.has(action) ?? false;
}

export function assertPermission(role: UserRole, action: PermissionAction): void {
  if (!canPerform(role, action)) {
    throw new ForbiddenError(`'${role}' rolü '${action}' işlemini gerçekleştiremez.`);
  }
}

export function canSeeCoachPrivateNotes(role: UserRole): boolean {
  return canPerform(role, "private_coach_notes:read_write");
}

export function canModifyMockExam(
  actor: { id: string; role: UserRole },
  examEnteredByUserId: string,
): boolean {
  if (actor.role === "coach") return true;
  if (actor.role === "student") return actor.id === examEnteredByUserId;
  return false;
}
