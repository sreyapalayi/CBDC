# CBDC — Central Bank Digital Currency (demo)

This is a demo web app with a User portal and an Admin portal.

- Backend: Node.js + Express + SQLite (better-sqlite3)
- Frontend: React (Vite) + Tailwind CSS

## Prerequisites
- Node.js 18+

## Setup (Windows PowerShell)

```powershell
cd "D:\New folder"

# 1) Install backend deps and seed data
cd server
npm install
npm run seed
npm start
# API runs at http://localhost:4000

# 2) Install frontend deps and run dev server (new terminal)
cd "..\client"
npm install
npm run dev
# UI opens at http://localhost:5173
```

## Demo Logins
- User Aadhaar (mock): 8000 0000 0001 (and ...0002 to ...0006)
  - OTP: 000000
- Admin: username `admin_demo`, password `Admin@1234`

## API Summary
- POST `/api/auth/request-otp` { aadhaar }
- POST `/api/auth/verify-otp` { aadhaar, otp } -> { token, user }
- GET `/api/users/:aadhaar` (user token for same aadhaar, or admin token)
- GET `/api/users/:aadhaar/transactions` (paginated, auth as above)
- POST `/api/tx/send` { fromAadhaar, toAadhaar, amount, note } (user token)
- GET `/api/schemes`
- POST `/api/admin/schemes` (admin)
- PUT `/api/admin/schemes/:id` (admin)
- POST `/api/admin/schemes/:id/assign` { aadhaars: [] } (admin)
- POST `/api/admin/payments/run` { schemeId } (admin)

## Notes
- OTP is mocked: any requested OTP can be verified by entering `000000`.
- SQLite db file: `server/cbdc_demo.sqlite`.
- For demo only; not for production use.


