# Employee Management System

A full-stack employee management application built with ASP.NET Core 9 and React 19. The system supports two distinct user roles — Admin and Employee — each with their own authentication flow, dashboard, and set of permissions.

---

## Overview

The application was built to demonstrate a real-world workflow where an administrator pre-registers employees by adding their details, and employees then self-register using their work email. The system enforces this order through backend validation, ensuring no unauthorized account creation is possible.

---

## Tech Stack

### Backend
- ASP.NET Core 9 (Web API + MVC)
- ASP.NET Identity for authentication
- JWT Bearer tokens with refresh token support
- Dapper for raw SQL queries (Employee and Department data)
- Entity Framework Core 9 for Identity tables only
- PostgreSQL 15
- BCrypt.Net for security question answer hashing
- API Versioning

### Frontend
- React 19
- React Router DOM 7
- Axios 1.x
- Vite 8
- Tailwind CSS 3

---

## Project Structure

```
EmployeeManagementSystem/
    EMS.Core/
        Models/
            ApplicationUser.cs
            Employee.cs
            Department.cs
            RefreshToken.cs
            UserSecurityQuestion.cs

    EMS.Infrastructure/
        Data/
            AppDbContext.cs          -- EF Core context (Identity tables only)
            DbInitializer.cs         -- Creates tables, seeds roles and admin user
        Repositories/
            EmployeeRepository.cs    -- Dapper CRUD
            DepartmentRepository.cs  -- Dapper CRUD
            SecurityQuestionRepository.cs

    EMS.Web/
        Controllers/
            AuthApiController.cs     -- Login, register, security questions, password reset
            EmployeeApiController.cs -- Employee CRUD + /me profile endpoint
            DepartmentApiController.cs
        ViewModels/
            ViewModels.cs
        Program.cs
        appsettings.json

vite-project/
    src/
        api/api.js                   -- Axios instance with JWT interceptor
        components/
            App.jsx
            RoleRoute.jsx            -- Role-based route guard
            AdminNavbar.jsx
            Toast.jsx                -- Global notification system
        pages/
            Login.jsx
            Register.jsx
            SetSecurityQuestions.jsx
            ForgotPassword.jsx
            admin/
                AdminDashboard.jsx
                Employees.jsx        -- CRUD, pagination, filter tabs, skeleton loader
                Departments.jsx
            employee/
                EmployeeDashboard.jsx -- Profile view, photo upload, change password
        utils/
            parseError.js            -- Normalizes all API error shapes to a string
```

---

## Authentication Flow

The system has two separate flows depending on the user type.

### Admin Login
The admin account is seeded automatically on first startup. There is no registration page for admins.

```
Default credentials
Email:    admin@ems.com
Password: Admin@123
```

### Employee Registration (3 steps)

1. Admin adds the employee's name, email, salary, and department through the Employees page.
2. The employee navigates to `/register`, enters their work email and a password. The backend validates that the email exists in the Employees table before creating an Identity account.
3. The employee is redirected to `/set-security-questions` where they pick two security questions and provide answers. Answers are hashed with BCrypt before storage.
4. Registration is complete. The employee can now log in and is taken to their profile dashboard.

### Forgot Password (3 steps)

1. Employee enters their email. The backend returns their two security questions.
2. Employee answers both questions. The backend verifies answers against the stored BCrypt hashes.
3. On success, the employee sets a new password using ASP.NET Identity's `GeneratePasswordResetToken`.

---

## API Reference

All API endpoints are prefixed with `/api`.

