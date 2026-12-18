import type { UserRole } from "@/types/auth.types";

export function isUserRole(value: string | undefined): value is UserRole {
  return value === "student" || value === "parent" || value === "teacher" || value === "admin";
}

export function roleHome(role: UserRole): "/student" | "/parent" | "/teacher" | "/admin" {
  switch (role) {
    case "parent": return "/parent";
    case "teacher": return "/teacher";
    case "admin": return "/admin";
    case "student": return "/student";
  }
}

export function roleLabel(role: UserRole): string {
  switch (role) {
    case "student": return "Студент";
    case "parent": return "Ата-эне";
    case "teacher": return "Мугалим";
    case "admin": return "Админ";
  }
}
