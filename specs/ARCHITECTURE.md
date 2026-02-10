# HR 관리 시스템 - 시스템 아키텍처 문서

## 문서 정보
- **프로젝트명**: 중소기업용 HR 관리 시스템
- **문서 버전**: 1.0
- **작성일**: 2026-02-06
- **작성자**: AI Assistant
- **관련 문서**: [SRS.md](./SRS.md), [PRD.md](./PRD.md)

---

## 목차
1. [시스템 아키텍처 개요](#1-시스템-아키텍처-개요)
2. [기술 스택 상세](#2-기술-스택-상세)
3. [인증 아키텍처](#3-인증-아키텍처)
4. [API 아키텍처](#4-api-아키텍처)
5. [데이터베이스 아키텍처](#5-데이터베이스-아키텍처)
6. [상태 관리 전략](#6-상태-관리-전략)
7. [에러 핸들링 전략](#7-에러-핸들링-전략)
8. [보안 아키텍처](#8-보안-아키텍처)
9. [성능 최적화 전략](#9-성능-최적화-전략)
10. [배포 아키텍처](#10-배포-아키텍처)

---

## 1. 시스템 아키텍처 개요

### 1.1 전체 시스템 아키텍처

```mermaid
graph TB
    subgraph "Client Layer"
        Browser[Web Browser]
        Mobile[Mobile Browser]
    end

    subgraph "Next.js 15 App"
        subgraph "App Router"
            Pages[Pages/Server Components]
            ClientComp[Client Components]
            Layouts[Layouts]
        end

        subgraph "API Layer"
            APIRoutes[API Routes]
            ServerActions[Server Actions]
            Middleware[Middleware]
        end

        subgraph "Authentication"
            NextAuth[NextAuth.js v4]
            GoogleProvider[Google OAuth Provider]
        end

        subgraph "Data Access Layer"
            DrizzleORM[Drizzle ORM]
            QueryHelpers[Query Helpers]
        end
    end

    subgraph "External Services"
        GoogleOAuth[Google OAuth 2.0]
        TursoDB[(Turso DB<br/>SQLite)]
    end

    Browser --> Pages
    Mobile --> Pages
    Pages --> ClientComp
    Pages --> APIRoutes
    ClientComp --> APIRoutes
    APIRoutes --> ServerActions
    APIRoutes --> NextAuth
    NextAuth --> GoogleProvider
    GoogleProvider --> GoogleOAuth
    NextAuth --> DrizzleORM
    ServerActions --> DrizzleORM
    Middleware --> NextAuth
    DrizzleORM --> TursoDB
    QueryHelpers --> TursoDB
```

### 1.2 클라이언트-서버 인터랙션 플로우

```mermaid
sequenceDiagram
    participant Browser
    participant ServerComponent
    participant ClientComponent
    participant APIRoute
    participant ServerAction
    participant DrizzleORM
    participant TursoDB

    Browser->>ServerComponent: Initial Request (SSR)
    ServerComponent->>DrizzleORM: Fetch Data
    DrizzleORM->>TursoDB: SQL Query
    TursoDB-->>DrizzleORM: Data
    DrizzleORM-->>ServerComponent: Typed Data
    ServerComponent-->>Browser: HTML + RSC Payload

    Browser->>ClientComponent: User Interaction
    ClientComponent->>APIRoute: POST /api/employees
    APIRoute->>DrizzleORM: Insert Data
    DrizzleORM->>TursoDB: SQL INSERT
    TursoDB-->>DrizzleORM: Success
    DrizzleORM-->>APIRoute: Created Record
    APIRoute-->>ClientComponent: JSON Response
    ClientComponent-->>Browser: Update UI

    Browser->>ClientComponent: Form Submit
    ClientComponent->>ServerAction: Server Action Call
    ServerAction->>DrizzleORM: Mutate Data
    DrizzleORM->>TursoDB: SQL UPDATE
    TursoDB-->>DrizzleORM: Success
    ServerAction-->>ClientComponent: Revalidate
    ClientComponent-->>Browser: Re-render
```

### 1.3 프로젝트 디렉토리 구조

```
day44-hr-system/
├── src/
│   ├── app/                          # App Router
│   │   ├── (auth)/                   # Auth group
│   │   │   └── login/
│   │   │       └── page.tsx          # Login page
│   │   ├── (dashboard)/              # Protected group
│   │   │   ├── layout.tsx            # Dashboard layout
│   │   │   ├── page.tsx              # Dashboard page
│   │   │   ├── employees/
│   │   │   │   ├── page.tsx          # Employee list
│   │   │   │   ├── [id]/
│   │   │   │   │   └── page.tsx      # Employee detail
│   │   │   │   └── new/
│   │   │   │       └── page.tsx      # New employee form
│   │   │   ├── departments/
│   │   │   │   └── page.tsx
│   │   │   ├── positions/
│   │   │   │   └── page.tsx
│   │   │   ├── organization/
│   │   │   │   └── page.tsx
│   │   │   ├── attendance/
│   │   │   │   └── page.tsx
│   │   │   ├── leaves/
│   │   │   │   └── page.tsx
│   │   │   ├── salaries/
│   │   │   │   └── page.tsx
│   │   │   ├── evaluations/
│   │   │   │   └── page.tsx
│   │   │   ├── announcements/
│   │   │   │   └── page.tsx
│   │   │   └── settings/
│   │   │       └── page.tsx
│   │   ├── api/                      # API Routes
│   │   │   ├── auth/
│   │   │   │   └── [...nextauth]/
│   │   │   │       └── route.ts      # NextAuth config
│   │   │   ├── employees/
│   │   │   │   ├── route.ts          # GET, POST /api/employees
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts      # GET, PATCH, DELETE
│   │   │   ├── departments/
│   │   │   ├── positions/
│   │   │   ├── attendance/
│   │   │   │   ├── check-in/
│   │   │   │   └── check-out/
│   │   │   ├── leaves/
│   │   │   │   └── [id]/
│   │   │   │       ├── approve/
│   │   │   │       └── reject/
│   │   │   ├── dashboard/
│   │   │   │   └── stats/
│   │   │   ├── salaries/
│   │   │   ├── evaluations/
│   │   │   ├── announcements/
│   │   │   └── audit-logs/
│   │   ├── globals.css
│   │   ├── layout.tsx                # Root layout
│   │   └── middleware.ts             # Route protection
│   ├── components/                   # React Components
│   │   ├── ui/                       # shadcn/ui components
│   │   ├── layout/
│   │   │   ├── header.tsx
│   │   │   ├── sidebar.tsx
│   │   │   └── footer.tsx
│   │   ├── employees/
│   │   │   ├── employee-list.tsx
│   │   │   ├── employee-form.tsx
│   │   │   └── employee-card.tsx
│   │   ├── dashboard/
│   │   │   ├── stats-card.tsx
│   │   │   └── charts/
│   │   └── shared/
│   │       ├── data-table.tsx
│   │       └── pagination.tsx
│   ├── lib/                          # Utilities
│   │   ├── db/
│   │   │   ├── index.ts              # Drizzle client
│   │   │   ├── schema.ts             # Database schema
│   │   │   └── migrations/
│   │   ├── auth/
│   │   │   ├── config.ts             # NextAuth config
│   │   │   └── helpers.ts
│   │   ├── validations/
│   │   │   └── schemas.ts            # Zod schemas
│   │   ├── utils.ts                  # Helper functions
│   │   └── constants.ts
│   └── types/
│       ├── database.ts               # DB types
│       ├── api.ts                    # API types
│       └── auth.ts                   # Auth types
├── specs/                            # Documentation
│   ├── PRD.md
│   ├── SRS.md
│   └── ARCHITECTURE.md
├── tests/
│   └── e2e/                          # Playwright tests
│       ├── auth.spec.ts
│       ├── employees.spec.ts
│       └── attendance.spec.ts
├── public/
├── .env.local
├── components.json                   # shadcn/ui config
├── drizzle.config.ts
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 2. 기술 스택 상세

### 2.1 프론트엔드 스택

```mermaid
graph LR
    subgraph "UI Framework"
        Next15[Next.js 15<br/>App Router]
        React19[React 19<br/>Server Components]
        TypeScript[TypeScript 5.x<br/>Strict Mode]
    end

    subgraph "Styling"
        Tailwind[Tailwind CSS 4.x]
        ShadcnUI[shadcn/ui<br/>Radix UI]
        Icons[Lucide Icons]
    end

    subgraph "Forms & Validation"
        ReactHookForm[React Hook Form 7.x]
        Zod[Zod Schema<br/>Validation]
    end

    subgraph "Data Visualization"
        Recharts[Recharts 2.x]
        ReactDayPicker[react-day-picker]
    end

    Next15 --> React19
    Next15 --> TypeScript
    Next15 --> Tailwind
    Tailwind --> ShadcnUI
    ShadcnUI --> Icons
    ShadcnUI --> ReactHookForm
    ReactHookForm --> Zod
```

### 2.2 백엔드 스택

```mermaid
graph LR
    subgraph "API Layer"
        NextAPI[Next.js API Routes]
        ServerActions[Server Actions]
    end

    subgraph "ORM"
        Drizzle[Drizzle ORM]
        DrizzleKit[Drizzle Kit<br/>Migrations]
    end

    subgraph "Database"
        Turso[Turso DB<br/>SQLite]
        LibSQL[LibSQL]
    end

    subgraph "Authentication"
        NextAuth[NextAuth.js v4]
        GoogleOAuth[Google OAuth 2.0]
    end

    NextAPI --> Drizzle
    ServerActions --> Drizzle
    Drizzle --> DrizzleKit
    Drizzle --> Turso
    Turso --> LibSQL
    NextAuth --> GoogleOAuth
    NextAuth --> Drizzle
```

### 2.3 개발 도구 및 테스팅

| 카테고리 | 도구 | 용도 |
|---------|------|------|
| **Package Manager** | npm | 의존성 관리 |
| **Linting** | ESLint 9.x | 코드 품질 검사 |
| **Formatting** | Prettier | 코드 포맷팅 |
| **E2E Testing** | Playwright | 브라우저 테스트 |
| **Type Checking** | TypeScript | 정적 타입 검사 |
| **Git Hooks** | Husky (선택) | Pre-commit 검사 |
| **CI/CD** | GitHub Actions | 자동화 파이프라인 |
| **Deployment** | Vercel | 프로덕션 배포 |

---

## 3. 인증 아키텍처

### 3.1 Google OAuth 2.0 인증 플로우

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant NextAuth
    participant Google
    participant TursoDB

    User->>Browser: Click "Google Login"
    Browser->>NextAuth: GET /api/auth/signin/google
    NextAuth->>Google: Redirect to OAuth Consent
    Google-->>User: Show Consent Screen
    User->>Google: Approve Access
    Google->>NextAuth: Redirect with Auth Code
    NextAuth->>Google: Exchange Code for Token
    Google-->>NextAuth: Access Token + User Info
    NextAuth->>TursoDB: Check if user exists

    alt User exists
        TursoDB-->>NextAuth: Return user
    else New user
        NextAuth->>TursoDB: Create new user
        TursoDB-->>NextAuth: Return created user
    end

    NextAuth->>TursoDB: Create session
    TursoDB-->>NextAuth: Session ID
    NextAuth-->>Browser: Set session cookie
    Browser->>Browser: Redirect to /dashboard
```

### 3.2 세션 관리 아키텍처

```mermaid
graph TB
    subgraph "Client"
        Cookie[Session Cookie<br/>HttpOnly, Secure]
    end

    subgraph "Middleware"
        AuthCheck{Session Valid?}
        RoleCheck{Has Permission?}
    end

    subgraph "Session Store"
        SessionsTable[(sessions table<br/>Turso DB)]
    end

    subgraph "Protected Routes"
        Dashboard[/dashboard]
        Employees[/employees]
        Admin[/settings]
    end

    Cookie --> AuthCheck
    AuthCheck -->|Yes| RoleCheck
    AuthCheck -->|No| Login[Redirect to /login]
    RoleCheck -->|Yes| Dashboard
    RoleCheck -->|No| Forbidden[403 Forbidden]
    AuthCheck -.->|Validate| SessionsTable
    SessionsTable -.->|Session Data| AuthCheck
```

### 3.3 역할 기반 접근 제어 (RBAC)

```mermaid
graph LR
    subgraph "Roles"
        Admin[ADMIN<br/>HR Manager]
        Manager[MANAGER<br/>Department Head]
        Employee[EMPLOYEE<br/>Staff]
    end

    subgraph "Permissions Matrix"
        direction TB
        P1[Employee CRUD]
        P2[Department CRUD]
        P3[Attendance View All]
        P4[Leave Approval]
        P5[Salary Management]
        P6[Settings Access]
    end

    Admin --> P1
    Admin --> P2
    Admin --> P3
    Admin --> P4
    Admin --> P5
    Admin --> P6

    Manager --> P3
    Manager --> P4

    Employee -.->|View Own| P1
    Employee -.->|View Own| P3
```

### 3.4 Protected Route Middleware

**TypeScript Interface:**

```typescript
// src/middleware.ts
import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const path = req.nextUrl.pathname

    // Role-based access control
    if (path.startsWith("/employees") || path.startsWith("/departments")) {
      if (token?.role !== "ADMIN" && token?.role !== "MANAGER") {
        return NextResponse.redirect(new URL("/403", req.url))
      }
    }

    if (path.startsWith("/settings")) {
      if (token?.role !== "ADMIN") {
        return NextResponse.redirect(new URL("/403", req.url))
      }
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token
    },
  }
)

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/employees/:path*",
    "/departments/:path*",
    "/attendance/:path*",
    "/leaves/:path*",
    "/settings/:path*",
    "/api/:path*"
  ]
}
```

### 3.5 NextAuth.js 설정

**TypeScript Configuration:**

```typescript
// src/lib/auth/config.ts
import { NextAuthOptions } from "next-auth"
import GoogleProvider from "next-auth/providers/google"
import { DrizzleAdapter } from "@auth/drizzle-adapter"
import { db } from "@/lib/db"

export const authOptions: NextAuthOptions = {
  adapter: DrizzleAdapter(db),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: {
    strategy: "database",
    maxAge: 24 * 60 * 60, // 24 hours
  },
  callbacks: {
    async session({ session, user }) {
      // Add user role to session
      const dbUser = await db.query.users.findFirst({
        where: (users, { eq }) => eq(users.id, user.id)
      })

      session.user.id = user.id
      session.user.role = dbUser?.role || "EMPLOYEE"

      return session
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
}

// Type augmentation for session
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: "ADMIN" | "MANAGER" | "EMPLOYEE"
      name?: string | null
      email?: string | null
      image?: string | null
    }
  }
}
```

---

## 4. API 아키텍처

### 4.1 API 라우트 구조

```mermaid
graph TB
    subgraph "API Routes Structure"
        Auth[/api/auth/*<br/>NextAuth]
        Employees[/api/employees]
        Departments[/api/departments]
        Positions[/api/positions]
        Attendance[/api/attendance]
        Leaves[/api/leaves]
        Dashboard[/api/dashboard]
        Salaries[/api/salaries]
        Evaluations[/api/evaluations]
        Announcements[/api/announcements]
        AuditLogs[/api/audit-logs]
    end

    subgraph "Request Flow"
        Request[HTTP Request]
        Middleware[Auth Middleware]
        Validation[Zod Validation]
        Handler[Route Handler]
        Response[JSON Response]
    end

    Request --> Middleware
    Middleware --> Validation
    Validation --> Handler
    Handler --> Response
```

### 4.2 API 응답 표준 포맷

**TypeScript Types:**

```typescript
// src/types/api.ts

// Success Response
export interface ApiSuccessResponse<T> {
  success: true
  data: T
  message?: string
}

// Error Response
export interface ApiErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: Record<string, any>
  }
}

// Paginated Response
export interface PaginatedResponse<T> {
  success: true
  data: T[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

// API Response Union Type
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse
```

### 4.3 직원 관리 API 명세

#### GET /api/employees

**Request Query Parameters:**

```typescript
interface EmployeesQuery {
  page?: number          // Default: 1
  limit?: number         // Default: 20
  search?: string        // Search by name/email
  departmentId?: string  // Filter by department
  positionId?: string    // Filter by position
  status?: "ACTIVE" | "RESIGNED"  // Default: "ACTIVE"
}
```

**Response Schema:**

```typescript
interface EmployeeListResponse {
  success: true
  data: Employee[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

interface Employee {
  id: string
  employeeNumber: string
  name: string
  email: string
  phone: string | null
  departmentId: string
  department: {
    id: string
    name: string
    departmentCode: string
  }
  positionId: string
  position: {
    id: string
    name: string
    level: number
  }
  hireDate: string  // ISO 8601
  resignationDate: string | null
  status: "ACTIVE" | "RESIGNED"
  salary: number | null  // Only for ADMIN
  annualLeave: number
  createdAt: string
  updatedAt: string
}
```

**Example Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "emp_1234567890",
      "employeeNumber": "EMP-20260206-0001",
      "name": "홍길동",
      "email": "hong@example.com",
      "phone": "010-1234-5678",
      "departmentId": "dept_001",
      "department": {
        "id": "dept_001",
        "name": "개발팀",
        "departmentCode": "DEV"
      },
      "positionId": "pos_001",
      "position": {
        "id": "pos_001",
        "name": "시니어 개발자",
        "level": 3
      },
      "hireDate": "2025-01-15T00:00:00Z",
      "resignationDate": null,
      "status": "ACTIVE",
      "salary": 5000000,
      "annualLeave": 15,
      "createdAt": "2025-01-15T09:00:00Z",
      "updatedAt": "2026-02-01T14:30:00Z"
    }
  ],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "totalPages": 8
  }
}
```

**Error Responses:**

```typescript
// 401 Unauthorized
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}

// 403 Forbidden
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Insufficient permissions"
  }
}
```

#### GET /api/employees/[id]

**Response Schema:**

```typescript
interface EmployeeDetailResponse {
  success: true
  data: EmployeeDetail
}

interface EmployeeDetail extends Employee {
  recentAttendance: Attendance[]  // Last 7 days
  leaveUsage: {
    total: number
    used: number
    remaining: number
  }
}

interface Attendance {
  id: string
  date: string
  checkIn: string | null
  checkOut: string | null
  workHours: number | null
  status: "PRESENT" | "LATE" | "EARLY_LEAVE" | "ABSENT"
}
```

#### POST /api/employees

**Request Body Schema:**

```typescript
interface CreateEmployeeRequest {
  name: string                    // Required, min 2 chars
  email: string                   // Required, valid email, unique
  phone?: string                  // Optional, format: 010-XXXX-XXXX
  departmentId: string            // Required, must exist
  positionId: string              // Required, must exist
  hireDate: string                // Required, ISO 8601, <= today
  salary?: number                 // Optional, positive number
  annualLeave?: number            // Optional, default from position
}
```

**Zod Validation Schema:**

```typescript
import { z } from "zod"

export const createEmployeeSchema = z.object({
  name: z.string().min(2, "이름은 최소 2자 이상이어야 합니다"),
  email: z.string().email("유효한 이메일 주소를 입력하세요"),
  phone: z.string()
    .regex(/^\d{3}-\d{4}-\d{4}$/, "전화번호 형식이 올바르지 않습니다")
    .optional(),
  departmentId: z.string().uuid("유효한 부서 ID가 아닙니다"),
  positionId: z.string().uuid("유효한 직급 ID가 아닙니다"),
  hireDate: z.string().datetime(),
  salary: z.number().positive("급여는 양수여야 합니다").optional(),
  annualLeave: z.number().min(0).max(25).optional(),
})
```

**Response Schema:**

```typescript
interface CreateEmployeeResponse {
  success: true
  data: Employee
  message: "직원이 성공적으로 등록되었습니다"
}
```

**Error Responses:**

```typescript
// 400 Bad Request - Validation Error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "입력값이 유효하지 않습니다",
    "details": {
      "email": "이메일 형식이 올바르지 않습니다",
      "phone": "전화번호 형식이 올바르지 않습니다"
    }
  }
}

// 409 Conflict - Email Duplicate
{
  "success": false,
  "error": {
    "code": "EMAIL_ALREADY_EXISTS",
    "message": "이미 등록된 이메일 주소입니다"
  }
}

// 404 Not Found - Department Not Found
{
  "success": false,
  "error": {
    "code": "DEPARTMENT_NOT_FOUND",
    "message": "존재하지 않는 부서입니다"
  }
}
```

#### PATCH /api/employees/[id]

**Request Body Schema:**

```typescript
interface UpdateEmployeeRequest {
  name?: string
  phone?: string
  departmentId?: string
  positionId?: string
  salary?: number
  annualLeave?: number
  status?: "ACTIVE" | "RESIGNED"
  resignationDate?: string  // Required if status = "RESIGNED"
}
```

#### DELETE /api/employees/[id]

**Behavior:** Soft delete (sets status to "RESIGNED")

**Response:**

```typescript
{
  "success": true,
  "message": "직원이 퇴사 처리되었습니다"
}
```

### 4.4 부서 관리 API 명세

#### GET /api/departments

**Response Schema:**

```typescript
interface DepartmentListResponse {
  success: true
  data: Department[]
}

interface Department {
  id: string
  departmentCode: string
  name: string
  parentDepartmentId: string | null
  managerId: string | null
  manager?: {
    id: string
    name: string
    email: string
  }
  employeeCount: number
  children: Department[]  // Recursive hierarchy
  createdAt: string
  updatedAt: string
}
```

**Example Hierarchical Response:**

```json
{
  "success": true,
  "data": [
    {
      "id": "dept_001",
      "departmentCode": "CORP",
      "name": "본사",
      "parentDepartmentId": null,
      "managerId": "emp_ceo",
      "manager": {
        "id": "emp_ceo",
        "name": "김대표",
        "email": "ceo@example.com"
      },
      "employeeCount": 5,
      "children": [
        {
          "id": "dept_002",
          "departmentCode": "DEV",
          "name": "개발팀",
          "parentDepartmentId": "dept_001",
          "managerId": "emp_dev_mgr",
          "manager": {
            "id": "emp_dev_mgr",
            "name": "박개발",
            "email": "dev.mgr@example.com"
          },
          "employeeCount": 20,
          "children": []
        }
      ]
    }
  ]
}
```

#### POST /api/departments

**Request Body Schema:**

```typescript
interface CreateDepartmentRequest {
  departmentCode: string        // Required, unique, 3-10 chars
  name: string                  // Required
  parentDepartmentId?: string   // Optional, must exist
  managerId?: string            // Optional, must exist
}

// Zod Validation
export const createDepartmentSchema = z.object({
  departmentCode: z.string()
    .regex(/^[A-Z0-9]{3,10}$/, "부서코드는 영문 대문자와 숫자 3-10자여야 합니다"),
  name: z.string().min(2),
  parentDepartmentId: z.string().uuid().optional(),
  managerId: z.string().uuid().optional(),
})
```

**Error Responses:**

```typescript
// 409 Conflict - Duplicate Code
{
  "success": false,
  "error": {
    "code": "DEPARTMENT_CODE_EXISTS",
    "message": "이미 존재하는 부서코드입니다"
  }
}

// 400 Bad Request - Circular Reference
{
  "success": false,
  "error": {
    "code": "CIRCULAR_REFERENCE",
    "message": "순환 참조가 감지되었습니다"
  }
}

// 400 Bad Request - Max Depth Exceeded
{
  "success": false,
  "error": {
    "code": "MAX_DEPTH_EXCEEDED",
    "message": "부서 계층은 최대 3단계까지 가능합니다"
  }
}
```

#### DELETE /api/departments/[id]

**Validation:**
- Cannot delete if has employees
- Cannot delete if has child departments

**Error Responses:**

```typescript
{
  "success": false,
  "error": {
    "code": "DEPARTMENT_HAS_EMPLOYEES",
    "message": "소속 직원이 있는 부서는 삭제할 수 없습니다",
    "details": {
      "employeeCount": 15
    }
  }
}
```

### 4.5 근태 관리 API 명세

#### GET /api/attendance

**Query Parameters:**

```typescript
interface AttendanceQuery {
  employeeId?: string  // Filter by employee (required for non-admin)
  year: number         // Required
  month: number        // Required (1-12)
}
```

**Response Schema:**

```typescript
interface AttendanceListResponse {
  success: true
  data: Attendance[]
  statistics: {
    totalDays: number
    presentDays: number
    lateDays: number
    earlyLeaveDays: number
    absentDays: number
    averageWorkHours: number
  }
}

interface Attendance {
  id: string
  employeeId: string
  date: string          // YYYY-MM-DD
  checkIn: string | null  // ISO 8601
  checkOut: string | null
  workHours: number | null
  status: "PRESENT" | "LATE" | "EARLY_LEAVE" | "ABSENT"
  createdAt: string
  updatedAt: string
}
```

#### POST /api/attendance/check-in

**Request Body:** None (employeeId from session)

**Response:**

```typescript
{
  "success": true,
  "data": {
    "id": "att_001",
    "employeeId": "emp_001",
    "date": "2026-02-06",
    "checkIn": "2026-02-06T09:15:00Z",
    "checkOut": null,
    "workHours": null,
    "status": "LATE"  // Late because after 09:00
  },
  "message": "출근 체크인이 완료되었습니다"
}
```

**Error Responses:**

```typescript
{
  "success": false,
  "error": {
    "code": "ALREADY_CHECKED_IN",
    "message": "오늘 이미 출근 체크인하셨습니다"
  }
}
```

#### POST /api/attendance/check-out

**Response:**

```typescript
{
  "success": true,
  "data": {
    "id": "att_001",
    "checkIn": "2026-02-06T09:15:00Z",
    "checkOut": "2026-02-06T18:30:00Z",
    "workHours": 9.25,
    "status": "LATE"
  },
  "message": "퇴근 체크아웃이 완료되었습니다"
}
```

**Error:**

```typescript
{
  "success": false,
  "error": {
    "code": "CHECK_IN_REQUIRED",
    "message": "출근 체크인이 필요합니다"
  }
}
```

### 4.6 휴가 관리 API 명세

#### GET /api/leaves

**Query Parameters:**

```typescript
interface LeavesQuery {
  employeeId?: string
  status?: "PENDING" | "APPROVED" | "REJECTED"
  year?: number
  month?: number
}
```

**Response Schema:**

```typescript
interface LeaveListResponse {
  success: true
  data: Leave[]
}

interface Leave {
  id: string
  employeeId: string
  employee?: {
    id: string
    name: string
    department: string
  }
  leaveType: "ANNUAL" | "HALF_MORNING" | "HALF_AFTERNOON" | "SICK" | "FAMILY"
  startDate: string
  endDate: string
  days: number
  reason: string | null
  status: "PENDING" | "APPROVED" | "REJECTED"
  approverId: string | null
  approver?: {
    id: string
    name: string
  }
  approvedAt: string | null
  rejectionReason: string | null
  createdAt: string
  updatedAt: string
}
```

#### POST /api/leaves

**Request Body:**

```typescript
interface CreateLeaveRequest {
  leaveType: "ANNUAL" | "HALF_MORNING" | "HALF_AFTERNOON" | "SICK" | "FAMILY"
  startDate: string  // YYYY-MM-DD
  endDate: string    // YYYY-MM-DD
  reason?: string
}

// Zod Validation
export const createLeaveSchema = z.object({
  leaveType: z.enum(["ANNUAL", "HALF_MORNING", "HALF_AFTERNOON", "SICK", "FAMILY"]),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().max(500).optional(),
}).refine(
  (data) => new Date(data.startDate) <= new Date(data.endDate),
  { message: "종료일은 시작일보다 이후여야 합니다" }
)
```

**Error Responses:**

```typescript
// 400 - Insufficient Annual Leave
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_ANNUAL_LEAVE",
    "message": "잔여 연차가 부족합니다",
    "details": {
      "requested": 3,
      "remaining": 2
    }
  }
}

