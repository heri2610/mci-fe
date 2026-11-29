export type UserRole = "superadmin" | "admin_area";

export interface Area {
  id: number;
  code: string;
  name: string;
  description?: string | null;
}

export interface User {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  isActive: boolean;
  hasGlobalAccess: boolean;
  areas: Area[];
}
