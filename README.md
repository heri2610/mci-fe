# ZK Attendance Frontend

Frontend Next.js App Router untuk dashboard authenticated dan master data fase 2.

## Getting Started

Salin `.env.example` menjadi `.env.local` bila API tidak berjalan pada URL default, lalu jalankan:

```bash
yarn dev
```

Navigation menyesuaikan role:

- `superadmin`: Dashboard, Areas, Users, Departments, Employees.
- `admin_area`: Dashboard, Areas read-only, Employees dalam area scope.

Form Employee mendukung assignment area optional dengan multiple select. Employee tanpa area tetap valid dan hanya terlihat oleh `superadmin`. Authorization tetap ditegakkan oleh backend.