// 409 - Duplicate Leave
{
  "success": false,
  "error": {
    "code": "DUPLICATE_LEAVE_REQUEST",
    "message": "해당 날짜에 이미 승인된 휴가가 있습니다"
  }
}
```

#### PATCH /api/leaves/[id]/approve

**Authorization:** Only MANAGER of same department or ADMIN

**Response:**

```typescript
{
  "success": true,
  "data": {
    "id": "leave_001",
    "status": "APPROVED",
    "approverId": "emp_mgr_001",
    "approvedAt": "2026-02-06T10:00:00Z"
  },
  "message": "휴가가 승인되었습니다"
}
```

#### PATCH /api/leaves/[id]/reject

**Request Body:**

```typescript
interface RejectLeaveRequest {
  rejectionReason: string  // Required
}
```

### 4.7 대시보드 API 명세

#### GET /api/dashboard/stats

**Response for ADMIN:**

```typescript
interface AdminDashboardStats {
  success: true
  data: {
    totalEmployees: number
    activeEmployees: number
    resignedEmployees: number
    pendingLeaves: number
    departmentDistribution: Array<{
      departmentName: string
      count: number
    }>
    monthlyHiring: Array<{
      month: string  // YYYY-MM
      hired: number
      resigned: number
    }>
    recentLogs: Array<{
      id: string
      userId: string
      userName: string
      action: string
      target: string
      createdAt: string
    }>
  }
}
```

**Response for EMPLOYEE:**

```typescript
interface EmployeeDashboardStats {
  success: true
  data: {
    attendanceSummary: {
      thisMonthDays: number
      lateDays: number
      earlyLeaveDays: number
      absentDays: number
    }
    remainingLeave: number
    recentLeaves: Leave[]
    recentAnnouncements: Array<{
      id: string
      title: string
      content: string
      isPinned: boolean
      createdAt: string
    }>
  }
}
```

---

## 5. 데이터베이스 아키텍처

### 5.1 ERD (Entity Relationship Diagram)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ EMPLOYEES : manages
    USERS ||--o{ AUDIT_LOGS : creates

    EMPLOYEES ||--o{ ATTENDANCE : records
    EMPLOYEES ||--o{ LEAVES : requests
    EMPLOYEES ||--o{ SALARIES : receives
    EMPLOYEES ||--o{ EVALUATIONS : evaluated
    EMPLOYEES }o--|| DEPARTMENTS : "belongs to"
    EMPLOYEES }o--|| POSITIONS : "has"

    DEPARTMENTS ||--o{ DEPARTMENTS : "has children"
    DEPARTMENTS ||--o| EMPLOYEES : "managed by"

    LEAVES }o--o| EMPLOYEES : "approved by"
    EVALUATIONS }o--o| EMPLOYEES : "evaluated by"

    USERS {
        string id PK
        string email UK
        string name
        string image
        enum role
        timestamp emailVerified
        timestamp createdAt
        timestamp updatedAt
    }

    SESSIONS {
        string sessionToken PK
        string userId FK
        timestamp expires
    }

    EMPLOYEES {
        string id PK
        string employeeNumber UK
        string name
        string email UK
        string phone
        string departmentId FK
        string positionId FK
        date hireDate
        date resignationDate
        enum status
        decimal salary
        int annualLeave
        timestamp createdAt
        timestamp updatedAt
    }

    DEPARTMENTS {
        string id PK
        string departmentCode UK
        string name
        string parentDepartmentId FK
        string managerId FK
        timestamp createdAt
        timestamp updatedAt
    }

    POSITIONS {
        string id PK
        string positionCode UK
        string name
        int level
        int defaultAnnualLeave
        timestamp createdAt
        timestamp updatedAt
    }

    ATTENDANCE {
        string id PK
        string employeeId FK
        date date
        timestamp checkIn
        timestamp checkOut
        decimal workHours
        enum status
        timestamp createdAt
        timestamp updatedAt
    }

    LEAVES {
        string id PK
        string employeeId FK
        enum leaveType
        date startDate
        date endDate
        decimal days
        string reason
        enum status
        string approverId FK
        timestamp approvedAt
        string rejectionReason
        timestamp createdAt
        timestamp updatedAt
    }

    SALARIES {
        string id PK
        string employeeId FK
        string yearMonth
        decimal baseSalary
        decimal mealAllowance
        decimal transportAllowance
        decimal tax
        decimal netSalary
        timestamp createdAt
        timestamp updatedAt
    }

    EVALUATIONS {
        string id PK
        string employeeId FK
        string evaluatorId FK
        string yearMonth
        int performanceScore
        int attitudeScore
        int collaborationScore
        int developmentScore
        decimal totalScore
        string comments
        timestamp createdAt
        timestamp updatedAt
    }

    ANNOUNCEMENTS {
        string id PK
        string authorId FK
        string title
        text content
        boolean isPinned
        timestamp createdAt
        timestamp updatedAt
    }

    AUDIT_LOGS {
        string id PK
        string userId FK
        string action
        string target
        json details
        string ipAddress
        timestamp createdAt
    }
```

