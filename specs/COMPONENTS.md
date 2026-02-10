# HR 관리 시스템 - Components Architecture

## 문서 정보
- **프로젝트명**: 중소기업용 HR 관리 시스템
- **문서 버전**: 1.0
- **작성일**: 2026-02-06
- **기반 문서**: [SRS.md](./SRS.md)

---

## 목차
1. [Component Tree](#1-component-tree)
2. [Page Components](#2-page-components)
3. [Shared Components](#3-shared-components)
4. [UI Components](#4-ui-components-shadcnui)
5. [Props Definitions](#5-props-definitions)
6. [File Structure](#6-file-structure)
7. [Data Fetching Strategy](#7-data-fetching-strategy)

---

## 1. Component Tree

### 1.1 Mermaid Diagram

```mermaid
graph TD
    A[RootLayout] --> B[AuthProvider]
    B --> C[ThemeProvider]
    C --> D[App Shell]

    D --> E[Login Page]
    D --> F[Authenticated Layout]

    F --> G[Sidebar]
    F --> H[Header]
    F --> I[Main Content]

    I --> J[Dashboard Page]
    I --> K[Employees Page]
    I --> L[Employee Detail Page]
    I --> M[Departments Page]
    I --> N[Positions Page]
    I --> O[Organization Page]
    I --> P[Attendance Page]
    I --> Q[Leaves Page]
    I --> R[Salaries Page]
    I --> S[Evaluations Page]
    I --> T[Announcements Page]
    I --> U[Settings Page]

    J --> J1[StatsCard]
    J --> J2[DepartmentChart]
    J --> J3[HiringTrendChart]
    J --> J4[RecentActivities]

    K --> K1[EmployeeTable]
    K --> K2[SearchBar]
    K --> K3[FilterDropdown]
    K --> K4[Pagination]

    L --> L1[ProfileCard]
    L --> L2[AttendanceTab]
    L --> L3[LeaveHistoryTab]
    L --> L4[SalaryTab]

    O --> O1[OrganizationTree]
    O --> O2[EmployeeListPanel]

    P --> P1[CheckInButton]
    P --> P2[CheckOutButton]
    P --> P3[AttendanceCalendar]
    P --> P4[AttendanceStats]

    Q --> Q1[LeaveRequestForm]
    Q --> Q2[LeaveRequestTable]
    Q --> Q3[ApprovalActions]

    style A fill:#e1f5ff
    style D fill:#ffe1e1
    style F fill:#e1ffe1
    style I fill:#fff4e1
```

### 1.2 App Directory Structure

```
src/app/
├── layout.tsx (RootLayout)
├── page.tsx (Dashboard)
├── login/
│   └── page.tsx
├── employees/
│   ├── page.tsx (List)
│   ├── [id]/
│   │   └── page.tsx (Detail)
│   └── new/
│       └── page.tsx (Create)
├── departments/
│   └── page.tsx
├── positions/
│   └── page.tsx
├── organization/
│   └── page.tsx
├── attendance/
│   └── page.tsx
├── leaves/
│   └── page.tsx
├── salaries/
│   └── page.tsx
├── evaluations/
│   └── page.tsx
├── announcements/
│   └── page.tsx
├── audit-logs/
│   └── page.tsx
└── settings/
    └── page.tsx
```

---

## 2. Page Components

### 2.1 Root Layout (`src/app/layout.tsx`)

**Type**: Server Component

```typescript
import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HR 관리 시스템",
  description: "중소기업용 HR 관리 시스템",
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
```

**Child Components**:
- `SessionProvider` (NextAuth)
- `ThemeProvider` (Custom)

---

### 2.2 Login Page (`src/app/login/page.tsx`)

**Type**: Client Component

```typescript
"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2 } from "lucide-react";

export default function LoginPage() {
  const handleGoogleSignIn = async () => {
    try {
      await signIn("google", { callbackUrl: "/" });
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <Building2 className="h-12 w-12 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">HR 관리 시스템</CardTitle>
          <CardDescription>
            Google 계정으로 로그인하여 시작하세요
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleGoogleSignIn}
            variant="outline"
            className="w-full"
            size="lg"
          >
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
              {/* Google Icon SVG */}
            </svg>
            Google로 로그인
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
```

**Props**: None

**State**:
- None (uses NextAuth signIn)

**UI Components**:
- `Button`
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`

---

### 2.3 Dashboard Page (`src/app/page.tsx`)

**Type**: Server Component (with Client Components for charts)

```typescript
import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { employees, departments, leaves } from "@/db/schema";
import { eq, count, sql } from "drizzle-orm";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { EmployeeDashboard } from "@/components/dashboard/employee-dashboard";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const user = session.user;

  // Fetch dashboard data based on role
  if (user.role === "ADMIN") {
    const stats = await fetchAdminStats();
    return <AdminDashboard stats={stats} />;
  } else {
    const stats = await fetchEmployeeStats(user.id);
    return <EmployeeDashboard stats={stats} user={user} />;
  }
}

async function fetchAdminStats() {
  // Server-side data fetching
  const totalEmployees = await db.select({ count: count() })
    .from(employees);

  const activeEmployees = await db.select({ count: count() })
    .from(employees)
    .where(eq(employees.status, "ACTIVE"));

  const pendingLeaves = await db.select({ count: count() })
    .from(leaves)
    .where(eq(leaves.status, "PENDING"));

  const departmentDistribution = await db.select({
    departmentName: departments.name,
    count: count(employees.id)
  })
    .from(employees)
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .groupBy(departments.name);

  return {
    totalEmployees: totalEmployees[0].count,
    activeEmployees: activeEmployees[0].count,
    resignedEmployees: totalEmployees[0].count - activeEmployees[0].count,
    pendingLeaves: pendingLeaves[0].count,
    departmentDistribution,
  };
}
```

**Props**: None (Server Component)

**Data Fetching**: Server-side (Drizzle ORM)

**Child Components**:
- `AdminDashboard` (Client Component)
- `EmployeeDashboard` (Client Component)

---

### 2.4 Employees List Page (`src/app/employees/page.tsx`)

**Type**: Server Component

```typescript
import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { employees, departments, positions } from "@/db/schema";
import { eq, like, or, desc } from "drizzle-orm";
import { EmployeesTable } from "@/components/employees/employees-table";
import { EmployeeSearchBar } from "@/components/employees/employee-search-bar";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus } from "lucide-react";

interface EmployeesPageProps {
  searchParams: {
    page?: string;
    search?: string;
    departmentId?: string;
    positionId?: string;
    status?: string;
  };
}

export default async function EmployeesPage({ searchParams }: EmployeesPageProps) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  // Check permissions
  if (!["ADMIN", "MANAGER"].includes(session.user.role)) {
    redirect("/403");
  }

  const page = parseInt(searchParams.page || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  // Build query
  let query = db.select({
    employee: employees,
    department: departments,
    position: positions,
  })
    .from(employees)
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .leftJoin(positions, eq(employees.positionId, positions.id))
    .limit(limit)
    .offset(offset)
    .orderBy(desc(employees.createdAt));

  // Apply filters
  if (searchParams.search) {
    query = query.where(
      or(
        like(employees.name, `%${searchParams.search}%`),
        like(employees.email, `%${searchParams.search}%`),
        eq(employees.employeeNumber, searchParams.search)
      )
    );
  }

  if (searchParams.departmentId) {
    query = query.where(eq(employees.departmentId, searchParams.departmentId));
  }

  const employeesList = await query;
  const total = employeesList.length; // Simplified, should be separate count query

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">직원 관리</h1>
          <p className="text-muted-foreground mt-2">
            전체 직원 정보를 조회하고 관리합니다
          </p>
        </div>
        {session.user.role === "ADMIN" && (
          <Link href="/employees/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              신규 등록
            </Button>
          </Link>
        )}
      </div>

      <EmployeeSearchBar />

      <EmployeesTable
        employees={employeesList}
        total={total}
        page={page}
        limit={limit}
      />
    </div>
  );
}
```

**Props**:
```typescript
interface EmployeesPageProps {
  searchParams: {
    page?: string;
    search?: string;
    departmentId?: string;
    positionId?: string;
    status?: string;
  };
}
```

**Child Components**:
- `EmployeeSearchBar` (Client Component)
- `EmployeesTable` (Client Component)
- `Button`

---

### 2.5 Employee Detail Page (`src/app/employees/[id]/page.tsx`)

**Type**: Server Component

```typescript
import { getServerSession } from "next-auth/next";
import { redirect, notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { employees, departments, positions, attendance, leaves } from "@/db/schema";
import { eq } from "drizzle-orm";
import { EmployeeProfile } from "@/components/employees/employee-profile";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AttendanceHistory } from "@/components/attendance/attendance-history";
import { LeaveHistory } from "@/components/leaves/leave-history";

interface EmployeeDetailPageProps {
  params: {
    id: string;
  };
}

export default async function EmployeeDetailPage({ params }: EmployeeDetailPageProps) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  // Fetch employee data
  const employeeData = await db.select({
    employee: employees,
    department: departments,
    position: positions,
  })
    .from(employees)
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .leftJoin(positions, eq(employees.positionId, positions.id))
    .where(eq(employees.id, params.id))
    .limit(1);

  if (employeeData.length === 0) {
    notFound();
  }

  const employee = employeeData[0];

  // Permission check
  const isOwnProfile = session.user.id === params.id;
  const hasAccess = ["ADMIN", "MANAGER"].includes(session.user.role) || isOwnProfile;

  if (!hasAccess) {
    redirect("/403");
  }

  // Fetch recent attendance (last 7 days)
  const recentAttendance = await db.select()
    .from(attendance)
    .where(eq(attendance.employeeId, params.id))
    .orderBy(desc(attendance.date))
    .limit(7);

  // Fetch leave history
  const leaveHistory = await db.select()
    .from(leaves)
    .where(eq(leaves.employeeId, params.id))
    .orderBy(desc(leaves.createdAt))
    .limit(10);

  return (
    <div className="container mx-auto py-8">
      <EmployeeProfile employee={employee} />

      <Tabs defaultValue="info" className="mt-8">
        <TabsList>
          <TabsTrigger value="info">기본 정보</TabsTrigger>
          <TabsTrigger value="attendance">근태 기록</TabsTrigger>
          <TabsTrigger value="leaves">휴가 내역</TabsTrigger>
          {session.user.role === "ADMIN" && (
            <TabsTrigger value="salary">급여 정보</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="info">
          {/* Employee info details */}
        </TabsContent>

        <TabsContent value="attendance">
          <AttendanceHistory records={recentAttendance} />
        </TabsContent>

        <TabsContent value="leaves">
          <LeaveHistory leaves={leaveHistory} />
        </TabsContent>

        {session.user.role === "ADMIN" && (
          <TabsContent value="salary">
            {/* Salary information */}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
```

**Props**:
```typescript
interface EmployeeDetailPageProps {
  params: {
    id: string;
  };
}
```

**Child Components**:
- `EmployeeProfile`
- `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`
- `AttendanceHistory`
- `LeaveHistory`

---

### 2.6 Attendance Page (`src/app/attendance/page.tsx`)

**Type**: Server Component with Client Components

```typescript
import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { attendance } from "@/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import { CheckInOutButtons } from "@/components/attendance/check-in-out-buttons";
import { AttendanceCalendar } from "@/components/attendance/attendance-calendar";
import { AttendanceStats } from "@/components/attendance/attendance-stats";
import { startOfMonth, endOfMonth } from "date-fns";

export default async function AttendancePage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  // Fetch current month attendance
  const monthlyAttendance = await db.select()
    .from(attendance)
    .where(
      and(
        eq(attendance.employeeId, session.user.id),
        gte(attendance.date, monthStart.toISOString()),
        lte(attendance.date, monthEnd.toISOString())
      )
    );

  // Check if already checked in today
  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = monthlyAttendance.find(
    record => record.date.split('T')[0] === today
  );

  const hasCheckedIn = !!todayAttendance?.checkIn;
  const hasCheckedOut = !!todayAttendance?.checkOut;

  // Calculate stats
  const stats = {
    totalDays: monthlyAttendance.length,
    lateDays: monthlyAttendance.filter(r => r.status === "LATE").length,
    earlyLeaveDays: monthlyAttendance.filter(r => r.status === "EARLY_LEAVE").length,
    absentDays: monthlyAttendance.filter(r => r.status === "ABSENT").length,
    averageWorkHours: monthlyAttendance.reduce((sum, r) => sum + (r.workHours || 0), 0) / monthlyAttendance.length,
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">근태 관리</h1>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
        <CheckInOutButtons
          hasCheckedIn={hasCheckedIn}
          hasCheckedOut={hasCheckedOut}
          todayAttendance={todayAttendance}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <AttendanceStats stats={stats} />
      </div>

      <AttendanceCalendar records={monthlyAttendance} />
    </div>
  );
}
```

**Child Components**:
- `CheckInOutButtons` (Client Component)
- `AttendanceCalendar` (Client Component)
- `AttendanceStats` (Server Component)

---

### 2.7 Leaves Page (`src/app/leaves/page.tsx`)

**Type**: Server Component

```typescript
import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { leaves, employees } from "@/db/schema";
import { eq, or, and } from "drizzle-orm";
import { LeaveRequestButton } from "@/components/leaves/leave-request-button";
import { LeaveRequestsTable } from "@/components/leaves/leave-requests-table";
import { RemainingLeaveCard } from "@/components/leaves/remaining-leave-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default async function LeavesPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  // Fetch employee data for annual leave
  const employee = await db.select()
    .from(employees)
    .where(eq(employees.id, session.user.id))
    .limit(1);

  const remainingLeave = employee[0]?.annualLeave || 0;

  // Fetch leave requests
  let myLeaves, pendingLeaves, allLeaves;

  if (session.user.role === "ADMIN" || session.user.role === "MANAGER") {
    // Managers can see pending approvals
    myLeaves = await db.select()
      .from(leaves)
      .where(eq(leaves.employeeId, session.user.id))
      .orderBy(desc(leaves.createdAt));

    pendingLeaves = await db.select({
      leave: leaves,
      employee: employees,
    })
      .from(leaves)
      .leftJoin(employees, eq(leaves.employeeId, employees.id))
      .where(eq(leaves.status, "PENDING"))
      .orderBy(desc(leaves.createdAt));

    if (session.user.role === "ADMIN") {
      allLeaves = await db.select({
        leave: leaves,
        employee: employees,
      })
        .from(leaves)
        .leftJoin(employees, eq(leaves.employeeId, employees.id))
        .orderBy(desc(leaves.createdAt));
    }
  } else {
    // Regular employees see only their leaves
    myLeaves = await db.select()
      .from(leaves)
      .where(eq(leaves.employeeId, session.user.id))
      .orderBy(desc(leaves.createdAt));
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">휴가 관리</h1>
          <p className="text-muted-foreground mt-2">
            휴가를 신청하고 현황을 확인합니다
          </p>
        </div>
        <LeaveRequestButton remainingLeave={remainingLeave} />
      </div>

      <div className="grid gap-6 mb-8">
        <RemainingLeaveCard remainingLeave={remainingLeave} />
      </div>

      <Tabs defaultValue="my-leaves">
        <TabsList>
          <TabsTrigger value="my-leaves">내 휴가</TabsTrigger>
          {(session.user.role === "ADMIN" || session.user.role === "MANAGER") && (
            <TabsTrigger value="pending">
              승인 대기
              {pendingLeaves && pendingLeaves.length > 0 && (
                <Badge className="ml-2">{pendingLeaves.length}</Badge>
              )}
            </TabsTrigger>
          )}
          {session.user.role === "ADMIN" && (
            <TabsTrigger value="all">전체 휴가</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="my-leaves">
          <LeaveRequestsTable leaves={myLeaves} showActions={false} />
        </TabsContent>

        {(session.user.role === "ADMIN" || session.user.role === "MANAGER") && (
          <TabsContent value="pending">
            <LeaveRequestsTable leaves={pendingLeaves} showActions={true} />
          </TabsContent>
        )}

        {session.user.role === "ADMIN" && (
          <TabsContent value="all">
            <LeaveRequestsTable leaves={allLeaves} showActions={false} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
```

**Child Components**:
- `LeaveRequestButton` (Client Component)
- `RemainingLeaveCard`
- `LeaveRequestsTable` (Client Component)
- `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`
- `Badge`

---

## 3. Shared Components

### 3.1 Navigation Components

#### 3.1.1 Sidebar (`src/components/navigation/sidebar.tsx`)

**Type**: Client Component

```typescript
"use client";

import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  Home,
  Users,
  Building2,
  Briefcase,
  Network,
  Calendar,
  Plane,
  DollarSign,
  ClipboardCheck,
  Bell,
  Settings,
  FileText,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  roles?: string[]; // Allowed roles
}

const navItems: NavItem[] = [
  { title: "대시보드", href: "/", icon: Home },
  { title: "직원 관리", href: "/employees", icon: Users, roles: ["ADMIN", "MANAGER"] },
  { title: "부서 관리", href: "/departments", icon: Building2, roles: ["ADMIN"] },
  { title: "직급 관리", href: "/positions", icon: Briefcase, roles: ["ADMIN"] },
  { title: "조직도", href: "/organization", icon: Network },
  { title: "근태 관리", href: "/attendance", icon: Calendar },
  { title: "휴가 관리", href: "/leaves", icon: Plane },
  { title: "급여 관리", href: "/salaries", icon: DollarSign, roles: ["ADMIN"] },
  { title: "인사 평가", href: "/evaluations", icon: ClipboardCheck, roles: ["ADMIN", "MANAGER"] },
  { title: "공지사항", href: "/announcements", icon: Bell },
  { title: "활동 로그", href: "/audit-logs", icon: FileText, roles: ["ADMIN"] },
  { title: "설정", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const userRole = session?.user?.role;

  // Filter nav items based on role
  const filteredNavItems = navItems.filter(item => {
    if (!item.roles) return true; // No role restriction
    return item.roles.includes(userRole || "");
  });

  return (
    <div className="hidden md:flex h-full w-64 flex-col fixed left-0 top-0 bg-white dark:bg-gray-900 border-r">
      <div className="p-6">
        <div className="flex items-center gap-2">
          <Building2 className="h-8 w-8 text-primary" />
          <span className="text-xl font-bold">HR System</span>
        </div>
      </div>

      <ScrollArea className="flex-1 px-4">
        <nav className="flex flex-col gap-1">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.title}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>
    </div>
  );
}
```

**Props**: None

**State**:
- `pathname` (from usePathname)
- `session` (from useSession)

**UI Components**:
- `ScrollArea`
- Icons from `lucide-react`

---

#### 3.1.2 Header (`src/components/navigation/header.tsx`)

**Type**: Client Component

```typescript
"use client";

import { useSession, signOut } from "next-auth/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Moon, Sun, LogOut, Settings, User } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";

export function Header() {
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  const userInitials = session?.user?.name
    ?.split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Mobile menu button */}
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="h-5 w-5" />
          </Button>

          <div>
            <p className="text-sm text-muted-foreground">안녕하세요,</p>
            <p className="font-semibold">{session?.user?.name}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Theme toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">테마 전환</span>
          </Button>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar>
                  <AvatarImage src={session?.user?.image || ""} alt={session?.user?.name || ""} />
                  <AvatarFallback>{userInitials}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{session?.user?.name}</p>
                  <p className="text-xs text-muted-foreground">{session?.user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/employees/${session?.user?.id}`}>
                  <User className="mr-2 h-4 w-4" />
                  내 프로필
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings className="mr-2 h-4 w-4" />
                  설정
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                로그아웃
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
```

**Props**: None

**State**:
- `session` (from useSession)
- `theme` (from useTheme)

**UI Components**:
- `Avatar`, `AvatarImage`, `AvatarFallback`
- `Button`
- `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, etc.

---

### 3.2 Layout Components

#### 3.2.1 Authenticated Layout (`src/components/layouts/authenticated-layout.tsx`)

**Type**: Client Component

```typescript
"use client";

import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/navigation/sidebar";
import { Header } from "@/components/navigation/header";

interface AuthenticatedLayoutProps {
  children: React.ReactNode;
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div>Loading...</div>;
  }

  if (status === "unauthenticated") {
    redirect("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden md:ml-64">
        <Header />
        <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
          {children}
        </main>
      </div>
    </div>
  );
}
```

**Props**:
```typescript
interface AuthenticatedLayoutProps {
  children: React.ReactNode;
}
```

---

### 3.3 Form Components

#### 3.3.1 Employee Form (`src/components/employees/employee-form.tsx`)

**Type**: Client Component

```typescript
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const employeeFormSchema = z.object({
  name: z.string().min(2, "이름은 최소 2자 이상이어야 합니다"),
  email: z.string().email("유효한 이메일을 입력하세요"),
  phone: z.string().optional(),
  departmentId: z.string().min(1, "부서를 선택하세요"),
  positionId: z.string().min(1, "직급을 선택하세요"),
  hireDate: z.date({
    required_error: "입사일을 선택하세요",
  }),
  salary: z.coerce.number().positive().optional(),
  annualLeave: z.coerce.number().min(0).optional(),
});

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

interface EmployeeFormProps {
  defaultValues?: Partial<EmployeeFormValues>;
  onSubmit: (values: EmployeeFormValues) => Promise<void>;
  departments: Array<{ id: string; name: string }>;
  positions: Array<{ id: string; name: string }>;
}

export function EmployeeForm({
  defaultValues,
  onSubmit,
  departments,
  positions,
}: EmployeeFormProps) {
  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: defaultValues || {
      annualLeave: 15,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>이름</FormLabel>
              <FormControl>
                <Input placeholder="홍길동" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>이메일</FormLabel>
              <FormControl>
                <Input type="email" placeholder="hong@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>전화번호</FormLabel>
              <FormControl>
                <Input placeholder="010-1234-5678" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="departmentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>부서</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="부서를 선택하세요" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="positionId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>직급</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="직급을 선택하세요" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {positions.map((pos) => (
                    <SelectItem key={pos.id} value={pos.id}>
                      {pos.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="hireDate"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>입사일</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full pl-3 text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      {field.value ? (
                        format(field.value, "PPP")
                      ) : (
                        <span>날짜를 선택하세요</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    disabled={(date) =>
                      date > new Date() || date < new Date("1900-01-01")
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="salary"
          render={({ field }) => (
            <FormItem>
              <FormLabel>급여</FormLabel>
              <FormControl>
                <Input type="number" placeholder="3000000" {...field} />
              </FormControl>
              <FormDescription>월 급여 (원)</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="annualLeave"
          render={({ field }) => (
            <FormItem>
              <FormLabel>연차</FormLabel>
              <FormControl>
                <Input type="number" placeholder="15" {...field} />
              </FormControl>
              <FormDescription>연간 사용 가능한 연차 일수</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline">
            취소
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "저장 중..." : "저장"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
```

**Props**:
```typescript
interface EmployeeFormProps {
  defaultValues?: Partial<EmployeeFormValues>;
  onSubmit: (values: EmployeeFormValues) => Promise<void>;
  departments: Array<{ id: string; name: string }>;
  positions: Array<{ id: string; name: string }>;
}
```

**State**:
- Form state managed by react-hook-form

**UI Components**:
- `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`, `FormDescription`
- `Input`
- `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`
- `Calendar`
- `Popover`, `PopoverTrigger`, `PopoverContent`
- `Button`

---

### 3.4 Chart Components

#### 3.4.1 Department Distribution Chart (`src/components/charts/department-chart.tsx`)

**Type**: Client Component

```typescript
"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface DepartmentChartProps {
  data: Array<{
    departmentName: string;
    count: number;
  }>;
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"];

export function DepartmentChart({ data }: DepartmentChartProps) {
  const chartData = data.map((item) => ({
    name: item.departmentName,
    value: item.count,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>부서별 인원 분포</CardTitle>
        <CardDescription>전체 직원의 부서별 분포를 나타냅니다</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
```

**Props**:
```typescript
interface DepartmentChartProps {
  data: Array<{
    departmentName: string;
    count: number;
  }>;
}
```

---

#### 3.4.2 Hiring Trend Chart (`src/components/charts/hiring-trend-chart.tsx`)

**Type**: Client Component

```typescript
"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface HiringTrendChartProps {
  data: Array<{
    month: string;
    hired: number;
    resigned: number;
  }>;
}

export function HiringTrendChart({ data }: HiringTrendChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>월별 입사/퇴사 현황</CardTitle>
        <CardDescription>최근 12개월 동안의 입사 및 퇴사 추이</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="hired"
              stroke="#8884d8"
              strokeWidth={2}
              name="입사"
            />
            <Line
              type="monotone"
              dataKey="resigned"
              stroke="#82ca9d"
              strokeWidth={2}
              name="퇴사"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
```

**Props**:
```typescript
interface HiringTrendChartProps {
  data: Array<{
    month: string;
    hired: number;
    resigned: number;
  }>;
}
```

---

## 4. UI Components (shadcn/ui)

### 4.1 Installed Components

All UI components are based on shadcn/ui and use Radix UI primitives. They are located in `src/components/ui/`.

**Installed Components**:
1. `alert-dialog.tsx` - Modal dialogs for confirmations
2. `avatar.tsx` - User avatars
3. `badge.tsx` - Status badges
4. `button.tsx` - Buttons with variants
5. `calendar.tsx` - Date picker calendar
6. `card.tsx` - Card containers
7. `dialog.tsx` - Modal dialogs
8. `dropdown-menu.tsx` - Dropdown menus
9. `input.tsx` - Text inputs
10. `label.tsx` - Form labels
11. `popover.tsx` - Popovers
12. `scroll-area.tsx` - Scrollable areas
13. `select.tsx` - Select dropdowns
14. `sheet.tsx` - Slide-out panels
15. `table.tsx` - Data tables
16. `tabs.tsx` - Tab navigation
17. `textarea.tsx` - Multi-line text inputs

### 4.2 Common Component Usage Examples

#### Button Component

```typescript
import { Button } from "@/components/ui/button";

// Variants
<Button variant="default">Default</Button>
<Button variant="destructive">Delete</Button>
<Button variant="outline">Cancel</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="link">Link</Button>

// Sizes
<Button size="default">Default</Button>
<Button size="sm">Small</Button>
<Button size="lg">Large</Button>
<Button size="icon">Icon</Button>
```

#### Card Component

```typescript
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";

<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
    <CardDescription>Card description text</CardDescription>
  </CardHeader>
  <CardContent>
    Main content
  </CardContent>
  <CardFooter>
    Footer content
  </CardFooter>
</Card>
```

#### Table Component

```typescript
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

<Table>
  <TableCaption>A list of employees</TableCaption>
  <TableHeader>
    <TableRow>
      <TableHead>Name</TableHead>
      <TableHead>Email</TableHead>
      <TableHead>Department</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    {employees.map((employee) => (
      <TableRow key={employee.id}>
        <TableCell>{employee.name}</TableCell>
        <TableCell>{employee.email}</TableCell>
        <TableCell>{employee.department.name}</TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>
```

---

## 5. Props Definitions

### 5.1 Common Interfaces

```typescript
// src/types/index.ts

// User/Session types
export interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
  role: "ADMIN" | "MANAGER" | "EMPLOYEE";
}

export interface Session {
  user: User;
  expires: string;
}

// Employee types
export interface Employee {
  id: string;
  employeeNumber: string;
  name: string;
  email: string;
  phone?: string;
  departmentId: string;
  positionId: string;
  hireDate: Date;
  resignationDate?: Date;
  status: "ACTIVE" | "RESIGNED";
  salary?: number;
  annualLeave: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmployeeWithRelations extends Employee {
  department: Department;
  position: Position;
}

// Department types
export interface Department {
  id: string;
  departmentCode: string;
  name: string;
  parentDepartmentId?: string;
  managerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DepartmentWithChildren extends Department {
  children: DepartmentWithChildren[];
  employeeCount: number;
  manager?: Employee;
}

// Position types
export interface Position {
  id: string;
  positionCode: string;
  name: string;
  level: number;
  defaultAnnualLeave: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PositionWithCount extends Position {
  employeeCount: number;
}

// Attendance types
export interface Attendance {
  id: string;
  employeeId: string;
  date: Date;
  checkIn?: Date;
  checkOut?: Date;
  workHours?: number;
  status: "PRESENT" | "LATE" | "EARLY_LEAVE" | "ABSENT";
  createdAt: Date;
  updatedAt: Date;
}

export interface AttendanceStats {
  totalDays: number;
  lateDays: number;
  earlyLeaveDays: number;
  absentDays: number;
  averageWorkHours: number;
}

// Leave types
export interface Leave {
  id: string;
  employeeId: string;
  leaveType: "ANNUAL" | "HALF_MORNING" | "HALF_AFTERNOON" | "SICK" | "FAMILY";
  startDate: Date;
  endDate: Date;
  days: number;
  reason?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  approverId?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LeaveWithEmployee extends Leave {
  employee: Employee;
  approver?: Employee;
}

// Salary types
export interface Salary {
  id: string;
  employeeId: string;
  yearMonth: string;
  baseSalary: number;
  mealAllowance: number;
  transportAllowance: number;
  tax: number;
  netSalary: number;
  createdAt: Date;
  updatedAt: Date;
}

// Evaluation types
export interface Evaluation {
  id: string;
  employeeId: string;
  evaluatorId: string;
  year: number;
  quarter: number;
  performanceScore: number;
  attitudeScore: number;
  collaborationScore: number;
  developmentScore: number;
  totalScore: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Announcement types
export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AnnouncementWithAuthor extends Announcement {
  author: Employee;
}

// Audit Log types
export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  target: string;
  details?: Record<string, any>;
  ipAddress?: string;
  createdAt: Date;
}

export interface AuditLogWithUser extends AuditLog {
  user: Employee;
}

// Dashboard stats
export interface AdminDashboardStats {
  totalEmployees: number;
  activeEmployees: number;
  resignedEmployees: number;
  pendingLeaves: number;
  departmentDistribution: Array<{
    departmentName: string;
    count: number;
  }>;
  monthlyHiring: Array<{
    month: string;
    hired: number;
    resigned: number;
  }>;
  recentLogs: AuditLog[];
}

export interface EmployeeDashboardStats {
  attendanceSummary: {
    thisMonthDays: number;
    lateDays: number;
  };
  remainingLeave: number;
  recentLeaves: Leave[];
  recentAnnouncements: Announcement[];
}

// Pagination
export interface PaginationProps {
  total: number;
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```

### 5.2 Component Props

```typescript
// Navigation
export interface SidebarProps {
  // No props, uses session internally
}

export interface HeaderProps {
  // No props, uses session internally
}

// Forms
export interface EmployeeFormProps {
  defaultValues?: Partial<EmployeeFormValues>;
  onSubmit: (values: EmployeeFormValues) => Promise<void>;
  departments: Array<{ id: string; name: string }>;
  positions: Array<{ id: string; name: string }>;
}

export interface LeaveRequestFormProps {
  onSubmit: (values: LeaveFormValues) => Promise<void>;
  remainingLeave: number;
}

// Tables
export interface EmployeesTableProps {
  employees: EmployeeWithRelations[];
  total: number;
  page: number;
  limit: number;
}

export interface LeaveRequestsTableProps {
  leaves: LeaveWithEmployee[];
  showActions: boolean;
}

// Charts
export interface DepartmentChartProps {
  data: Array<{
    departmentName: string;
    count: number;
  }>;
}

export interface HiringTrendChartProps {
  data: Array<{
    month: string;
    hired: number;
    resigned: number;
  }>;
}

// Attendance
export interface CheckInOutButtonsProps {
  hasCheckedIn: boolean;
  hasCheckedOut: boolean;
  todayAttendance?: Attendance;
}

export interface AttendanceCalendarProps {
  records: Attendance[];
}

export interface AttendanceStatsProps {
  stats: AttendanceStats;
}

// Dashboard
export interface AdminDashboardProps {
  stats: AdminDashboardStats;
}

export interface EmployeeDashboardProps {
  stats: EmployeeDashboardStats;
  user: User;
}
```

### 5.3 Event Handler Signatures

```typescript
// Form handlers
export type FormSubmitHandler<T> = (values: T) => Promise<void>;
export type FormErrorHandler = (error: Error) => void;

// Click handlers
export type ClickHandler = (event: React.MouseEvent<HTMLButtonElement>) => void;
export type AsyncClickHandler = (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;

// Change handlers
export type InputChangeHandler = (event: React.ChangeEvent<HTMLInputElement>) => void;
export type SelectChangeHandler = (value: string) => void;
export type DateChangeHandler = (date: Date | undefined) => void;

// Common handlers
export interface FormHandlers<T> {
  onSubmit: FormSubmitHandler<T>;
  onCancel?: () => void;
  onError?: FormErrorHandler;
}

export interface TableActionHandlers<T> {
  onView?: (item: T) => void;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => Promise<void>;
}
```

---

## 6. File Structure

### 6.1 Complete Directory Tree

```
C:\workspace\prj20060203\day44-hr-system\
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # Root layout with providers
│   │   ├── page.tsx                    # Dashboard page
│   │   ├── globals.css                 # Global styles
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   └── [...nextauth]/
│   │   │   │       └── route.ts        # NextAuth API routes
│   │   │   ├── employees/
│   │   │   │   ├── route.ts            # GET, POST /api/employees
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts        # GET, PATCH, DELETE /api/employees/[id]
│   │   │   ├── departments/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts
│   │   │   ├── positions/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts
│   │   │   ├── attendance/
│   │   │   │   ├── route.ts
│   │   │   │   ├── check-in/
│   │   │   │   │   └── route.ts
│   │   │   │   └── check-out/
│   │   │   │       └── route.ts
│   │   │   ├── leaves/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/
│   │   │   │       ├── approve/
│   │   │   │       │   └── route.ts
│   │   │   │       └── reject/
│   │   │   │           └── route.ts
│   │   │   ├── salaries/
│   │   │   │   └── route.ts
│   │   │   ├── evaluations/
│   │   │   │   └── route.ts
│   │   │   ├── announcements/
│   │   │   │   └── route.ts
│   │   │   ├── audit-logs/
│   │   │   │   └── route.ts
│   │   │   └── dashboard/
│   │   │       └── stats/
│   │   │           └── route.ts
│   │   ├── login/
│   │   │   └── page.tsx                # Login page
│   │   ├── employees/
│   │   │   ├── page.tsx                # Employees list
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx            # Employee detail
│   │   │   └── new/
│   │   │       └── page.tsx            # Create employee
│   │   ├── departments/
│   │   │   └── page.tsx                # Departments management
│   │   ├── positions/
│   │   │   └── page.tsx                # Positions management
│   │   ├── organization/
│   │   │   └── page.tsx                # Organization chart
│   │   ├── attendance/
│   │   │   └── page.tsx                # Attendance management
│   │   ├── leaves/
│   │   │   └── page.tsx                # Leave management
│   │   ├── salaries/
│   │   │   └── page.tsx                # Salary management
│   │   ├── evaluations/
│   │   │   └── page.tsx                # Evaluations
│   │   ├── announcements/
│   │   │   └── page.tsx                # Announcements
│   │   ├── audit-logs/
│   │   │   └── page.tsx                # Audit logs
│   │   └── settings/
│   │       └── page.tsx                # Settings
│   ├── components/
│   │   ├── ui/                         # shadcn/ui components
│   │   │   ├── alert-dialog.tsx
│   │   │   ├── avatar.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── button.tsx
│   │   │   ├── calendar.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── popover.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── select.tsx
│   │   │   ├── sheet.tsx
│   │   │   ├── table.tsx
│   │   │   ├── tabs.tsx
│   │   │   └── textarea.tsx
│   │   ├── navigation/
│   │   │   ├── sidebar.tsx             # Main sidebar navigation
│   │   │   ├── header.tsx              # Top header bar
│   │   │   └── mobile-nav.tsx          # Mobile navigation
│   │   ├── layouts/
│   │   │   ├── authenticated-layout.tsx
│   │   │   └── page-header.tsx
│   │   ├── providers/
│   │   │   ├── session-provider.tsx
│   │   │   └── theme-provider.tsx
│   │   ├── dashboard/
│   │   │   ├── admin-dashboard.tsx
│   │   │   ├── employee-dashboard.tsx
│   │   │   ├── stats-card.tsx
│   │   │   └── recent-activities.tsx
│   │   ├── employees/
│   │   │   ├── employee-form.tsx
│   │   │   ├── employee-profile.tsx
│   │   │   ├── employees-table.tsx
│   │   │   ├── employee-search-bar.tsx
│   │   │   └── employee-filters.tsx
│   │   ├── departments/
│   │   │   ├── department-form.tsx
│   │   │   ├── department-tree.tsx
│   │   │   └── department-card.tsx
│   │   ├── positions/
│   │   │   ├── position-form.tsx
│   │   │   └── positions-table.tsx
│   │   ├── organization/
│   │   │   ├── organization-tree.tsx
│   │   │   ├── tree-node.tsx
│   │   │   └── employee-list-panel.tsx
│   │   ├── attendance/
│   │   │   ├── check-in-out-buttons.tsx
│   │   │   ├── attendance-calendar.tsx
│   │   │   ├── attendance-stats.tsx
│   │   │   └── attendance-history.tsx
│   │   ├── leaves/
│   │   │   ├── leave-request-form.tsx
│   │   │   ├── leave-request-button.tsx
│   │   │   ├── leave-requests-table.tsx
│   │   │   ├── remaining-leave-card.tsx
│   │   │   ├── leave-history.tsx
│   │   │   └── approval-actions.tsx
│   │   ├── salaries/
│   │   │   ├── salary-form.tsx
│   │   │   └── salary-table.tsx
│   │   ├── evaluations/
│   │   │   ├── evaluation-form.tsx
│   │   │   └── evaluations-table.tsx
│   │   ├── announcements/
│   │   │   ├── announcement-form.tsx
│   │   │   └── announcements-list.tsx
│   │   └── charts/
│   │       ├── department-chart.tsx
│   │       ├── hiring-trend-chart.tsx
│   │       └── attendance-chart.tsx
│   ├── lib/
│   │   ├── utils.ts                    # Utility functions (cn, etc.)
│   │   ├── auth.ts                     # NextAuth configuration
│   │   ├── validations.ts              # Zod schemas
│   │   └── date-utils.ts               # Date formatting utilities
│   ├── db/
│   │   ├── index.ts                    # Database connection
│   │   ├── schema.ts                   # Drizzle schema definitions
│   │   └── migrations/                 # Database migrations
│   │       └── 0000_initial.sql
│   └── types/
│       └── index.ts                    # TypeScript type definitions
├── specs/
│   ├── SRS.md                          # Software Requirements Specification
│   ├── COMPONENTS.md                   # This file
│   ├── DATABASE.md                     # Database schema documentation
│   └── ARCHITECTURE.md                 # System architecture
├── public/
│   ├── next.svg
│   └── vercel.svg
├── components.json                     # shadcn/ui config
├── drizzle.config.ts                   # Drizzle ORM config
├── middleware.ts                       # Next.js middleware (auth)
├── next.config.ts                      # Next.js configuration
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## 7. Data Fetching Strategy

### 7.1 Server Components (Default)

Use Server Components for:
- Pages that need authentication checks
- Data fetching from database
- Static or mostly static content
- SEO-important pages

**Example**:
```typescript
// src/app/employees/page.tsx
export default async function EmployeesPage() {
  const session = await getServerSession(authOptions);
  const employees = await db.select().from(employees);

  return <EmployeesTable employees={employees} />;
}
```

**Benefits**:
- No client-side JavaScript for data fetching
- Better performance
- Automatic request deduplication
- Streaming and suspense support

---

### 7.2 Client Components

Use Client Components for:
- Interactive UI (forms, buttons)
- State management
- Browser-only APIs
- Event handlers

**Mark with "use client"**:
```typescript
"use client";

import { useState } from "react";

export function EmployeeForm() {
  const [isLoading, setIsLoading] = useState(false);
  // ...
}
```

---

### 7.3 Server Actions

Use Server Actions for mutations (create, update, delete):

```typescript
// src/app/employees/actions.ts
"use server";

import { db } from "@/db";
import { employees } from "@/db/schema";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function createEmployee(data: EmployeeFormValues) {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  // Generate employee number
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
  const count = await db.select({ count: count() }).from(employees);
  const employeeNumber = `EMP-${today}-${String(count[0].count + 1).padStart(4, '0')}`;

  // Insert employee
  await db.insert(employees).values({
    ...data,
    employeeNumber,
    status: "ACTIVE",
  });

  revalidatePath("/employees");
}

export async function updateEmployee(id: string, data: Partial<EmployeeFormValues>) {
  const session = await getServerSession(authOptions);

  if (!session) {
    throw new Error("Unauthorized");
  }

  // Permission check
  const canEdit = session.user.role === "ADMIN" || session.user.id === id;
  if (!canEdit) {
    throw new Error("Unauthorized");
  }

  await db.update(employees)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(employees.id, id));

  revalidatePath("/employees");
  revalidatePath(`/employees/${id}`);
}

export async function deleteEmployee(id: string) {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  // Soft delete
  await db.update(employees)
    .set({
      status: "RESIGNED",
      resignationDate: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(employees.id, id));

  revalidatePath("/employees");
}
```

**Client Component Usage**:
```typescript
"use client";

import { createEmployee } from "@/app/employees/actions";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function EmployeeForm() {
  const router = useRouter();

  const handleSubmit = async (values: EmployeeFormValues) => {
    try {
      await createEmployee(values);
      toast.success("직원이 등록되었습니다");
      router.push("/employees");
    } catch (error) {
      toast.error("직원 등록에 실패했습니다");
    }
  };

  return <EmployeeFormComponent onSubmit={handleSubmit} />;
}
```

---

### 7.4 API Routes (Alternative)

For cases where Server Actions don't fit (external API calls, webhooks):

```typescript
// src/app/api/employees/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { employees } from "@/db/schema";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;

  const employeesList = await db.select()
    .from(employees)
    .limit(limit)
    .offset(offset);

  return NextResponse.json({
    data: employeesList,
    page,
    limit,
    total: employeesList.length,
  });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json();

  // Validate with Zod
  const validatedData = employeeSchema.parse(body);

  const result = await db.insert(employees).values(validatedData);

  return NextResponse.json(result, { status: 201 });
}
```

---

### 7.5 Data Fetching Patterns Summary

| Pattern | Use Case | Example |
|---------|----------|---------|
| **Server Component** | Initial page load, SEO | Dashboard, Employee List |
| **Client Component** | Interactive UI, forms | Employee Form, Search Bar |
| **Server Actions** | Mutations (CRUD) | Create/Update/Delete employees |
| **API Routes** | External integrations, webhooks | Payment webhooks, third-party APIs |
| **Middleware** | Authentication, redirects | Protected routes |

---

## 8. State Management Strategy

### 8.1 Server State

Use Server Components and Server Actions for server state:
- No client-side state management needed
- Automatic cache revalidation with `revalidatePath()`
- Type-safe with TypeScript

### 8.2 Client State

For client-only state, use React hooks:
- `useState` for local component state
- `useContext` for shared state (theme, etc.)
- `useReducer` for complex state logic

### 8.3 Form State

Use `react-hook-form` with Zod validation:
```typescript
const form = useForm<EmployeeFormValues>({
  resolver: zodResolver(employeeFormSchema),
  defaultValues,
});
```

---

## 9. Testing Strategy

### 9.1 Component Testing

Test each component in isolation:

```typescript
// src/components/employees/__tests__/employee-form.test.tsx
import { render, screen } from "@testing-library/react";
import { EmployeeForm } from "../employee-form";

describe("EmployeeForm", () => {
  it("renders all form fields", () => {
    render(
      <EmployeeForm
        departments={[]}
        positions={[]}
        onSubmit={async () => {}}
      />
    );

    expect(screen.getByLabelText("이름")).toBeInTheDocument();
    expect(screen.getByLabelText("이메일")).toBeInTheDocument();
  });

  it("validates required fields", async () => {
    // Test validation logic
  });
});
```

### 9.2 E2E Testing

Use Playwright for end-to-end tests:

```typescript
// tests/employees.spec.ts
import { test, expect } from "@playwright/test";

test("create new employee", async ({ page }) => {
  await page.goto("/login");
  // Login flow
  await page.goto("/employees/new");
  await page.fill('input[name="name"]', "홍길동");
  await page.fill('input[name="email"]', "hong@example.com");
  // Fill other fields
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL(/\/employees$/);
  await expect(page.locator("text=홍길동")).toBeVisible();
});
```

---

## 10. Performance Optimization

### 10.1 Code Splitting

Use dynamic imports for heavy components:

```typescript
import dynamic from "next/dynamic";

const HeavyChart = dynamic(() => import("@/components/charts/complex-chart"), {
  loading: () => <div>Loading chart...</div>,
  ssr: false, // Disable server-side rendering if needed
});
```

### 10.2 Image Optimization

Always use Next.js Image component:

```typescript
import Image from "next/image";

<Image
  src="/profile.jpg"
  alt="Profile"
  width={100}
  height={100}
  priority // For above-the-fold images
/>
```

### 10.3 Memoization

Use React memoization for expensive computations:

```typescript
import { useMemo } from "react";

const expensiveValue = useMemo(() => {
  return computeExpensiveValue(data);
}, [data]);
```

---

## 11. Accessibility (A11y)

### 11.1 ARIA Labels

Always provide accessible labels:

```typescript
<Button aria-label="직원 삭제">
  <Trash2 className="h-4 w-4" />
</Button>
```

### 11.2 Keyboard Navigation

Ensure all interactive elements are keyboard accessible:
- Use semantic HTML (`<button>`, `<a>`, `<input>`)
- Provide focus styles
- Support tab navigation

### 11.3 Color Contrast

Ensure sufficient color contrast:
- Use Tailwind's contrast utilities
- Test with Chrome DevTools Lighthouse

---

## 12. Error Handling

### 12.1 Error Boundaries

Create error boundaries for graceful error handling:

```typescript
// src/components/error-boundary.tsx
"use client";

import { useEffect } from "react";

export function ErrorBoundary({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h2 className="text-2xl font-bold mb-4">문제가 발생했습니다</h2>
      <p className="text-muted-foreground mb-4">{error.message}</p>
      <Button onClick={reset}>다시 시도</Button>
    </div>
  );
}
```

### 12.2 Toast Notifications

Use Sonner for user feedback:

```typescript
import { toast } from "sonner";

toast.success("직원이 등록되었습니다");
toast.error("직원 등록에 실패했습니다");
toast.loading("저장 중...");
```

---

## 변경 이력

| 버전 | 날짜 | 변경 내용 | 작성자 |
|------|------|-----------|--------|
| 1.0  | 2026-02-06 | 초안 작성 | AI Assistant |

---

**다음 단계**:
1. 각 컴포넌트 구현 시작 (P0 기능 우선)
2. UI 컴포넌트 스타일링 커스터마이징
3. Server Actions 구현
4. E2E 테스트 작성
