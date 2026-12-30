# Employee Directory (React + Node.js REST API + SQLite)

Full-stack employee management app with a React form connected to a Node.js/Express REST API backed by a local SQLite database.

## Stack

- **Frontend:** React 19 + Vite (`frontend/`)
- **Backend:** Node.js + Express 5 REST API (`backend/`)
- **Database:** SQLite via Node.js built-in `node:sqlite` (`backend/data/employees.db`, created automatically on startup using `backend/schema.sql`)

> **Requirement:** Node.js `v22.5+` (verified with `v22.23.5`). No separate SQL server install required.

## Project Structure

```text
d:\cc lab\
├── backend\
│   ├── db.js          # SQLite connection & schema initialization
│   ├── schema.sql     # SQL table definition (employees)
│   ├── server.js      # Express REST API server & validation
│   ├── .env.example   # Optional PORT and DB_PATH settings
│   └── package.json
└── frontend\
    ├── src\
    │   ├── api.js                       # Fetch wrapper for REST API calls
    │   ├── App.jsx                      # Layout, stats, status indicator, toasts
    │   ├── components\
    │   │   ├── EmployeeForm.jsx         # Add / Edit employee form with validation
    │   │   └── EmployeeTable.jsx        # Search, filter, edit, delete table
    │   ├── index.css
    │   └── main.jsx
    ├── vite.config.js                   # Proxies /api -> http://localhost:5000
    └── package.json
```

## How to Run

Open **two terminals**:

### 1. Start the Node.js API server (Terminal 1)

```powershell
cd "d:\cc lab\backend"
npm install
npm start
```

The API starts at `http://localhost:5000` and creates `backend/data/employees.db` automatically.

### 2. Start the React frontend (Terminal 2)

```powershell
cd "d:\cc lab\frontend"
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

## REST API Endpoints

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| `GET` | `/api/health` | Check server & SQLite connection status |
| `GET` | `/api/employees` | List employees (supports `?search=` & `?department=`) |
| `GET` | `/api/employees/:id` | Get a single employee by ID |
| `POST` | `/api/employees` | Create a new employee (`201 Created`) |
| `PUT` | `/api/employees/:id` | Update an existing employee |
| `DELETE` | `/api/employees/:id` | Delete an employee |

### Example `POST /api/employees` JSON Body

```json
{
  "full_name": "Aarav Sharma",
  "email": "aarav.sharma@example.com",
  "phone": "+1 555 234 5678",
  "department": "Engineering",
  "role": "Software Engineer",
  "salary": 75000,
  "join_date": "2026-01-15"
}
```
