# Luma Human Capital Platform

Frontend Next.js App Router untuk dashboard authenticated dan master data fase 2.

## Getting Started

Salin `.env.example` menjadi `.env.local` bila API tidak berjalan pada URL default, lalu jalankan:

```bash
yarn dev
```

Navigation menyesuaikan role:

- `superadmin`: Dashboard, Areas, Users, Departments, Employees, Devices, Attendance log, dan Sunfish attendance.
- `admin_area`: Dashboard, Areas read-only, Employees/Devices/Attendance log dalam area scope, dan Sunfish attendance untuk area assignment-nya.

Device detail menyediakan raw device log dan route Device attendance. Halaman Attendance log menampilkan data kehadiran dari database dengan filter area, karyawan, dan rentang tanggal; Sunfish attendance dapat difilter dengan kombinasi area, employee, department, status, dan rentang waktu, serta mendukung enqueue manual.

Form Employee mendukung assignment area optional dengan multiple select. Employee tanpa area tetap valid dan hanya terlihat oleh `superadmin`. Authorization tetap ditegakkan oleh backend.