### 5.2 Drizzle ORM Schema 정의

```typescript
// src/lib/db/schema.ts
import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core"
import { sql } from "drizzle-orm"
import { createId } from "@paralleldrive/cuid2"

// Helper function for timestamps
const timestamps = {
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}

// Users table (NextAuth)
export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  email: text("email").notNull().unique(),
  name: text("name"),
  image: text("image"),
  role: text("role", { enum: ["ADMIN", "MANAGER", "EMPLOYEE"] })
    .notNull()
    .default("EMPLOYEE"),
  emailVerified: integer("email_verified", { mode: "timestamp" }),
  ...timestamps,
})

// Sessions table (NextAuth)
export const sessions = sqliteTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: integer("expires", { mode: "timestamp" }).notNull(),
})

// Departments table
export const departments = sqliteTable("departments", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  departmentCode: text("department_code").notNull().unique(),
  name: text("name").notNull(),
  parentDepartmentId: text("parent_department_id").references(
    () => departments.id,
    { onDelete: "restrict" }
  ),
  managerId: text("manager_id").references(() => employees.id, {
    onDelete: "set null",
  }),
  ...timestamps,
}, (table) => ({
  codeIdx: index("dept_code_idx").on(table.departmentCode),
  parentIdx: index("dept_parent_idx").on(table.parentDepartmentId),
}))

// Positions table
export const positions = sqliteTable("positions", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  positionCode: text("position_code").notNull().unique(),
  name: text("name").notNull(),
  level: integer("level").notNull(), // 1-10
  defaultAnnualLeave: integer("default_annual_leave").notNull().default(15),
  ...timestamps,
}, (table) => ({
  codeIdx: index("pos_code_idx").on(table.positionCode),
  levelIdx: index("pos_level_idx").on(table.level),
}))

// Employees table
export const employees = sqliteTable("employees", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  employeeNumber: text("employee_number").notNull().unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  departmentId: text("department_id")
    .notNull()
    .references(() => departments.id, { onDelete: "restrict" }),
  positionId: text("position_id")
    .notNull()
    .references(() => positions.id, { onDelete: "restrict" }),
  hireDate: text("hire_date").notNull(), // YYYY-MM-DD
  resignationDate: text("resignation_date"),
  status: text("status", { enum: ["ACTIVE", "RESIGNED"] })
    .notNull()
    .default("ACTIVE"),
  salary: real("salary"),
  annualLeave: integer("annual_leave").notNull().default(15),
  ...timestamps,
}, (table) => ({
  numberIdx: index("emp_number_idx").on(table.employeeNumber),
  emailIdx: index("emp_email_idx").on(table.email),
  deptIdx: index("emp_dept_idx").on(table.departmentId),
  statusIdx: index("emp_status_idx").on(table.status),
}))

// Attendance table
export const attendance = sqliteTable("attendance", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  employeeId: text("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD
  checkIn: text("check_in"), // ISO 8601
  checkOut: text("check_out"),
  workHours: real("work_hours"),
  status: text("status", {
    enum: ["PRESENT", "LATE", "EARLY_LEAVE", "ABSENT"],
  }).notNull(),
  ...timestamps,
}, (table) => ({
  empDateIdx: index("att_emp_date_idx").on(table.employeeId, table.date),
  dateIdx: index("att_date_idx").on(table.date),
  uniqueEmpDate: index("att_unique_emp_date").on(table.employeeId, table.date),
}))

// Leaves table
export const leaves = sqliteTable("leaves", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  employeeId: text("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  leaveType: text("leave_type", {
    enum: ["ANNUAL", "HALF_MORNING", "HALF_AFTERNOON", "SICK", "FAMILY"],
  }).notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  days: real("days").notNull(),
  reason: text("reason"),
  status: text("status", { enum: ["PENDING", "APPROVED", "REJECTED"] })
    .notNull()
    .default("PENDING"),
  approverId: text("approver_id").references(() => employees.id, {
    onDelete: "set null",
  }),
  approvedAt: text("approved_at"),
  rejectionReason: text("rejection_reason"),
  ...timestamps,
}, (table) => ({
  empIdx: index("leave_emp_idx").on(table.employeeId),
  statusIdx: index("leave_status_idx").on(table.status),
  dateIdx: index("leave_date_idx").on(table.startDate, table.endDate),
}))

// Salaries table
export const salaries = sqliteTable("salaries", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  employeeId: text("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  yearMonth: text("year_month").notNull(), // YYYY-MM
  baseSalary: real("base_salary").notNull(),
  mealAllowance: real("meal_allowance").notNull().default(0),
  transportAllowance: real("transport_allowance").notNull().default(0),
  tax: real("tax").notNull().default(0),
  netSalary: real("net_salary").notNull(),
  ...timestamps,
}, (table) => ({
  empMonthIdx: index("sal_emp_month_idx").on(table.employeeId, table.yearMonth),
}))

// Evaluations table
export const evaluations = sqliteTable("evaluations", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  employeeId: text("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  evaluatorId: text("evaluator_id")
    .notNull()
    .references(() => employees.id, { onDelete: "set null" }),
  yearMonth: text("year_month").notNull(),
  performanceScore: integer("performance_score").notNull(), // 1-5
  attitudeScore: integer("attitude_score").notNull(),
  collaborationScore: integer("collaboration_score").notNull(),
  developmentScore: integer("development_score").notNull(),
  totalScore: real("total_score").notNull(),
  comments: text("comments"),
  ...timestamps,
}, (table) => ({
  empMonthIdx: index("eval_emp_month_idx").on(table.employeeId, table.yearMonth),
}))

// Announcements table
export const announcements = sqliteTable("announcements", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  isPinned: integer("is_pinned", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
}, (table) => ({
  pinnedIdx: index("ann_pinned_idx").on(table.isPinned),
}))

// Audit Logs table
export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey().$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  action: text("action").notNull(), // CREATE, UPDATE, DELETE, APPROVE, REJECT
  target: text("target").notNull(), // EMPLOYEE, LEAVE, DEPARTMENT, etc.
  details: text("details", { mode: "json" }), // JSON object
  ipAddress: text("ip_address"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  userIdx: index("log_user_idx").on(table.userId),
  actionIdx: index("log_action_idx").on(table.action),
  targetIdx: index("log_target_idx").on(table.target),
  createdIdx: index("log_created_idx").on(table.createdAt),
}))
```

