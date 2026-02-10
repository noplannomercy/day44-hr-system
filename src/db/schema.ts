import { sql } from 'drizzle-orm';
import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

// ============================================
// 1. Users (사용자)
// ============================================
export const users = sqliteTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role', { enum: ['ADMIN', 'MANAGER', 'EMPLOYEE'] }).notNull().default('EMPLOYEE'),
  employeeId: text('employee_id').references(() => employees.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const usersRelations = relations(users, ({ one }) => ({
  employee: one(employees, {
    fields: [users.employeeId],
    references: [employees.id],
  }),
}));

// ============================================
// 2. Employees (직원)
// ============================================
// @ts-ignore - Circular reference is intentional with forward references
export const employees = sqliteTable('employees', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  employeeNumber: text('employee_number').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  departmentId: text('department_id').notNull().references((): any => departments.id),
  positionId: text('position_id').notNull().references((): any => positions.id),
  hireDate: text('hire_date').notNull(), // YYYY-MM-DD
  resignationDate: text('resignation_date'), // YYYY-MM-DD
  status: text('status', { enum: ['ACTIVE', 'RESIGNED'] }).notNull().default('ACTIVE'),
  salary: real('salary'),
  annualLeave: real('annual_leave').notNull().default(15),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const employeesRelations = relations(employees, ({ one, many }) => ({
  department: one(departments, {
    fields: [employees.departmentId],
    references: [departments.id],
  }),
  position: one(positions, {
    fields: [employees.positionId],
    references: [positions.id],
  }),
  user: one(users, {
    fields: [employees.id],
    references: [users.employeeId],
  }),
  attendance: many(attendance),
  leaves: many(leaves),
  salaries: many(salaries),
  evaluationsAsEmployee: many(evaluations, { relationName: 'employee' }),
  evaluationsAsEvaluator: many(evaluations, { relationName: 'evaluator' }),
}));

// ============================================
// 3. Departments (부서)
// ============================================
export const departments = sqliteTable('departments', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  departmentCode: text('department_code').notNull().unique(),
  name: text('name').notNull(),
  parentDepartmentId: text('parent_department_id').references((): any => departments.id),
  managerId: text('manager_id').references(() => employees.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const departmentsRelations = relations(departments, ({ one, many }) => ({
  parentDepartment: one(departments, {
    fields: [departments.parentDepartmentId],
    references: [departments.id],
    relationName: 'parentChild',
  }),
  subDepartments: many(departments, { relationName: 'parentChild' }),
  manager: one(employees, {
    fields: [departments.managerId],
    references: [employees.id],
  }),
  employees: many(employees),
}));

// ============================================
// 4. Positions (직급)
// ============================================
export const positions = sqliteTable('positions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  positionCode: text('position_code').notNull().unique(),
  name: text('name').notNull(),
  level: integer('level').notNull(),
  defaultAnnualLeave: integer('default_annual_leave').notNull().default(15),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const positionsRelations = relations(positions, ({ many }) => ({
  employees: many(employees),
}));

// ============================================
// 5. Attendance (근태)
// ============================================
export const attendance = sqliteTable('attendance', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  employeeId: text('employee_id').notNull().references(() => employees.id),
  date: text('date').notNull(), // YYYY-MM-DD
  checkInTime: text('check_in_time'), // HH:mm
  checkOutTime: text('check_out_time'), // HH:mm
  workHours: real('work_hours'),
  status: text('status', { enum: ['PRESENT', 'LATE', 'HALF_DAY', 'ABSENT'] }).notNull(),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(employees, {
    fields: [attendance.employeeId],
    references: [employees.id],
  }),
}));

// ============================================
// 6. Leaves (휴가)
// ============================================
export const leaves = sqliteTable('leaves', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  employeeId: text('employee_id').notNull().references(() => employees.id),
  leaveType: text('leave_type', {
    enum: ['ANNUAL', 'HALF_MORNING', 'HALF_AFTERNOON', 'SICK', 'FAMILY'],
  }).notNull(),
  startDate: text('start_date').notNull(), // YYYY-MM-DD
  endDate: text('end_date').notNull(), // YYYY-MM-DD
  days: real('days').notNull(),
  reason: text('reason'),
  status: text('status', { enum: ['PENDING', 'APPROVED', 'REJECTED'] }).notNull().default('PENDING'),
  approverId: text('approver_id').references(() => employees.id),
  approvedAt: integer('approved_at', { mode: 'timestamp' }),
  rejectionReason: text('rejection_reason'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const leavesRelations = relations(leaves, ({ one }) => ({
  employee: one(employees, {
    fields: [leaves.employeeId],
    references: [employees.id],
    relationName: 'leaveEmployee',
  }),
  approver: one(employees, {
    fields: [leaves.approverId],
    references: [employees.id],
    relationName: 'leaveApprover',
  }),
}));

// ============================================
// 7. Salaries (급여)
// ============================================
export const salaries = sqliteTable('salaries', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  employeeId: text('employee_id').notNull().references(() => employees.id),
  yearMonth: text('year_month').notNull(), // YYYY-MM
  baseSalary: real('base_salary').notNull(),
  mealAllowance: real('meal_allowance').notNull().default(0),
  transportAllowance: real('transport_allowance').notNull().default(0),
  tax: real('tax').notNull().default(0),
  netSalary: real('net_salary').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const salariesRelations = relations(salaries, ({ one }) => ({
  employee: one(employees, {
    fields: [salaries.employeeId],
    references: [employees.id],
  }),
}));

// ============================================
// 8. Evaluations (인사평가)
// ============================================
export const evaluations = sqliteTable('evaluations', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  employeeId: text('employee_id').notNull().references(() => employees.id),
  evaluatorId: text('evaluator_id').notNull().references(() => employees.id),
  period: text('period').notNull(), // YYYY-H1 or YYYY-H2
  performanceScore: integer('performance_score').notNull(),
  attitudeScore: integer('attitude_score').notNull(),
  collaborationScore: integer('collaboration_score').notNull(),
  developmentScore: integer('development_score').notNull(),
  totalScore: real('total_score').notNull(),
  comments: text('comments'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const evaluationsRelations = relations(evaluations, ({ one }) => ({
  employee: one(employees, {
    fields: [evaluations.employeeId],
    references: [employees.id],
    relationName: 'employee',
  }),
  evaluator: one(employees, {
    fields: [evaluations.evaluatorId],
    references: [employees.id],
    relationName: 'evaluator',
  }),
}));

// ============================================
// 9. Announcements (공지사항)
// ============================================
export const announcements = sqliteTable('announcements', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text('title').notNull(),
  content: text('content').notNull(),
  authorId: text('author_id').notNull().references(() => users.id),
  isPinned: integer('is_pinned', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const announcementsRelations = relations(announcements, ({ one }) => ({
  author: one(users, {
    fields: [announcements.authorId],
    references: [users.id],
  }),
}));

// ============================================
// 10. Audit Logs (활동 로그)
// ============================================
export const auditLogs = sqliteTable('audit_logs', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => users.id),
  action: text('action').notNull(),
  target: text('target').notNull(),
  details: text('details', { mode: 'json' }),
  ipAddress: text('ip_address'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

// ============================================
// Type exports
// ============================================
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Employee = typeof employees.$inferSelect;
export type NewEmployee = typeof employees.$inferInsert;

export type Department = typeof departments.$inferSelect;
export type NewDepartment = typeof departments.$inferInsert;

export type Position = typeof positions.$inferSelect;
export type NewPosition = typeof positions.$inferInsert;

export type Attendance = typeof attendance.$inferSelect;
export type NewAttendance = typeof attendance.$inferInsert;

export type Leave = typeof leaves.$inferSelect;
export type NewLeave = typeof leaves.$inferInsert;

export type Salary = typeof salaries.$inferSelect;
export type NewSalary = typeof salaries.$inferInsert;

export type Evaluation = typeof evaluations.$inferSelect;
export type NewEvaluation = typeof evaluations.$inferInsert;

export type Announcement = typeof announcements.$inferSelect;
export type NewAnnouncement = typeof announcements.$inferInsert;

export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;
