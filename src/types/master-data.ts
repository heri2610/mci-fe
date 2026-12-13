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

export interface LookupOption {
  id: number;
  code: string;
  name: string;
}

export interface DeviceLog {
  id: number;
  deviceId: number;
  deviceSn: string;
  content: string;
  timestamp: string;
  returnValue: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeviceAttendanceLog {
  id: number;
  pin: string;
  attTime: string;
  attStatus: number;
  verify: number;
  workCode: string | null;
  maskFlag: number;
  temperature: number | null;
  device: {
    id: number;
    deviceSn: string;
    deviceName: string | null;
    area: DeviceArea | null;
  } | null;
  employee: {
    id: number;
    employeeId: string;
    name: string | null;
    nik: string | null;
  } | null;
}

export type SunfishAttendanceStatus = "UNSENT" | "PENDING" | "PROCESSING" | "SENDED" | "FAILED" | "ALL";
export type SunfishQueueStatus = "PENDING" | "PROCESSING" | "SENDED";

export interface SunfishAttempt {
  id: number;
  attemptNo: number;
  isSuccess: boolean;
  transactionId: string | null;
  sunfishId: string | null;
  parentStatus: string | null;
  parentResult: string | null;
  detailStatus: string | null;
  message: string | null;
  detail: Record<string, unknown> | null;
  createdAt: string;
}

export interface SunfishAttendance {
  id: number;
  pin: string;
  attTime: string;
  attStatus: number;
  verify: number;
  workCode: string | null;
  device: {
    id: number;
    deviceSn: string;
    deviceName: string | null;
    area: DeviceArea | null;
  } | null;
  employee: {
    id: number;
    employeeId: string;
    nik: string | null;
    name: string | null;
    department?: { id: number; code: string; name: string } | null;
  } | null;
  sunfish: {
    queueStatus: SunfishQueueStatus | "UNSENT";
    lastStatusSunfish: string | null;
    lastAttempt: SunfishAttempt | null;
    lastStatusSuccessSunfish: SunfishAttempt | null;
  };
}

export interface SunfishQueueItem {
  id: number;
  attendanceId: number;
  status: SunfishQueueStatus;
  attempts: number;
  availableAt: string;
  lastAttemptAt: string | null;
  lastSunfishAttempt: SunfishAttempt | null;
  attendance: {
    id: number;
    pin: string;
    attTime: string;
    attStatus: number;
    verify: number;
    workCode: string | null;
    device: { id: number; deviceSn: string; deviceName: string | null } | null;
    employee: { id: number; employeeId: string; nik: string | null; name: string | null } | null;
  } | null;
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