### 5.3 데이터베이스 인덱싱 전략

| 테이블 | 인덱스 | 컬럼 | 목적 |
|--------|--------|------|------|
| employees | emp_number_idx | employeeNumber | 직원번호 조회 최적화 |
| employees | emp_email_idx | email | 이메일 중복 검사 최적화 |
| employees | emp_dept_idx | departmentId | 부서별 직원 조회 최적화 |
| employees | emp_status_idx | status | 재직 상태 필터링 최적화 |
| attendance | att_emp_date_idx | employeeId, date | 직원별 날짜 조회 (복합 인덱스) |
| attendance | att_date_idx | date | 날짜별 전체 근태 조회 |
| leaves | leave_emp_idx | employeeId | 직원별 휴가 조회 |
| leaves | leave_status_idx | status | 승인 대기 목록 조회 |
| departments | dept_code_idx | departmentCode | 부서코드 조회 |
| positions | pos_level_idx | level | 직급별 정렬 |
| audit_logs | log_user_idx | userId | 사용자별 로그 조회 |
| audit_logs | log_created_idx | createdAt | 날짜별 로그 조회 |

### 5.4 Database Migration Strategy

```typescript
// drizzle.config.ts
import type { Config } from "drizzle-kit"

export default {
  schema: "./src/lib/db/schema.ts",
  out: "./src/lib/db/migrations",
  driver: "turso",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
  },
} satisfies Config
```

