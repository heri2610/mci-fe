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

export interface DeviceArea {
  id: number;
  code: string;
  name: string;
}

export interface Device {
  id: number;
  deviceName: string | null;
  deviceSn: string;
  deviceIp: string | null;
  isRegistered: boolean;
  isAttendance: boolean;
  heartbeat: number;
  lastHeartbeat: string | null;
  timezone: string;
  firmwareVersion: string | null;
  totalEnrolledUser: number;
  totalEnrolledFingerprint: number;
  totalAttendanceRecord: number;
  totalEnrolledFace: number;
  area: DeviceArea | null;
}

export type DeviceCommandStatus = "UNEXECUTED" | "EXECUTING" | "DONE" | "FAILED";

export interface DeviceCommand {
  id: number;
  deviceId: number;
  deviceSn: string;
  cmd: string;
  status: DeviceCommandStatus;
  reply: string | null;
  createdAt: string;
  updatedAt: string;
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
