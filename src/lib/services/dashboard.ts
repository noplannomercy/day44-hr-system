import { db } from '@/db';
import { employees, departments, leaves, attendance } from '@/db/schema';
import { eq, and, sql, gte, lte, desc } from 'drizzle-orm';

/**
 * ADMIN 대시보드 통계
 */
export async function getAdminDashboardStats() {
  // 1. 전체 직원 수 (재직/퇴사)
  const [employeeStats] = await db
    .select({
      total: sql<number>`count(*)`,
      active: sql<number>`count(case when ${employees.status} = 'ACTIVE' then 1 end)`,
      resigned: sql<number>`count(case when ${employees.status} = 'RESIGNED' then 1 end)`,
    })
    .from(employees);

  // 2. 부서별 인원 분포
  const departmentDistribution = await db
    .select({
      departmentId: employees.departmentId,
      departmentName: departments.name,
      departmentCode: departments.departmentCode,
      count: sql<number>`count(*)`,
    })
    .from(employees)
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .where(eq(employees.status, 'ACTIVE'))
    .groupBy(employees.departmentId, departments.name, departments.departmentCode);

  // 3. 휴가 승인 대기 건수
  const [pendingLeaves] = await db
    .select({
      count: sql<number>`count(*)`,
    })
    .from(leaves)
    .where(eq(leaves.status, 'PENDING'));

  // 4. 월별 입사 현황 (최근 12개월)
  const currentDate = new Date();
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(currentDate.getMonth() - 11);

  const monthlyHiring = await db
    .select({
      month: sql<string>`strftime('%Y-%m', ${employees.hireDate})`,
      count: sql<number>`count(*)`,
    })
    .from(employees)
    .where(gte(employees.hireDate, twelveMonthsAgo.toISOString().split('T')[0]))
    .groupBy(sql`strftime('%Y-%m', ${employees.hireDate})`)
    .orderBy(sql`strftime('%Y-%m', ${employees.hireDate})`);

  // 5. 월별 퇴사 현황 (최근 12개월)
  const monthlyResignation = await db
    .select({
      month: sql<string>`strftime('%Y-%m', ${employees.resignationDate})`,
      count: sql<number>`count(*)`,
    })
    .from(employees)
    .where(
      and(
        eq(employees.status, 'RESIGNED'),
        gte(employees.resignationDate, twelveMonthsAgo.toISOString().split('T')[0])
      )
    )
    .groupBy(sql`strftime('%Y-%m', ${employees.resignationDate})`)
    .orderBy(sql`strftime('%Y-%m', ${employees.resignationDate})`);

  return {
    employeeStats: {
      total: employeeStats.total,
      active: employeeStats.active,
      resigned: employeeStats.resigned,
    },
    departmentDistribution,
    pendingLeavesCount: pendingLeaves.count,
    monthlyHiring,
    monthlyResignation,
  };
}

/**
 * EMPLOYEE 대시보드 통계
 */
export async function getEmployeeDashboardStats(employeeId: string) {
  // 1. 직원 정보 조회
  const employee = await db.query.employees.findFirst({
    where: eq(employees.id, employeeId),
    with: {
      department: true,
      position: true,
    },
  });

  if (!employee) {
    throw new Error('직원 정보를 찾을 수 없습니다');
  }

  // 2. 이번 달 근태 요약
  const currentDate = new Date();
  const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

  const startDateStr = startOfMonth.toISOString().split('T')[0];
  const endDateStr = endOfMonth.toISOString().split('T')[0];

  const [attendanceStats] = await db
    .select({
      totalDays: sql<number>`count(*)`,
      presentDays: sql<number>`count(case when ${attendance.status} = 'PRESENT' then 1 end)`,
      lateDays: sql<number>`count(case when ${attendance.status} = 'LATE' then 1 end)`,
      absentDays: sql<number>`count(case when ${attendance.status} = 'ABSENT' then 1 end)`,
      totalWorkHours: sql<number>`coalesce(sum(${attendance.workHours}), 0)`,
    })
    .from(attendance)
    .where(
      and(
        eq(attendance.employeeId, employeeId),
        gte(attendance.date, startDateStr),
        lte(attendance.date, endDateStr)
      )
    );

  // 3. 휴가 신청 내역 (최근 5건)
  const recentLeaves = await db.query.leaves.findMany({
    where: eq(leaves.employeeId, employeeId),
    orderBy: [desc(leaves.createdAt)],
    limit: 5,
  });

  // 4. 휴가 통계 (올해)
  const yearStart = new Date(currentDate.getFullYear(), 0, 1).toISOString().split('T')[0];
  const [leaveStats] = await db
    .select({
      totalLeaves: sql<number>`count(*)`,
      approvedLeaves: sql<number>`count(case when ${leaves.status} = 'APPROVED' then 1 end)`,
      pendingLeaves: sql<number>`count(case when ${leaves.status} = 'PENDING' then 1 end)`,
      rejectedLeaves: sql<number>`count(case when ${leaves.status} = 'REJECTED' then 1 end)`,
      totalDaysOff: sql<number>`coalesce(sum(case when ${leaves.status} = 'APPROVED' then ${leaves.days} else 0 end), 0)`,
    })
    .from(leaves)
    .where(
      and(
        eq(leaves.employeeId, employeeId),
        gte(leaves.startDate, yearStart)
      )
    );

  return {
    employee: {
      id: employee.id,
      name: employee.name,
      employeeNumber: employee.employeeNumber,
      email: employee.email,
      departmentName: employee.department?.name,
      positionName: employee.position?.name,
      hireDate: employee.hireDate,
      annualLeave: employee.annualLeave,
    },
    attendanceStats: {
      month: `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`,
      totalDays: attendanceStats.totalDays,
      presentDays: attendanceStats.presentDays,
      lateDays: attendanceStats.lateDays,
      absentDays: attendanceStats.absentDays,
      totalWorkHours: Number(attendanceStats.totalWorkHours.toFixed(2)),
      averageWorkHours: attendanceStats.totalDays > 0
        ? Number((attendanceStats.totalWorkHours / attendanceStats.totalDays).toFixed(2))
        : 0,
    },
    leaveStats: {
      year: currentDate.getFullYear(),
      totalLeaves: leaveStats.totalLeaves,
      approvedLeaves: leaveStats.approvedLeaves,
      pendingLeaves: leaveStats.pendingLeaves,
      rejectedLeaves: leaveStats.rejectedLeaves,
      totalDaysOff: leaveStats.totalDaysOff,
      remainingAnnualLeave: employee.annualLeave || 0,
    },
    recentLeaves: recentLeaves.map(leave => ({
      id: leave.id,
      leaveType: leave.leaveType,
      startDate: leave.startDate,
      endDate: leave.endDate,
      days: leave.days,
      status: leave.status,
      reason: leave.reason,
      createdAt: leave.createdAt,
    })),
  };
}