**Migration Commands:**

```bash
# Generate migration
npm run db:generate

# Push to database
npm run db:push

# View database studio
npm run db:studio
```

---

## 6. 상태 관리 전략

### 6.1 Server vs Client Components 전략

```mermaid
graph TB
    subgraph "Server Components (Default)"
        Layout[Layouts]
        Pages[Pages]
        DataFetching[Data Fetching Components]
        StaticUI[Static UI]
    end

    subgraph "Client Components ('use client')"
        Forms[Forms with React Hook Form]
        Interactive[Interactive UI]
        StateManagement[useState/useReducer]
        Effects[useEffect]
        BrowserAPIs[Browser APIs]
    end

    Layout --> Pages
    Pages --> DataFetching
    Pages --> StaticUI
    Pages --> Forms
    Forms --> Interactive
    Interactive --> StateManagement
    Interactive --> Effects
    Interactive --> BrowserAPIs
```

### 6.2 Server Component 데이터 페칭 패턴

```typescript
// src/app/(dashboard)/employees/page.tsx (Server Component)
import { db } from "@/lib/db"
import { employees } from "@/lib/db/schema"
import { EmployeeList } from "@/components/employees/employee-list"

interface PageProps {
  searchParams: {
    page?: string
    search?: string
    departmentId?: string
  }
}

export default async function EmployeesPage({ searchParams }: PageProps) {
  const page = Number(searchParams.page) || 1
  const limit = 20
  const offset = (page - 1) * limit

  // Direct database query in Server Component
  const employeesData = await db.query.employees.findMany({
    where: (employees, { like, and, eq }) => {
      const conditions = []

      if (searchParams.search) {
        conditions.push(
          or(
            like(employees.name, `%${searchParams.search}%`),
            like(employees.email, `%${searchParams.search}%`)
          )
        )
      }

      if (searchParams.departmentId) {
        conditions.push(eq(employees.departmentId, searchParams.departmentId))
      }

      return conditions.length > 0 ? and(...conditions) : undefined
    },
    with: {
      department: true,
      position: true,
    },
    limit,
    offset,
    orderBy: (employees, { desc }) => [desc(employees.createdAt)],
  })

  const total = await db.$count(employees)

  return (
    <div>
      <h1>직원 관리</h1>
      {/* Client Component for interactivity */}
      <EmployeeList
        employees={employeesData}
        total={total}
        page={page}
      />
    </div>
  )
}
```