### Auth

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/AuthApi/login` | Login, returns JWT and refresh token | No |
| POST | `/AuthApi/register` | Employee self-registration | No |
| POST | `/AuthApi/set-security-questions` | Save security Q&A after registration | No |
| POST | `/AuthApi/forgot-password` | Fetch security questions by email | No |
| POST | `/AuthApi/verify-security-questions` | Verify answers | No |
| POST | `/AuthApi/reset-password` | Set a new password after verification | No |
| POST | `/AuthApi/refresh` | Exchange refresh token for new access token | No |

### Employees

| Method | Endpoint | Description | Role |
|--------|----------|-------------|------|
| GET | `/v1/EmployeeApi/all` | Get all employees | Admin |
| GET | `/v1/EmployeeApi/{id}` | Get employee by ID | Admin |
| GET | `/v1/EmployeeApi/me` | Get logged-in employee's own profile | Employee |
| POST | `/v1/EmployeeApi/create` | Add a new employee | Admin |
| PUT | `/v1/EmployeeApi/update/{id}` | Update employee | Admin |
| DELETE | `/v1/EmployeeApi/delete/{id}` | Delete employee | Admin |

### Departments

| Method | Endpoint | Description | Role |
|--------|----------|-------------|------|
| GET | `/DepartmentApi/all` | Get all departments | Any |
| GET | `/DepartmentApi/{id}` | Get department by ID | Any |
| POST | `/DepartmentApi/create` | Add a department | Admin |
| PUT | `/DepartmentApi/update/{id}` | Update department | Admin |
| DELETE | `/DepartmentApi/delete/{id}` | Delete department | Admin |

---

## Getting Started

### Prerequisites

- .NET 9 SDK
- Node.js 18 or higher
- PostgreSQL 15
- Git

### 1. Clone the repository

```bash
git clone https://github.com/your-username/EmployeeManagementSystem.git
cd EmployeeManagementSystem
```

### 2. Configure the database

Open `EMS.Web/appsettings.json` and update the connection string to match your PostgreSQL instance.

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=ems_db;Username=postgres;Password=your_password"
  }
}
```

### 3. Run the backend

```bash
cd EMS.Web
dotnet run
```

On first startup, the application will:
- Apply all Entity Framework Identity migrations automatically
- Create the `Employees`, `Departments`, and `UserSecurityQuestions` tables via Dapper
- Seed the `Admin` and `Employee` roles
- Create the default admin account (`admin@ems.com` / `Admin@123`)

The API will be available at:
- `http://localhost:11524` (HTTP)
- `https://localhost:11523` (HTTPS)

### 4. Run the frontend

```bash
cd vite-project
npm install
npm run dev
```

The app will open at `http://localhost:5173`.

> Note: The frontend is configured to call `http://localhost:11524/api` by default to avoid SSL certificate issues in development. To use HTTPS, run `dotnet dev-certs https --trust` first and update the `baseURL` in `src/api/api.js`.

---

## Features by Role

### Admin
- Secure login with JWT
- Dashboard showing total employees, departments, and pending registration count
- Add, edit, and delete employees with field-level validation
- Filter employees by registration status (All, Registered, Pending)
- Search employees by name, email, or department
- Paginated employee table (8 records per page) with skeleton loading
- Add, edit, and delete departments
- Toast notifications for all actions

### Employee
- Self-registration gated by admin pre-approval
- Security question setup during registration for account recovery
- Profile dashboard showing name, email, salary, department, and employee ID
- Profile photo upload (stored locally in the browser)
- Password change flow requiring security question verification
- Automatic logout after password change

---

## Design Decisions

**Dapper for business data, EF Core for Identity only.** Entity Framework was kept only for ASP.NET Identity's required infrastructure. All application data (employees, departments, security questions) uses raw SQL through Dapper for full control and performance.

**Split authentication flows.** Admin and Employee roles navigate to separate dashboards after login. React Router's `RoleRoute` guard enforces this and prevents cross-role access.

**Security questions hashed with BCrypt.** Answers are lowercased and trimmed before hashing so the comparison is case-insensitive and whitespace-tolerant, without storing the answer in plain text.

**Two-phase employee onboarding.** The admin creates the employee record first, then the employee creates their account. The `IsRegistered` flag on the Employee model tracks this state, which the admin can see in the employee table.

---

## Known Limitations

- Profile photos are stored in `localStorage` and are browser-local. A production version would upload to a blob storage service.
- The JWT secret key is hardcoded in `Program.cs` and `AuthApiController.cs`. In production this should be stored in environment variables or a secrets manager.
- Refresh token rotation is implemented but the frontend does not yet call the refresh endpoint automatically on token expiry.

---

## License

This project is for educational and portfolio purposes.
