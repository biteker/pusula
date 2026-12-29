import { describe, expect, it } from "vitest";
import {
  assertPermission,
  canModifyMockExam,
  canPerform,
  canSeeCoachPrivateNotes,
  ForbiddenError,
  type PermissionAction,
} from "./permissions";

describe("RBAC Matrix & Privacy Rules", () => {
  it("keeps viewer (Anne) strictly read-only across every mutating action", () => {
    const mutatingActions: PermissionAction[] = [
      "settings:manage",
      "curriculum:manage",
      "private_coach_notes:read_write",
      "resources:manage",
      "tasks:manage",
      "tasks:complete_or_move",
      "questions:create",
      "questions:solve_and_schedule",
      "questions:retry_attempt",
      "sessions:manage",
      "exams:create",
    ];
    for (const action of mutatingActions) {
      expect(canPerform("viewer", action)).toBe(false);
      expect(() => assertPermission("viewer", action)).toThrow(ForbiddenError);
    }

    // Read actions allowed for viewer
    expect(canPerform("viewer", "curriculum:read")).toBe(true);
    expect(canPerform("viewer", "tasks:read")).toBe(true);
    expect(canPerform("viewer", "questions:read")).toBe(true);
    expect(canPerform("viewer", "sessions:read_shared")).toBe(true);
    expect(canPerform("viewer", "exams:read")).toBe(true);
  });

  it("restricts coach private notes strictly to coach (Baba)", () => {
    expect(canSeeCoachPrivateNotes("coach")).toBe(true);
    expect(canSeeCoachPrivateNotes("student")).toBe(false);
    expect(canSeeCoachPrivateNotes("viewer")).toBe(false);
  });

  it("allows student (Kızım) to complete/move tasks, upload questions, retry mistakes, and create exams, but not manage curriculum or settings", () => {
    expect(canPerform("student", "tasks:complete_or_move")).toBe(true);
    expect(canPerform("student", "questions:create")).toBe(true);
    expect(canPerform("student", "questions:retry_attempt")).toBe(true);
    expect(canPerform("student", "exams:create")).toBe(true);

    expect(canPerform("student", "settings:manage")).toBe(false);
    expect(canPerform("student", "curriculum:manage")).toBe(false);
    expect(canPerform("student", "tasks:manage")).toBe(false);
    expect(canPerform("student", "questions:solve_and_schedule")).toBe(false);
    expect(canPerform("student", "sessions:manage")).toBe(false);
  });

  it("enforces mock exam ownership for student edits while giving coach full access and viewer none", () => {
    expect(canModifyMockExam({ id: "u-coach", role: "coach" }, "u-student")).toBe(true);
    expect(canModifyMockExam({ id: "u-student", role: "student" }, "u-student")).toBe(true);
    expect(canModifyMockExam({ id: "u-student", role: "student" }, "u-coach")).toBe(false);
    expect(canModifyMockExam({ id: "u-viewer", role: "viewer" }, "u-viewer")).toBe(false);
  });
});
