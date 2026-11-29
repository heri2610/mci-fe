import { Area, User, UserRole } from "./auth";

export type { Area, User, UserRole };

export interface Department {
  id: number;
  code: string;
  name: string;
}

export type DevicePrivilege = "0" | "2" | "6" | "10" | "14";

export interface Employee {
  id: number;
  employeeId: string;
  name: string | null;
  devProfilePicture: string | null;
  devPrivilege: DevicePrivilege;
  nik: string | null;
  department: Department | null;
  areas: Area[];
}

export interface Pagination {
  page: number;
  limit?: number;
  pageSize?: number;
  total: number;
  totalPages: number;
}

export interface ListResponse<T> {
  success: true;
  data: {
    items: T[];
    pagination: Pagination;
  };
}