### 6.3 Client Component 폼 상태 관리

```typescript
// src/components/employees/employee-form.tsx (Client Component)
"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createEmployeeSchema } from "@/lib/validations/schemas"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

interface EmployeeFormProps {
  departments: Department[]
  positions: Position[]
}

export function EmployeeForm({ departments, positions }: EmployeeFormProps) {
  const router = useRouter()

  const form = useForm({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      departmentId: "",
      positionId: "",
      hireDate: new Date().toISOString().split("T")[0],
      salary: undefined,
      annualLeave: 15,
    },
  })

  const onSubmit = async (data: any) => {
    try {
      const response = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error.message)
      }

      toast.success("직원이 성공적으로 등록되었습니다")
      router.push("/employees")
      router.refresh() // Revalidate server component
    } catch (error) {
      toast.error(error.message)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  )
}
```

### 6.4 React Context 사용 (전역 상태)

```typescript
// src/contexts/auth-context.tsx
"use client"

import { createContext, useContext, ReactNode } from "react"
import { useSession } from "next-auth/react"

interface AuthContextType {
  user: {
    id: string
    name: string
    email: string
    role: "ADMIN" | "MANAGER" | "EMPLOYEE"
  } | null
  isLoading: boolean
  isAdmin: boolean
  isManager: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession()

  const value: AuthContextType = {
    user: session?.user || null,
    isLoading: status === "loading",
    isAdmin: session?.user?.role === "ADMIN",
    isManager: session?.user?.role === "MANAGER",
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
```

### 6.5 Server Actions (폼 제출)

```typescript
// src/app/(dashboard)/employees/actions.ts
"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/lib/db"
import { employees } from "@/lib/db/schema"
import { createEmployeeSchema } from "@/lib/validations/schemas"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth/config"

export async function createEmployee(formData: FormData) {
  const session = await getServerSession(authOptions)

  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized")
  }

  const data = Object.fromEntries(formData)
  const validated = createEmployeeSchema.parse(data)

  // Generate employee number
  const today = new Date().toISOString().split("T")[0].replace(/-/g, "")
  const count = await db.$count(employees)
  const employeeNumber = `EMP-${today}-${String(count + 1).padStart(4, "0")}`

  const newEmployee = await db.insert(employees).values({
    ...validated,
    employeeNumber,
  }).returning()

  revalidatePath("/employees")

  return { success: true, data: newEmployee[0] }
}
```

### 6.6 Optimistic UI Updates

```typescript
// src/components/attendance/check-in-button.tsx
"use client"

import { useState, useOptimistic } from "react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

interface CheckInButtonProps {
  hasCheckedIn: boolean
  todayAttendance: Attendance | null
}

export function CheckInButton({ hasCheckedIn, todayAttendance }: CheckInButtonProps) {
  const [optimisticAttendance, setOptimisticAttendance] = useOptimistic(
    todayAttendance,
    (state, newAttendance: Attendance) => newAttendance
  )

  const handleCheckIn = async () => {
    // Optimistic update
    const optimisticData = {
      id: "temp",
      checkIn: new Date().toISOString(),
      status: "PRESENT",
    }
    setOptimisticAttendance(optimisticData)

    try {
      const response = await fetch("/api/attendance/check-in", {
        method: "POST",
      })

      if (!response.ok) throw new Error()

      toast.success("출근 체크인 완료")
    } catch (error) {
      setOptimisticAttendance(todayAttendance) // Rollback
      toast.error("체크인 실패")
    }
  }

  return (
    <Button onClick={handleCheckIn} disabled={hasCheckedIn}>
      {optimisticAttendance?.checkIn ? "체크인 완료" : "출근 체크인"}
    </Button>
  )
}
```

---

## 7. 에러 핸들링 전략

