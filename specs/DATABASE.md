# HR 시스템 데이터베이스 명세서

## 문서 정보
- **프로젝트명**: 중소기업용 HR 관리 시스템
- **문서 버전**: 1.0
- **작성일**: 2026-02-06
- **데이터베이스**: Turso (LibSQL/SQLite)
- **ORM**: Drizzle ORM

---

## 목차
1. [ERD (Entity Relationship Diagram)](#1-erd-entity-relationship-diagram)
2. [Table Schemas](#2-table-schemas)
3. [Relationship Definitions](#3-relationship-definitions)
4. [Indexing Strategy](#4-indexing-strategy)
5. [Migration SQL](#5-migration-sql)
6. [Seed Data](#6-seed-data)

---

## 1. ERD (Entity Relationship Diagram)

```mermaid
erDiagram
    users ||--o{ employees : "has_profile"
    users ||--o{ audit_logs : "creates"

    departments ||--o{ departments : "parent_of"
    departments ||--o{ employees : "contains"
    departments ||--o| employees : "managed_by"

    positions ||--o{ employees : "assigned_to"

    employees ||--o{ attendance : "records"
    employees ||--o{ leaves : "requests"
    employees ||--o{ leaves : "approves"
    employees ||--o{ salaries : "receives"
    employees ||--o{ evaluations : "evaluated_as"
    employees ||--o{ evaluations : "evaluates_as"

    users ||--o{ announcements : "creates"

    users {
        string id PK
        string email UK "Unique email"
        string name
        string image
        enum role "ADMIN, MANAGER, EMPLOYEE"
        datetime createdAt
        datetime updatedAt
    }

    employees {
        string id PK
        string userId FK "nullable, references users.id"
        string employeeNumber UK "Unique employee number"
        string name
        string email UK "Unique email"
        string phone
        string departmentId FK "references departments.id"
        string positionId FK "references positions.id"
        date hireDate
        date resignationDate "nullable"
        enum status "ACTIVE, RESIGNED"
        decimal salary "nullable, sensitive"
        decimal annualLeave "default 15"
        datetime createdAt
        datetime updatedAt
    }

    departments {
        string id PK
        string departmentCode UK "Unique code"
        string name
        string parentDepartmentId FK "nullable, self-reference"
        string managerId FK "nullable, references employees.id"
        datetime createdAt
        datetime updatedAt
    }

    positions {
        string id PK
        string positionCode UK "Unique code"
        string name
        integer level "1-10, lower is higher rank"
        integer defaultAnnualLeave "10-25"
        datetime createdAt
        datetime updatedAt
    }

    attendance {
        string id PK
        string employeeId FK "references employees.id"
        date date UK "Unique per employee per day"
        datetime checkIn "nullable"
        datetime checkOut "nullable"
        decimal workHours "nullable, calculated"
        enum status "PRESENT, LATE, EARLY_LEAVE, ABSENT"
        datetime createdAt
        datetime updatedAt
    }

    leaves {
        string id PK
        string employeeId FK "references employees.id"
        enum leaveType "ANNUAL, HALF_MORNING, HALF_AFTERNOON, SICK, FAMILY"
        date startDate
        date endDate
        decimal days "calculated"
        text reason "nullable"
        enum status "PENDING, APPROVED, REJECTED"
        string approverId FK "nullable, references employees.id"
        datetime approvedAt "nullable"
        text rejectionReason "nullable"
        datetime createdAt
        datetime updatedAt
    }

    salaries {
        string id PK
        string employeeId FK "references employees.id"
        string yearMonth "YYYY-MM format"
        decimal baseSalary
        decimal mealAllowance "default 0"
        decimal transportAllowance "default 0"
        decimal tax "default 0"
        decimal netSalary "calculated"
        datetime createdAt
        datetime updatedAt
    }

    evaluations {
        string id PK
        string employeeId FK "references employees.id"
        string evaluatorId FK "references employees.id"
        string evaluationPeriod "YYYY-Q1, YYYY-Q2, etc"
        integer performanceScore "1-5"
        integer attitudeScore "1-5"
        integer collaborationScore "1-5"
        integer developmentScore "1-5"
        decimal totalScore "calculated average"
        text comments "nullable"
        datetime createdAt
        datetime updatedAt
    }

    announcements {
        string id PK
        string authorId FK "references users.id"
        string title
        text content
        boolean isPinned "default false"
        datetime createdAt
        datetime updatedAt
    }

    audit_logs {
        string id PK
        string userId FK "references users.id"
        enum action "CREATE, UPDATE, DELETE, LOGIN, LOGOUT, APPROVE, REJECT"
        string target "table name or resource"
        text details "JSON string"
        string ipAddress "nullable"
        datetime createdAt
    }
```

---

## 2. Table Schemas

Complete Drizzle ORM schema definitions for all 10 tables.

### 2.1 Users Table

```typescript
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable('users', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  image: text('image'),
  role: text('role', { enum: ['ADMIN', 'MANAGER', 'EMPLOYEE'] })
    .notNull()
    .default('EMPLOYEE'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  emailIdx: index('users_email_idx').on(table.email),
  roleIdx: index('users_role_idx').on(table.role),
}));
```

---

### 2.2 Employees Table

```typescript
import { sqliteTable, text, integer, real, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const employees = sqliteTable('employees', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  employeeNumber: text('employee_number').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  departmentId: text('department_id')
    .notNull()
    .references(() => departments.id, { onDelete: 'restrict' }),
  positionId: text('position_id')
    .notNull()
    .references(() => positions.id, { onDelete: 'restrict' }),
  hireDate: integer('hire_date', { mode: 'timestamp' }).notNull(),
  resignationDate: integer('resignation_date', { mode: 'timestamp' }),
  status: text('status', { enum: ['ACTIVE', 'RESIGNED'] })
    .notNull()
    .default('ACTIVE'),
  salary: real('salary'),
  annualLeave: real('annual_leave').notNull().default(15),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  employeeNumberIdx: uniqueIndex('employees_employee_number_idx').on(table.employeeNumber),
  emailIdx: uniqueIndex('employees_email_idx').on(table.email),
  departmentIdx: index('employees_department_id_idx').on(table.departmentId),
  positionIdx: index('employees_position_id_idx').on(table.positionId),
  statusIdx: index('employees_status_idx').on(table.status),
  hireDateIdx: index('employees_hire_date_idx').on(table.hireDate),
  userIdIdx: index('employees_user_id_idx').on(table.userId),
}));
```

---

### 2.3 Departments Table

```typescript
import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const departments = sqliteTable('departments', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  departmentCode: text('department_code').notNull().unique(),
  name: text('name').notNull(),
  parentDepartmentId: text('parent_department_id').references(
    () => departments.id,
    { onDelete: 'set null' }
  ),
  managerId: text('manager_id').references(() => employees.id, {
    onDelete: 'set null',
  }),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  departmentCodeIdx: uniqueIndex('departments_code_idx').on(table.departmentCode),
  parentDepartmentIdx: index('departments_parent_idx').on(table.parentDepartmentId),
  managerIdx: index('departments_manager_idx').on(table.managerId),
}));
```

---

### 2.4 Positions Table

```typescript
import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const positions = sqliteTable('positions', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  positionCode: text('position_code').notNull().unique(),
  name: text('name').notNull(),
  level: integer('level').notNull(),
  defaultAnnualLeave: integer('default_annual_leave').notNull().default(15),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  positionCodeIdx: uniqueIndex('positions_code_idx').on(table.positionCode),
  levelIdx: index('positions_level_idx').on(table.level),
}));
```

---

### 2.5 Attendance Table

```typescript
import { sqliteTable, text, integer, real, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const attendance = sqliteTable('attendance', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  employeeId: text('employee_id')
    .notNull()
    .references(() => employees.id, { onDelete: 'cascade' }),
  date: integer('date', { mode: 'timestamp' }).notNull(),
  checkIn: integer('check_in', { mode: 'timestamp' }),
  checkOut: integer('check_out', { mode: 'timestamp' }),
  workHours: real('work_hours'),
  status: text('status', {
    enum: ['PRESENT', 'LATE', 'EARLY_LEAVE', 'ABSENT'],
  })
    .notNull()
    .default('PRESENT'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  employeeDateIdx: uniqueIndex('attendance_employee_date_idx').on(
    table.employeeId,
    table.date
  ),
  employeeIdx: index('attendance_employee_id_idx').on(table.employeeId),
  dateIdx: index('attendance_date_idx').on(table.date),
  statusIdx: index('attendance_status_idx').on(table.status),
}));
```

---

### 2.6 Leaves Table

```typescript
import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const leaves = sqliteTable('leaves', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  employeeId: text('employee_id')
    .notNull()
    .references(() => employees.id, { onDelete: 'cascade' }),
  leaveType: text('leave_type', {
    enum: ['ANNUAL', 'HALF_MORNING', 'HALF_AFTERNOON', 'SICK', 'FAMILY'],
  }).notNull(),
  startDate: integer('start_date', { mode: 'timestamp' }).notNull(),
  endDate: integer('end_date', { mode: 'timestamp' }).notNull(),
  days: real('days').notNull(),
  reason: text('reason'),
  status: text('status', { enum: ['PENDING', 'APPROVED', 'REJECTED'] })
    .notNull()
    .default('PENDING'),
  approverId: text('approver_id').references(() => employees.id, {
    onDelete: 'set null',
  }),
  approvedAt: integer('approved_at', { mode: 'timestamp' }),
  rejectionReason: text('rejection_reason'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  employeeIdx: index('leaves_employee_id_idx').on(table.employeeId),
  statusIdx: index('leaves_status_idx').on(table.status),
  dateRangeIdx: index('leaves_date_range_idx').on(table.startDate, table.endDate),
  approverIdx: index('leaves_approver_id_idx').on(table.approverId),
}));
```

---

### 2.7 Salaries Table

```typescript
import { sqliteTable, text, integer, real, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const salaries = sqliteTable('salaries', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  employeeId: text('employee_id')
    .notNull()
    .references(() => employees.id, { onDelete: 'cascade' }),
  yearMonth: text('year_month').notNull(), // Format: YYYY-MM
  baseSalary: real('base_salary').notNull(),
  mealAllowance: real('meal_allowance').notNull().default(0),
  transportAllowance: real('transport_allowance').notNull().default(0),
  tax: real('tax').notNull().default(0),
  netSalary: real('net_salary').notNull(), // Calculated field
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  employeeYearMonthIdx: uniqueIndex('salaries_employee_yearmonth_idx').on(
    table.employeeId,
    table.yearMonth
  ),
  employeeIdx: index('salaries_employee_id_idx').on(table.employeeId),
  yearMonthIdx: index('salaries_yearmonth_idx').on(table.yearMonth),
}));
```

---

### 2.8 Evaluations Table

```typescript
import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const evaluations = sqliteTable('evaluations', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  employeeId: text('employee_id')
    .notNull()
    .references(() => employees.id, { onDelete: 'cascade' }),
  evaluatorId: text('evaluator_id')
    .notNull()
    .references(() => employees.id, { onDelete: 'cascade' }),
  evaluationPeriod: text('evaluation_period').notNull(), // Format: YYYY-Q1, YYYY-Q2
  performanceScore: integer('performance_score').notNull(),
  attitudeScore: integer('attitude_score').notNull(),
  collaborationScore: integer('collaboration_score').notNull(),
  developmentScore: integer('development_score').notNull(),
  totalScore: real('total_score').notNull(), // Average of scores
  comments: text('comments'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  employeeIdx: index('evaluations_employee_id_idx').on(table.employeeId),
  evaluatorIdx: index('evaluations_evaluator_id_idx').on(table.evaluatorId),
  periodIdx: index('evaluations_period_idx').on(table.evaluationPeriod),
}));
```

---

### 2.9 Announcements Table

```typescript
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const announcements = sqliteTable('announcements', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  authorId: text('author_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  isPinned: integer('is_pinned', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  authorIdx: index('announcements_author_id_idx').on(table.authorId),
  pinnedIdx: index('announcements_pinned_idx').on(table.isPinned),
  createdAtIdx: index('announcements_created_at_idx').on(table.createdAt),
}));
```

---

### 2.10 Audit Logs Table

```typescript
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const auditLogs = sqliteTable('audit_logs', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  action: text('action', {
    enum: ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT'],
  }).notNull(),
  target: text('target').notNull(), // Table name or resource identifier
  details: text('details'), // JSON string with additional information
  ipAddress: text('ip_address'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => ({
  userIdx: index('audit_logs_user_id_idx').on(table.userId),
  actionIdx: index('audit_logs_action_idx').on(table.action),
  targetIdx: index('audit_logs_target_idx').on(table.target),
  createdAtIdx: index('audit_logs_created_at_idx').on(table.createdAt),
}));
```

---

## 3. Relationship Definitions

Define all relationships using Drizzle ORM relations.

```typescript
import { relations } from 'drizzle-orm';

// Users Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  employee: one(employees, {
    fields: [users.id],
    references: [employees.userId],
  }),
  announcements: many(announcements),
  auditLogs: many(auditLogs),
}));

// Employees Relations
export const employeesRelations = relations(employees, ({ one, many }) => ({
  user: one(users, {
    fields: [employees.userId],
    references: [users.id],
  }),
  department: one(departments, {
    fields: [employees.departmentId],
    references: [departments.id],
  }),
  position: one(positions, {
    fields: [employees.positionId],
    references: [positions.id],
  }),
  attendance: many(attendance),
  leaves: many(leaves, {
    relationName: 'employeeLeaves',
  }),
  approvedLeaves: many(leaves, {
    relationName: 'approverLeaves',
  }),
  salaries: many(salaries),
  evaluations: many(evaluations, {
    relationName: 'employeeEvaluations',
  }),
  performedEvaluations: many(evaluations, {
    relationName: 'evaluatorEvaluations',
  }),
  managedDepartments: many(departments),
}));

// Departments Relations
export const departmentsRelations = relations(departments, ({ one, many }) => ({
  parentDepartment: one(departments, {
    fields: [departments.parentDepartmentId],
    references: [departments.id],
    relationName: 'departmentHierarchy',
  }),
  subDepartments: many(departments, {
    relationName: 'departmentHierarchy',
  }),
  manager: one(employees, {
    fields: [departments.managerId],
    references: [employees.id],
  }),
  employees: many(employees),
}));

// Positions Relations
export const positionsRelations = relations(positions, ({ many }) => ({
  employees: many(employees),
}));

// Attendance Relations
export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(employees, {
    fields: [attendance.employeeId],
    references: [employees.id],
  }),
}));

// Leaves Relations
export const leavesRelations = relations(leaves, ({ one }) => ({
  employee: one(employees, {
    fields: [leaves.employeeId],
    references: [employees.id],
    relationName: 'employeeLeaves',
  }),
  approver: one(employees, {
    fields: [leaves.approverId],
    references: [employees.id],
    relationName: 'approverLeaves',
  }),
}));

// Salaries Relations
export const salariesRelations = relations(salaries, ({ one }) => ({
  employee: one(employees, {
    fields: [salaries.employeeId],
    references: [employees.id],
  }),
}));

// Evaluations Relations
export const evaluationsRelations = relations(evaluations, ({ one }) => ({
  employee: one(employees, {
    fields: [evaluations.employeeId],
    references: [employees.id],
    relationName: 'employeeEvaluations',
  }),
  evaluator: one(employees, {
    fields: [evaluations.evaluatorId],
    references: [employees.id],
    relationName: 'evaluatorEvaluations',
  }),
}));

// Announcements Relations
export const announcementsRelations = relations(announcements, ({ one }) => ({
  author: one(users, {
    fields: [announcements.authorId],
    references: [users.id],
  }),
}));

// Audit Logs Relations
export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));
```

---

## 4. Indexing Strategy

### 4.1 Index Overview

Indexes are critical for query performance, especially for:
- Foreign key lookups
- Filtering and searching
- Sorting operations
- Unique constraints

### 4.2 Index Definitions by Table

#### Users Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `users_email_idx` | email | Unique | Email lookup, authentication |
| `users_role_idx` | role | Standard | Role-based filtering |

#### Employees Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `employees_employee_number_idx` | employeeNumber | Unique | Employee lookup by number |
| `employees_email_idx` | email | Unique | Email uniqueness and lookup |
| `employees_department_id_idx` | departmentId | Standard | Department filtering |
| `employees_position_id_idx` | positionId | Standard | Position filtering |
| `employees_status_idx` | status | Standard | Active/resigned filtering |
| `employees_hire_date_idx` | hireDate | Standard | Sorting by hire date |
| `employees_user_id_idx` | userId | Standard | User-employee linkage |

#### Departments Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `departments_code_idx` | departmentCode | Unique | Department code uniqueness |
| `departments_parent_idx` | parentDepartmentId | Standard | Hierarchy traversal |
| `departments_manager_idx` | managerId | Standard | Manager lookup |

#### Positions Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `positions_code_idx` | positionCode | Unique | Position code uniqueness |
| `positions_level_idx` | level | Standard | Sorting by level |

#### Attendance Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `attendance_employee_date_idx` | employeeId, date | Unique Composite | Prevent duplicate check-ins |
| `attendance_employee_id_idx` | employeeId | Standard | Employee attendance lookup |
| `attendance_date_idx` | date | Standard | Date-based queries |
| `attendance_status_idx` | status | Standard | Status filtering |

#### Leaves Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `leaves_employee_id_idx` | employeeId | Standard | Employee leave history |
| `leaves_status_idx` | status | Standard | Pending/approved filtering |
| `leaves_date_range_idx` | startDate, endDate | Composite | Date range overlap detection |
| `leaves_approver_id_idx` | approverId | Standard | Approver lookup |

#### Salaries Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `salaries_employee_yearmonth_idx` | employeeId, yearMonth | Unique Composite | One salary record per month |
| `salaries_employee_id_idx` | employeeId | Standard | Employee salary history |
| `salaries_yearmonth_idx` | yearMonth | Standard | Monthly salary queries |

#### Evaluations Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `evaluations_employee_id_idx` | employeeId | Standard | Employee evaluation history |
| `evaluations_evaluator_id_idx` | evaluatorId | Standard | Evaluator lookup |
| `evaluations_period_idx` | evaluationPeriod | Standard | Period-based queries |

#### Announcements Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `announcements_author_id_idx` | authorId | Standard | Author lookup |
| `announcements_pinned_idx` | isPinned | Standard | Pinned announcements first |
| `announcements_created_at_idx` | createdAt | Standard | Chronological sorting |

#### Audit Logs Table
| Index Name | Columns | Type | Purpose |
|------------|---------|------|---------|
| `audit_logs_user_id_idx` | userId | Standard | User activity lookup |
| `audit_logs_action_idx` | action | Standard | Action filtering |
| `audit_logs_target_idx` | target | Standard | Target resource lookup |
| `audit_logs_created_at_idx` | createdAt | Standard | Chronological sorting |

### 4.3 Performance Considerations

1. **Composite Indexes**
   - `attendance_employee_date_idx`: Ensures one attendance record per employee per day
   - `salaries_employee_yearmonth_idx`: Ensures one salary record per employee per month
   - `leaves_date_range_idx`: Optimizes date range overlap queries

2. **Unique Constraints**
   - Prevent duplicate data
   - Automatically create indexes in SQLite
   - Used for email, employee numbers, codes

3. **Foreign Key Indexes**
   - All foreign key columns are indexed
   - Speeds up JOIN operations
   - Essential for cascading deletes and updates

4. **Query Optimization**
   - Indexes on frequently filtered columns (status, role)
   - Indexes on frequently sorted columns (createdAt, hireDate)
   - Avoid over-indexing (each index has storage overhead)

5. **SQLite Specific**
   - SQLite automatically creates indexes for PRIMARY KEY and UNIQUE constraints
   - INTEGER PRIMARY KEY is optimized (ROWID alias)
   - Use EXPLAIN QUERY PLAN to verify index usage

---

## 5. Migration SQL

### 5.1 Initial Migration

Complete SQL for creating all tables with constraints and indexes.

```sql
-- Migration: 0001_create_initial_tables.sql
-- Created: 2026-02-06

-- Table: users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  image TEXT,
  role TEXT NOT NULL DEFAULT 'EMPLOYEE' CHECK(role IN ('ADMIN', 'MANAGER', 'EMPLOYEE')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX users_email_idx ON users(email);
CREATE INDEX users_role_idx ON users(role);

-- Table: departments
CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  department_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  parent_department_id TEXT,
  manager_id TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (parent_department_id) REFERENCES departments(id) ON DELETE SET NULL,
  FOREIGN KEY (manager_id) REFERENCES employees(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX departments_code_idx ON departments(department_code);
CREATE INDEX departments_parent_idx ON departments(parent_department_id);
CREATE INDEX departments_manager_idx ON departments(manager_id);

-- Table: positions
CREATE TABLE IF NOT EXISTS positions (
  id TEXT PRIMARY KEY,
  position_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  level INTEGER NOT NULL CHECK(level >= 1 AND level <= 10),
  default_annual_leave INTEGER NOT NULL DEFAULT 15 CHECK(default_annual_leave >= 10 AND default_annual_leave <= 25),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE UNIQUE INDEX positions_code_idx ON positions(position_code);
CREATE INDEX positions_level_idx ON positions(level);

-- Table: employees
CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  employee_number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  department_id TEXT NOT NULL,
  position_id TEXT NOT NULL,
  hire_date INTEGER NOT NULL,
  resignation_date INTEGER,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'RESIGNED')),
  salary REAL,
  annual_leave REAL NOT NULL DEFAULT 15,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX employees_employee_number_idx ON employees(employee_number);
CREATE UNIQUE INDEX employees_email_idx ON employees(email);
CREATE INDEX employees_user_id_idx ON employees(user_id);
CREATE INDEX employees_department_id_idx ON employees(department_id);
CREATE INDEX employees_position_id_idx ON employees(position_id);
CREATE INDEX employees_status_idx ON employees(status);
CREATE INDEX employees_hire_date_idx ON employees(hire_date);

-- Table: attendance
CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  date INTEGER NOT NULL,
  check_in INTEGER,
  check_out INTEGER,
  work_hours REAL,
  status TEXT NOT NULL DEFAULT 'PRESENT' CHECK(status IN ('PRESENT', 'LATE', 'EARLY_LEAVE', 'ABSENT')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX attendance_employee_date_idx ON attendance(employee_id, date);
CREATE INDEX attendance_employee_id_idx ON attendance(employee_id);
CREATE INDEX attendance_date_idx ON attendance(date);
CREATE INDEX attendance_status_idx ON attendance(status);

-- Table: leaves
CREATE TABLE IF NOT EXISTS leaves (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  leave_type TEXT NOT NULL CHECK(leave_type IN ('ANNUAL', 'HALF_MORNING', 'HALF_AFTERNOON', 'SICK', 'FAMILY')),
  start_date INTEGER NOT NULL,
  end_date INTEGER NOT NULL,
  days REAL NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'APPROVED', 'REJECTED')),
  approver_id TEXT,
  approved_at INTEGER,
  rejection_reason TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (approver_id) REFERENCES employees(id) ON DELETE SET NULL
);

CREATE INDEX leaves_employee_id_idx ON leaves(employee_id);
CREATE INDEX leaves_status_idx ON leaves(status);
CREATE INDEX leaves_date_range_idx ON leaves(start_date, end_date);
CREATE INDEX leaves_approver_id_idx ON leaves(approver_id);

-- Table: salaries
CREATE TABLE IF NOT EXISTS salaries (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  year_month TEXT NOT NULL,
  base_salary REAL NOT NULL,
  meal_allowance REAL NOT NULL DEFAULT 0,
  transport_allowance REAL NOT NULL DEFAULT 0,
  tax REAL NOT NULL DEFAULT 0,
  net_salary REAL NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX salaries_employee_yearmonth_idx ON salaries(employee_id, year_month);
CREATE INDEX salaries_employee_id_idx ON salaries(employee_id);
CREATE INDEX salaries_yearmonth_idx ON salaries(year_month);

-- Table: evaluations
CREATE TABLE IF NOT EXISTS evaluations (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  evaluator_id TEXT NOT NULL,
  evaluation_period TEXT NOT NULL,
  performance_score INTEGER NOT NULL CHECK(performance_score >= 1 AND performance_score <= 5),
  attitude_score INTEGER NOT NULL CHECK(attitude_score >= 1 AND attitude_score <= 5),
  collaboration_score INTEGER NOT NULL CHECK(collaboration_score >= 1 AND collaboration_score <= 5),
  development_score INTEGER NOT NULL CHECK(development_score >= 1 AND development_score <= 5),
  total_score REAL NOT NULL,
  comments TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (evaluator_id) REFERENCES employees(id) ON DELETE CASCADE
);

CREATE INDEX evaluations_employee_id_idx ON evaluations(employee_id);
CREATE INDEX evaluations_evaluator_id_idx ON evaluations(evaluator_id);
CREATE INDEX evaluations_period_idx ON evaluations(evaluation_period);

-- Table: announcements
CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  is_pinned INTEGER NOT NULL DEFAULT 0 CHECK(is_pinned IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX announcements_author_id_idx ON announcements(author_id);
CREATE INDEX announcements_pinned_idx ON announcements(is_pinned);
CREATE INDEX announcements_created_at_idx ON announcements(created_at);

-- Table: audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK(action IN ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT')),
  target TEXT NOT NULL,
  details TEXT,
  ip_address TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX audit_logs_user_id_idx ON audit_logs(user_id);
CREATE INDEX audit_logs_action_idx ON audit_logs(action);
CREATE INDEX audit_logs_target_idx ON audit_logs(target);
CREATE INDEX audit_logs_created_at_idx ON audit_logs(created_at);

-- Triggers for updated_at
CREATE TRIGGER users_updated_at AFTER UPDATE ON users
BEGIN
  UPDATE users SET updated_at = unixepoch() WHERE id = NEW.id;
END;

CREATE TRIGGER employees_updated_at AFTER UPDATE ON employees
BEGIN
  UPDATE employees SET updated_at = unixepoch() WHERE id = NEW.id;
END;

CREATE TRIGGER departments_updated_at AFTER UPDATE ON departments
BEGIN
  UPDATE departments SET updated_at = unixepoch() WHERE id = NEW.id;
END;

CREATE TRIGGER positions_updated_at AFTER UPDATE ON positions
BEGIN
  UPDATE positions SET updated_at = unixepoch() WHERE id = NEW.id;
END;

CREATE TRIGGER attendance_updated_at AFTER UPDATE ON attendance
BEGIN
  UPDATE attendance SET updated_at = unixepoch() WHERE id = NEW.id;
END;

CREATE TRIGGER leaves_updated_at AFTER UPDATE ON leaves
BEGIN
  UPDATE leaves SET updated_at = unixepoch() WHERE id = NEW.id;
END;

CREATE TRIGGER salaries_updated_at AFTER UPDATE ON salaries
BEGIN
  UPDATE salaries SET updated_at = unixepoch() WHERE id = NEW.id;
END;

CREATE TRIGGER evaluations_updated_at AFTER UPDATE ON evaluations
BEGIN
  UPDATE evaluations SET updated_at = unixepoch() WHERE id = NEW.id;
END;

CREATE TRIGGER announcements_updated_at AFTER UPDATE ON announcements
BEGIN
  UPDATE announcements SET updated_at = unixepoch() WHERE id = NEW.id;
END;
```

---

## 6. Seed Data

### 6.1 Sample Positions

```sql
-- Seed: positions
INSERT INTO positions (id, position_code, name, level, default_annual_leave, created_at, updated_at) VALUES
('pos-1', 'CEO', '대표이사', 1, 25, unixepoch(), unixepoch()),
('pos-2', 'CTO', '기술이사', 2, 23, unixepoch(), unixepoch()),
('pos-3', 'CFO', '재무이사', 2, 23, unixepoch(), unixepoch()),
('pos-4', 'DIR', '이사', 3, 22, unixepoch(), unixepoch()),
('pos-5', 'GM', '부장', 4, 20, unixepoch(), unixepoch()),
('pos-6', 'MGR', '과장', 5, 18, unixepoch(), unixepoch()),
('pos-7', 'SL', '대리', 6, 17, unixepoch(), unixepoch()),
('pos-8', 'SR', '주임', 7, 16, unixepoch(), unixepoch()),
('pos-9', 'JR', '사원', 8, 15, unixepoch(), unixepoch()),
('pos-10', 'INT', '인턴', 9, 10, unixepoch(), unixepoch());
```

### 6.2 Sample Departments

```sql
-- Seed: departments (root level)
INSERT INTO departments (id, department_code, name, parent_department_id, manager_id, created_at, updated_at) VALUES
('dept-1', 'HEAD', '본사', NULL, NULL, unixepoch(), unixepoch()),
('dept-2', 'DEV', '개발팀', 'dept-1', NULL, unixepoch(), unixepoch()),
('dept-3', 'HR', '인사팀', 'dept-1', NULL, unixepoch(), unixepoch()),
('dept-4', 'FIN', '재무팀', 'dept-1', NULL, unixepoch(), unixepoch()),
('dept-5', 'MKT', '마케팅팀', 'dept-1', NULL, unixepoch(), unixepoch());

-- Sub-departments
INSERT INTO departments (id, department_code, name, parent_department_id, manager_id, created_at, updated_at) VALUES
('dept-6', 'DEV-FE', '프론트엔드팀', 'dept-2', NULL, unixepoch(), unixepoch()),
('dept-7', 'DEV-BE', '백엔드팀', 'dept-2', NULL, unixepoch(), unixepoch()),
('dept-8', 'DEV-INFRA', '인프라팀', 'dept-2', NULL, unixepoch(), unixepoch());
```

### 6.3 Sample Admin User

```sql
-- Seed: admin user
INSERT INTO users (id, email, name, image, role, created_at, updated_at) VALUES
('user-admin', 'admin@company.com', 'System Administrator', NULL, 'ADMIN', unixepoch(), unixepoch());

-- Seed: admin employee
INSERT INTO employees (
  id, user_id, employee_number, name, email, phone,
  department_id, position_id, hire_date, status,
  salary, annual_leave, created_at, updated_at
) VALUES (
  'emp-admin', 'user-admin', 'EMP-20260101-0001',
  'System Administrator', 'admin@company.com', '010-0000-0000',
  'dept-1', 'pos-1', unixepoch('2025-01-01'), 'ACTIVE',
  100000000, 25, unixepoch(), unixepoch()
);

-- Update department manager
UPDATE departments SET manager_id = 'emp-admin' WHERE id = 'dept-1';
```

### 6.4 Sample Employees

```sql
-- Seed: sample employees
INSERT INTO employees (
  id, user_id, employee_number, name, email, phone,
  department_id, position_id, hire_date, status,
  salary, annual_leave, created_at, updated_at
) VALUES
-- Development Team
('emp-2', NULL, 'EMP-20250115-0002', '김개발', 'dev1@company.com', '010-1111-1111',
 'dept-2', 'pos-5', unixepoch('2025-01-15'), 'ACTIVE', 80000000, 20, unixepoch(), unixepoch()),
('emp-3', NULL, 'EMP-20250201-0003', '이프론트', 'dev2@company.com', '010-2222-2222',
 'dept-6', 'pos-7', unixepoch('2025-02-01'), 'ACTIVE', 55000000, 17, unixepoch(), unixepoch()),
('emp-4', NULL, 'EMP-20250201-0004', '박백엔드', 'dev3@company.com', '010-3333-3333',
 'dept-7', 'pos-7', unixepoch('2025-02-01'), 'ACTIVE', 55000000, 17, unixepoch(), unixepoch()),

-- HR Team
('emp-5', NULL, 'EMP-20250120-0005', '최인사', 'hr1@company.com', '010-4444-4444',
 'dept-3', 'pos-6', unixepoch('2025-01-20'), 'ACTIVE', 65000000, 18, unixepoch(), unixepoch()),

-- Finance Team
('emp-6', NULL, 'EMP-20250125-0006', '정재무', 'fin1@company.com', '010-5555-5555',
 'dept-4', 'pos-6', unixepoch('2025-01-25'), 'ACTIVE', 65000000, 18, unixepoch(), unixepoch()),

-- Marketing Team
('emp-7', NULL, 'EMP-20250210-0007', '강마케팅', 'mkt1@company.com', '010-6666-6666',
 'dept-5', 'pos-7', unixepoch('2025-02-10'), 'ACTIVE', 55000000, 17, unixepoch(), unixepoch());

-- Update department managers
UPDATE departments SET manager_id = 'emp-2' WHERE id = 'dept-2';
UPDATE departments SET manager_id = 'emp-5' WHERE id = 'dept-3';
UPDATE departments SET manager_id = 'emp-6' WHERE id = 'dept-4';
UPDATE departments SET manager_id = 'emp-3' WHERE id = 'dept-6';
UPDATE departments SET manager_id = 'emp-4' WHERE id = 'dept-7';
```

### 6.5 Sample Announcements

```sql
-- Seed: announcements
INSERT INTO announcements (id, author_id, title, content, is_pinned, created_at, updated_at) VALUES
('ann-1', 'user-admin', '🎉 HR 시스템 오픈',
 '새로운 HR 관리 시스템이 오픈되었습니다. 출퇴근 기록, 휴가 신청 등을 이제 시스템에서 편리하게 관리할 수 있습니다.',
 1, unixepoch(), unixepoch()),
('ann-2', 'user-admin', '근태 체크인 안내',
 '매일 오전 9시 이전에 체크인 해주세요. 지각 기준은 9시 01분입니다.',
 1, unixepoch(), unixepoch()),
('ann-3', 'user-admin', '연차 사용 안내',
 '연차는 입사 1년 후 15일이 부여됩니다. 반차는 오전/오후로 나누어 신청할 수 있습니다.',
 0, unixepoch(), unixepoch());
```

### 6.6 Complete Seed Script

```sql
-- Complete seed data script
-- Run this after initial migration

BEGIN TRANSACTION;

-- Positions
INSERT INTO positions (id, position_code, name, level, default_annual_leave, created_at, updated_at) VALUES
('pos-1', 'CEO', '대표이사', 1, 25, unixepoch(), unixepoch()),
('pos-2', 'CTO', '기술이사', 2, 23, unixepoch(), unixepoch()),
('pos-3', 'CFO', '재무이사', 2, 23, unixepoch(), unixepoch()),
('pos-4', 'DIR', '이사', 3, 22, unixepoch(), unixepoch()),
('pos-5', 'GM', '부장', 4, 20, unixepoch(), unixepoch()),
('pos-6', 'MGR', '과장', 5, 18, unixepoch(), unixepoch()),
('pos-7', 'SL', '대리', 6, 17, unixepoch(), unixepoch()),
('pos-8', 'SR', '주임', 7, 16, unixepoch(), unixepoch()),
('pos-9', 'JR', '사원', 8, 15, unixepoch(), unixepoch()),
('pos-10', 'INT', '인턴', 9, 10, unixepoch(), unixepoch());

-- Departments
INSERT INTO departments (id, department_code, name, parent_department_id, manager_id, created_at, updated_at) VALUES
('dept-1', 'HEAD', '본사', NULL, NULL, unixepoch(), unixepoch()),
('dept-2', 'DEV', '개발팀', 'dept-1', NULL, unixepoch(), unixepoch()),
('dept-3', 'HR', '인사팀', 'dept-1', NULL, unixepoch(), unixepoch()),
('dept-4', 'FIN', '재무팀', 'dept-1', NULL, unixepoch(), unixepoch()),
('dept-5', 'MKT', '마케팅팀', 'dept-1', NULL, unixepoch(), unixepoch()),
('dept-6', 'DEV-FE', '프론트엔드팀', 'dept-2', NULL, unixepoch(), unixepoch()),
('dept-7', 'DEV-BE', '백엔드팀', 'dept-2', NULL, unixepoch(), unixepoch()),
('dept-8', 'DEV-INFRA', '인프라팀', 'dept-2', NULL, unixepoch(), unixepoch());

-- Admin user
INSERT INTO users (id, email, name, image, role, created_at, updated_at) VALUES
('user-admin', 'admin@company.com', 'System Administrator', NULL, 'ADMIN', unixepoch(), unixepoch());

-- Admin employee
INSERT INTO employees (
  id, user_id, employee_number, name, email, phone,
  department_id, position_id, hire_date, status,
  salary, annual_leave, created_at, updated_at
) VALUES (
  'emp-admin', 'user-admin', 'EMP-20260101-0001',
  'System Administrator', 'admin@company.com', '010-0000-0000',
  'dept-1', 'pos-1', unixepoch('2025-01-01'), 'ACTIVE',
  100000000, 25, unixepoch(), unixepoch()
);

-- Sample employees
INSERT INTO employees (
  id, user_id, employee_number, name, email, phone,
  department_id, position_id, hire_date, status,
  salary, annual_leave, created_at, updated_at
) VALUES
('emp-2', NULL, 'EMP-20250115-0002', '김개발', 'dev1@company.com', '010-1111-1111',
 'dept-2', 'pos-5', unixepoch('2025-01-15'), 'ACTIVE', 80000000, 20, unixepoch(), unixepoch()),
('emp-3', NULL, 'EMP-20250201-0003', '이프론트', 'dev2@company.com', '010-2222-2222',
 'dept-6', 'pos-7', unixepoch('2025-02-01'), 'ACTIVE', 55000000, 17, unixepoch(), unixepoch()),
('emp-4', NULL, 'EMP-20250201-0004', '박백엔드', 'dev3@company.com', '010-3333-3333',
 'dept-7', 'pos-7', unixepoch('2025-02-01'), 'ACTIVE', 55000000, 17, unixepoch(), unixepoch()),
('emp-5', NULL, 'EMP-20250120-0005', '최인사', 'hr1@company.com', '010-4444-4444',
 'dept-3', 'pos-6', unixepoch('2025-01-20'), 'ACTIVE', 65000000, 18, unixepoch(), unixepoch()),
('emp-6', NULL, 'EMP-20250125-0006', '정재무', 'fin1@company.com', '010-5555-5555',
 'dept-4', 'pos-6', unixepoch('2025-01-25'), 'ACTIVE', 65000000, 18, unixepoch(), unixepoch()),
('emp-7', NULL, 'EMP-20250210-0007', '강마케팅', 'mkt1@company.com', '010-6666-6666',
 'dept-5', 'pos-7', unixepoch('2025-02-10'), 'ACTIVE', 55000000, 17, unixepoch(), unixepoch());

-- Update department managers
UPDATE departments SET manager_id = 'emp-admin' WHERE id = 'dept-1';
UPDATE departments SET manager_id = 'emp-2' WHERE id = 'dept-2';
UPDATE departments SET manager_id = 'emp-5' WHERE id = 'dept-3';
UPDATE departments SET manager_id = 'emp-6' WHERE id = 'dept-4';
UPDATE departments SET manager_id = 'emp-3' WHERE id = 'dept-6';
UPDATE departments SET manager_id = 'emp-4' WHERE id = 'dept-7';

-- Announcements
INSERT INTO announcements (id, author_id, title, content, is_pinned, created_at, updated_at) VALUES
('ann-1', 'user-admin', '🎉 HR 시스템 오픈',
 '새로운 HR 관리 시스템이 오픈되었습니다. 출퇴근 기록, 휴가 신청 등을 이제 시스템에서 편리하게 관리할 수 있습니다.',
 1, unixepoch(), unixepoch()),
('ann-2', 'user-admin', '근태 체크인 안내',
 '매일 오전 9시 이전에 체크인 해주세요. 지각 기준은 9시 01분입니다.',
 1, unixepoch(), unixepoch()),
('ann-3', 'user-admin', '연차 사용 안내',
 '연차는 입사 1년 후 15일이 부여됩니다. 반차는 오전/오후로 나누어 신청할 수 있습니다.',
 0, unixepoch(), unixepoch());

COMMIT;
```

---

## 7. Additional Notes

### 7.1 Data Types

SQLite has 5 storage classes:
- **NULL**: The value is a NULL value
- **INTEGER**: Signed integer (1, 2, 3, 4, 6, or 8 bytes)
- **REAL**: Floating point value (8-byte IEEE floating point)
- **TEXT**: Text string (UTF-8, UTF-16BE or UTF-16LE)
- **BLOB**: Blob of data, stored exactly as input

Drizzle ORM mappings:
- `text()` → TEXT
- `integer()` → INTEGER
- `real()` → REAL
- `integer({ mode: 'timestamp' })` → INTEGER (Unix timestamp)
- `integer({ mode: 'boolean' })` → INTEGER (0 or 1)

### 7.2 Timestamp Handling

All timestamps are stored as Unix epoch (seconds since 1970-01-01).

```typescript
// In Drizzle schema
createdAt: integer('created_at', { mode: 'timestamp' })
  .notNull()
  .default(sql`(unixepoch())`)

// In application code
const now = new Date(); // JavaScript Date object
const timestamp = Math.floor(now.getTime() / 1000); // Convert to Unix epoch

// Query example
const employees = await db.select()
  .from(employeesTable)
  .where(gte(employeesTable.hireDate, new Date('2025-01-01')));
```

### 7.3 Cascading Rules

Foreign key cascade rules defined in schema:

| Relationship | On Delete | Reasoning |
|-------------|-----------|-----------|
| employees.userId → users.id | SET NULL | Employee can exist without user account |
| employees.departmentId → departments.id | RESTRICT | Cannot delete department with employees |
| employees.positionId → positions.id | RESTRICT | Cannot delete position with employees |
| departments.parentDepartmentId → departments.id | SET NULL | Parent can be removed, making it root |
| departments.managerId → employees.id | SET NULL | Department can exist without manager |
| attendance.employeeId → employees.id | CASCADE | Delete attendance when employee deleted |
| leaves.employeeId → employees.id | CASCADE | Delete leaves when employee deleted |
| leaves.approverId → employees.id | SET NULL | Keep record even if approver deleted |
| salaries.employeeId → employees.id | CASCADE | Delete salary records when employee deleted |
| evaluations.employeeId → employees.id | CASCADE | Delete evaluations when employee deleted |
| evaluations.evaluatorId → employees.id | CASCADE | Delete evaluations when evaluator deleted |
| announcements.authorId → users.id | CASCADE | Delete announcements when author deleted |
| auditLogs.userId → users.id | CASCADE | Delete logs when user deleted |

### 7.4 Calculated Fields

Some fields are calculated in application logic before insertion:

1. **employees.employeeNumber**
   ```typescript
   const generateEmployeeNumber = () => {
     const date = new Date();
     const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
     const sequence = '0001'; // Get from counter
     return `EMP-${dateStr}-${sequence}`;
   };
   ```

2. **attendance.workHours**
   ```typescript
   const calculateWorkHours = (checkIn: Date, checkOut: Date) => {
     const diffMs = checkOut.getTime() - checkIn.getTime();
     return diffMs / (1000 * 60 * 60); // Convert to hours
   };
   ```

3. **leaves.days**
   ```typescript
   const calculateLeaveDays = (startDate: Date, endDate: Date, leaveType: string) => {
     if (leaveType === 'HALF_MORNING' || leaveType === 'HALF_AFTERNOON') {
       return 0.5;
     }
     const diffTime = endDate.getTime() - startDate.getTime();
     const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
     return diffDays + 1;
   };
   ```

4. **salaries.netSalary**
   ```typescript
   const calculateNetSalary = (
     baseSalary: number,
     mealAllowance: number,
     transportAllowance: number,
     tax: number
   ) => {
     return baseSalary + mealAllowance + transportAllowance - tax;
   };
   ```

5. **evaluations.totalScore**
   ```typescript
   const calculateTotalScore = (
     performance: number,
     attitude: number,
     collaboration: number,
     development: number
   ) => {
     return (performance + attitude + collaboration + development) / 4;
   };
   ```

### 7.5 Database Connection

Turso connection configuration:

```typescript
import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

export const db = drizzle(client);
```

Environment variables required:
```env
TURSO_DATABASE_URL=libsql://your-db.turso.io
TURSO_AUTH_TOKEN=your-auth-token
```

### 7.6 Migration Commands

Using Drizzle Kit:

```bash
# Generate migration
npx drizzle-kit generate:sqlite

# Push schema to database (development)
npx drizzle-kit push:sqlite

# Apply migration
npx drizzle-kit migrate

# Open Drizzle Studio
npx drizzle-kit studio
```

---

## 8. Best Practices

### 8.1 Query Optimization

1. **Always use indexes for WHERE clauses**
   ```typescript
   // Good - uses index
   const employees = await db.select()
     .from(employeesTable)
     .where(eq(employeesTable.status, 'ACTIVE'));

   // Bad - full table scan
   const employees = await db.select()
     .from(employeesTable)
     .where(sql`LOWER(name) = 'john'`);
   ```

2. **Use pagination for large datasets**
   ```typescript
   const employees = await db.select()
     .from(employeesTable)
     .limit(20)
     .offset((page - 1) * 20);
   ```

3. **Select only needed columns**
   ```typescript
   // Good
   const employees = await db.select({
     id: employeesTable.id,
     name: employeesTable.name,
     email: employeesTable.email,
   }).from(employeesTable);

   // Bad - selects all columns
   const employees = await db.select().from(employeesTable);
   ```

### 8.2 Transaction Handling

Use transactions for operations that modify multiple tables:

```typescript
await db.transaction(async (tx) => {
  // Approve leave
  await tx.update(leavesTable)
    .set({ status: 'APPROVED', approverId: managerId, approvedAt: new Date() })
    .where(eq(leavesTable.id, leaveId));

  // Deduct annual leave
  await tx.update(employeesTable)
    .set({ annualLeave: sql`${employeesTable.annualLeave} - ${days}` })
    .where(eq(employeesTable.id, employeeId));

  // Create audit log
  await tx.insert(auditLogsTable).values({
    userId: managerId,
    action: 'APPROVE',
    target: 'leaves',
    details: JSON.stringify({ leaveId, employeeId }),
  });
});
```

### 8.3 Security Considerations

1. **Never expose sensitive fields to unauthorized users**
   ```typescript
   // In API route
   const canViewSalary = session.user.role === 'ADMIN';

   const employee = await db.query.employees.findFirst({
     where: eq(employeesTable.id, id),
     columns: {
       id: true,
       name: true,
       email: true,
       salary: canViewSalary, // Conditional column selection
     },
   });
   ```

2. **Use parameterized queries (automatic with Drizzle)**
   ```typescript
   // Safe - parameterized
   const employee = await db.select()
     .from(employeesTable)
     .where(eq(employeesTable.email, userInput));

   // Dangerous - raw SQL
   const employee = await db.execute(
     sql`SELECT * FROM employees WHERE email = '${userInput}'`
   );
   ```

3. **Validate input before database operations**
   ```typescript
   import { z } from 'zod';

   const createEmployeeSchema = z.object({
     name: z.string().min(2).max(100),
     email: z.string().email(),
     departmentId: z.string().uuid(),
     positionId: z.string().uuid(),
     hireDate: z.date(),
   });

   const validatedData = createEmployeeSchema.parse(input);
   ```

---

## 9. Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | 2026-02-06 | Initial database specification | AI Assistant |

---

**Document Status**: ✅ Ready for Implementation

**Next Steps**:
1. Create Drizzle schema file (`src/db/schema.ts`)
2. Set up Turso database connection
3. Run initial migration
4. Execute seed data script
5. Test CRUD operations
6. Begin API development
