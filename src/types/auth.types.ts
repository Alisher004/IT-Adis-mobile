export type UserRole = "student" | "parent" | "teacher" | "admin";

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