### 7.1 에러 처리 계층

```mermaid
graph TB
    UserAction[User Action]

    subgraph "Client Layer"
        FormValidation[Form Validation<br/>Zod Schema]
        TryCatch[Try-Catch Block]
        ErrorBoundary[Error Boundary]
    end

    subgraph "API Layer"
        APIValidation[Request Validation]
        BusinessLogic[Business Logic Errors]
        APIErrorHandler[API Error Handler]
    end

    subgraph "Database Layer"
        DBConstraints[DB Constraints]
        DBErrors[DB Errors]
    end

    subgraph "User Feedback"
        Toast[Toast Notification<br/>Sonner]
        ErrorPage[Error Page]
        InlineError[Inline Form Errors]
    end

    UserAction --> FormValidation
    FormValidation -->|Invalid| InlineError
    FormValidation -->|Valid| TryCatch
    TryCatch --> APIValidation
    APIValidation -->|Invalid| APIErrorHandler
    APIValidation -->|Valid| BusinessLogic
    BusinessLogic --> DBConstraints
    DBConstraints --> DBErrors
    DBErrors --> APIErrorHandler
    APIErrorHandler --> Toast
    ErrorBoundary --> ErrorPage
```

### 7.2 API 에러 핸들러 유틸리티

```typescript
// src/lib/api/error-handler.ts
import { NextResponse } from "next/server"
import { ZodError } from "zod"

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message)
    this.name = "ApiError"
  }
}

export function handleApiError(error: unknown) {
  console.error("API Error:", error)

  // Zod Validation Error
  if (error instanceof ZodError) {
    const fieldErrors = error.errors.reduce((acc, err) => {
      const field = err.path.join(".")
      acc[field] = err.message
      return acc
    }, {} as Record<string, string>)

    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "입력값이 유효하지 않습니다",
          details: fieldErrors,
        },
      },
      { status: 400 }
    )
  }

  // Custom API Error
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      { status: error.statusCode }
    )
  }

  // Database Constraint Error
  if (error instanceof Error && error.message.includes("UNIQUE constraint")) {
    const field = error.message.match(/employees\.(.*?)/)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "DUPLICATE_ENTRY",
          message: `${field ? field[1] : "값"}이 이미 존재합니다`,
        },
      },
      { status: 409 }
    )
  }

  // Generic Error
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "서버 오류가 발생했습니다",
      },
    },
    { status: 500 }
  )
}
```

### 7.3 API Route 에러 처리 패턴

```typescript
// src/app/api/employees/route.ts
import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth/config"
import { db } from "@/lib/db"
import { employees } from "@/lib/db/schema"
import { createEmployeeSchema } from "@/lib/validations/schemas"
import { handleApiError, ApiError } from "@/lib/api/error-handler"

export async function POST(request: NextRequest) {
  try {
    // 1. Authentication
    const session = await getServerSession(authOptions)
    if (!session) {
      throw new ApiError(401, "UNAUTHORIZED", "로그인이 필요합니다")
    }

    // 2. Authorization
    if (session.user.role !== "ADMIN") {
      throw new ApiError(403, "FORBIDDEN", "권한이 없습니다")
    }

    // 3. Validation
    const body = await request.json()
    const validated = createEmployeeSchema.parse(body)

    // 4. Business Logic
    const existingEmployee = await db.query.employees.findFirst({
      where: (employees, { eq }) => eq(employees.email, validated.email)
    })

    if (existingEmployee) {
      throw new ApiError(
        409,
        "EMAIL_ALREADY_EXISTS",
        "이미 등록된 이메일 주소입니다"
      )
    }

    // 5. Database Operation
    const newEmployee = await db.insert(employees).values({
      ...validated,
      employeeNumber: generateEmployeeNumber(),
    }).returning()

    // 6. Success Response
    return NextResponse.json(
      {
        success: true,
        data: newEmployee[0],
        message: "직원이 성공적으로 등록되었습니다",
      },
      { status: 201 }
    )
  } catch (error) {
    return handleApiError(error)
  }
}
```

### 7.4 Client-Side Error Boundary

```typescript
// src/app/error.tsx
"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Error boundary caught:", error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <h2 className="text-2xl font-bold mb-4">문제가 발생했습니다</h2>
      <p className="text-gray-600 mb-6">
        {error.message || "알 수 없는 오류가 발생했습니다"}
      </p>
      <Button onClick={reset}>다시 시도</Button>
    </div>
  )
}
```

### 7.5 Toast 알림 패턴

```typescript
// src/components/employees/employee-form.tsx
import { toast } from "sonner"

async function handleSubmit(data: FormData) {
  // Loading toast
  const loadingToast = toast.loading("직원 정보를 저장하는 중...")

  try {
    const response = await fetch("/api/employees", {
      method: "POST",
      body: JSON.stringify(data),
    })

    const result = await response.json()

    if (!response.ok) {
      // Error toast with details
      toast.error(result.error.message, {
        id: loadingToast,
        description: result.error.details
          ? Object.values(result.error.details).join(", ")
          : undefined,
      })
      return
    }

    // Success toast
    toast.success("직원이 성공적으로 등록되었습니다", {
      id: loadingToast,
      description: `${result.data.name} (${result.data.employeeNumber})`,
    })
  } catch (error) {
    toast.error("네트워크 오류가 발생했습니다", {
      id: loadingToast,
    })
  }
}
```

### 7.6 폼 검증 에러 표시

```typescript
// src/components/employees/employee-form.tsx
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"

export function EmployeeForm() {
  const form = useForm({
    resolver: zodResolver(createEmployeeSchema),
  })

  return (
    <Form {...form}>
      <FormField
        control={form.control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>이메일</FormLabel>
            <FormControl>
              <Input
                type="email"
                placeholder="hong@example.com"
                {...field}
              />
            </FormControl>
            {/* Automatic error message from Zod */}
            <FormMessage />
          </FormItem>
        )}
      />
    </Form>
  )
}
```

---

## 8. 보안 아키텍처

### 8.1 보안 계층 구조

```mermaid
graph TB
    subgraph "Network Security"
        HTTPS[HTTPS Only<br/>SSL/TLS]
        CORS[CORS Policy]
    end

    subgraph "Authentication Security"
        OAuth[OAuth 2.0<br/>Google]
        JWT[JWT Tokens]
        SessionSec[Secure Sessions]
    end

    subgraph "Authorization Security"
        RBAC[Role-Based Access Control]
        RouteProtection[Route Middleware]
        APIAuth[API Authorization]
    end

    subgraph "Data Security"
        InputValidation[Input Validation<br/>Zod]
        SQLInjection[SQL Injection Prevention<br/>Drizzle ORM]
        XSS[XSS Prevention<br/>React Auto-Escape]
    end

    subgraph "Session Security"
        HttpOnly[HttpOnly Cookies]
        SameSite[SameSite=Lax]
        CSRF[CSRF Tokens<br/>NextAuth]
    end

    HTTPS --> OAuth
    OAuth --> JWT
    JWT --> SessionSec
    SessionSec --> RBAC
    RBAC --> RouteProtection
    RouteProtection --> APIAuth
    APIAuth --> InputValidation
    InputValidation --> SQLInjection
    SessionSec --> HttpOnly
    HttpOnly --> SameSite
    SameSite --> CSRF
```

### 8.2 보안 설정

```typescript
// next.config.js
const nextConfig = {
  // Security headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on"
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload"
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN"
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff"
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block"
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin"
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()"
          }
        ]
      }
    ]
  },

  // Disable x-powered-by header
  poweredByHeader: false,
}

module.exports = nextConfig
```

### 8.3 환경 변수 보안

```bash
# .env.local (NEVER commit to git)
# Google OAuth
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret_here  # Generate: openssl rand -base64 32

# Turso Database
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your_auth_token_here

# Environment
NODE_ENV=development
```

```typescript
// src/lib/env.ts - Environment variable validation
import { z } from "zod"

const envSchema = z.object({
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  NEXTAUTH_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(32),
  TURSO_DATABASE_URL: z.string().url(),
  TURSO_AUTH_TOKEN: z.string().min(1),
  NODE_ENV: z.enum(["development", "production", "test"]),
})

export const env = envSchema.parse(process.env)
```

### 8.4 Rate Limiting (선택사항)

```typescript
// src/middleware.ts
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { RateLimiter } from "@/lib/rate-limiter"

const limiter = new RateLimiter({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 500,
})

export async function middleware(request: NextRequest) {
  const ip = request.ip ?? "127.0.0.1"

  try {
    await limiter.check(10, ip) // 10 requests per minute
  } catch {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429 }
    )
  }

  return NextResponse.next()
}
```

---

## 9. 성능 최적화 전략

### 9.1 최적화 계층

```mermaid
graph LR
    subgraph "Frontend Optimization"
        RSC[React Server Components]
        CodeSplit[Code Splitting]
        LazyLoad[Lazy Loading]
        ImageOpt[Image Optimization]
    end

    subgraph "Data Optimization"
        Pagination[Pagination]
        Caching[Cache Strategy]
        Prefetch[Data Prefetching]
    end

    subgraph "Database Optimization"
        Indexes[Database Indexes]
        QueryOpt[Query Optimization]
        ConnectionPool[Connection Pooling]
    end

    subgraph "Build Optimization"
        Minification[Minification]
        Compression[Gzip/Brotli]
        TreeShaking[Tree Shaking]
    end

    RSC --> CodeSplit
    CodeSplit --> LazyLoad
    Pagination --> Indexes
    Caching --> Prefetch
```

### 9.2 이미지 최적화

```typescript
// Use Next.js Image component
import Image from "next/image"

export function EmployeeAvatar({ src, name }: { src: string; name: string }) {
  return (
    <Image
      src={src}
      alt={name}
      width={40}
      height={40}
      className="rounded-full"
      loading="lazy"
      placeholder="blur"
      blurDataURL="/avatar-placeholder.jpg"
    />
  )
}
```

### 9.3 동적 임포트 (Code Splitting)

```typescript
// src/app/(dashboard)/organization/page.tsx
import dynamic from "next/dynamic"

// Lazy load heavy chart component
const OrganizationChart = dynamic(
  () => import("@/components/organization/organization-chart"),
  {
    loading: () => <div>Loading chart...</div>,
    ssr: false, // Disable SSR for client-only component
  }
)

export default function OrganizationPage() {
  return (
    <div>
      <h1>조직도</h1>
      <OrganizationChart />
    </div>
  )
}
```

### 9.4 Database Query Optimization

```typescript
// Bad: N+1 Query Problem
async function getEmployeesWithDepartments() {
  const employees = await db.query.employees.findMany()

  for (const emp of employees) {
    emp.department = await db.query.departments.findFirst({
      where: eq(departments.id, emp.departmentId)
    })
  }

  return employees
}

// Good: Use JOIN
async function getEmployeesWithDepartments() {
  return await db.query.employees.findMany({
    with: {
      department: true,
      position: true,
    },
  })
}
```

### 9.5 Caching Strategy

```typescript
// src/app/(dashboard)/departments/page.tsx
import { unstable_cache } from "next/cache"
import { db } from "@/lib/db"

// Cache department list for 5 minutes
const getCachedDepartments = unstable_cache(
  async () => {
    return await db.query.departments.findMany({
      with: {
        manager: true,
      },
    })
  },
  ["departments"],
  {
    revalidate: 300, // 5 minutes
    tags: ["departments"],
  }
)

export default async function DepartmentsPage() {
  const departments = await getCachedDepartments()

  return <DepartmentList departments={departments} />
}
```

---

## 10. 배포 아키텍처

### 10.1 Vercel 배포 플로우

```mermaid
graph LR
    GitRepo[GitHub Repository]
    Vercel[Vercel Platform]
    Build[Build Process]
    Deploy[Deployment]
    Turso[(Turso DB)]
    Production[Production Environment]

    GitRepo -->|Push to main| Vercel
    Vercel --> Build
    Build -->|Success| Deploy
    Deploy --> Production
    Production -.->|Query| Turso
    Build -.->|Run migrations| Turso
```

### 10.2 환경별 설정

| 환경 | URL | 데이터베이스 | 설정 |
|------|-----|-------------|------|
| **Development** | localhost:3000 | Turso Dev DB | .env.local |
| **Preview** | *.vercel.app | Turso Staging DB | Vercel Env Vars |
| **Production** | hr-system.com | Turso Prod DB | Vercel Env Vars |

### 10.3 CI/CD Pipeline

```yaml
# .github/workflows/ci.yml
name: CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Run linter
        run: npm run lint

      - name: Type check
        run: npm run type-check

      - name: Run E2E tests
        run: npx playwright test

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
```

### 10.4 데이터베이스 마이그레이션 전략

```bash
# Development
npm run db:push

# Production (via Vercel build command)
npm run build && npm run db:migrate
```

```json
// package.json
{
  "scripts": {
    "build": "next build",
    "db:generate": "drizzle-kit generate:sqlite",
    "db:push": "drizzle-kit push:sqlite",
    "db:migrate": "tsx src/lib/db/migrate.ts",
    "vercel-build": "npm run db:migrate && next build"
  }
}
```

### 10.5 모니터링 및 로깅

```typescript
// src/lib/logger.ts
export const logger = {
  info: (message: string, meta?: object) => {
    console.log(JSON.stringify({ level: "info", message, ...meta, timestamp: new Date().toISOString() }))
  },
  error: (message: string, error?: Error, meta?: object) => {
    console.error(JSON.stringify({
      level: "error",
      message,
      error: error?.message,
      stack: error?.stack,
      ...meta,
      timestamp: new Date().toISOString()
    }))
  },
}
```

---

## 부록

### A. 기술 스택 버전

| 기술 | 버전 | 용도 |
|------|------|------|
| Next.js | 15.x | 프레임워크 |
| React | 19.x | UI 라이브러리 |
| TypeScript | 5.x | 타입 시스템 |
| Tailwind CSS | 4.x | 스타일링 |
| Drizzle ORM | Latest | ORM |
| NextAuth.js | 4.x | 인증 |
| Turso | Latest | 데이터베이스 |
| shadcn/ui | Latest | UI 컴포넌트 |
| Zod | Latest | 검증 |
| React Hook Form | 7.x | 폼 관리 |
| Recharts | 2.x | 차트 |
| Playwright | Latest | E2E 테스트 |

### B. 유용한 명령어

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run start            # Start production server
npm run lint             # Run ESLint
npm run type-check       # TypeScript type checking

# Database
npm run db:generate      # Generate migrations
npm run db:push          # Push schema to database
npm run db:studio        # Open Drizzle Studio

# Testing
npm run test             # Run all tests
npm run test:e2e         # Run E2E tests
npm run test:unit        # Run unit tests
```

### C. 참조 문서

- [Next.js 15 Documentation](https://nextjs.org/docs)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [NextAuth.js Documentation](https://next-auth.js.org/)
- [Turso Documentation](https://docs.turso.tech/)
- [shadcn/ui Documentation](https://ui.shadcn.com/)
- [Zod Documentation](https://zod.dev/)

---

**문서 승인**:
- [ ] 개발팀 검토
- [ ] 아키텍처 팀 검토
- [ ] 보안 팀 검토
- [ ] 최종 승인

**변경 이력**:

| 버전 | 날짜 | 변경 내용 | 작성자 |
|------|------|-----------|--------|
| 1.0 | 2026-02-06 | 초안 작성 | AI Assistant |

---

**다음 단계**:
1. 데이터베이스 스키마 구현
2. NextAuth.js 설정
3. API 라우트 개발
4. UI 컴포넌트 구현
5. E2E 테스트 작성
