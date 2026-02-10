import { db } from '@/db';
import { employees, leaves } from '@/db/schema';
import { eq, and, or, lte, gte } from 'drizzle-orm';

/**
 * 휴가 일수 계산 (시작일과 종료일 포함)
 */
export function calculateLeaveDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);

  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // 시작일 포함

  return diffDays;
}

/**
 * 잔여 연차 확인
 */
export async function checkRemainingAnnualLeave(
  employeeId: string,
  requestedDays: number
): Promise<{ success: boolean; remainingLeave: number; message?: string }> {
  // 직원 정보 조회
  const employee = await db.query.employees.findFirst({
    where: eq(employees.id, employeeId),
  });

  if (!employee) {
    return { success: false, remainingLeave: 0, message: '직원을 찾을 수 없습니다' };
  }

  const remainingLeave = employee.annualLeave || 0;

  if (remainingLeave < requestedDays) {
    return {
      success: false,
      remainingLeave,
      message: `잔여 연차가 부족합니다 (잔여: ${remainingLeave}일, 신청: ${requestedDays}일)`,
    };
  }

  return { success: true, remainingLeave };
}

/**
 * 휴가 날짜 중복 확인
 */
export async function checkLeaveDateOverlap(
  employeeId: string,
  startDate: string,
  endDate: string,
  excludeLeaveId?: string
): Promise<{ overlap: boolean; message?: string }> {
  // 해당 직원의 승인된 휴가 조회
  const approvedLeaves = await db.query.leaves.findMany({
    where: and(
      eq(leaves.employeeId, employeeId),
      eq(leaves.status, 'APPROVED')
    ),
  });

  // 날짜 중복 체크 (문자열 비교)
  for (const leave of approvedLeaves) {
    if (excludeLeaveId && leave.id === excludeLeaveId) {
      continue;
    }

    // 신청 기간이 기존 휴가와 겹치는지 확인
    // 조건: (기존 시작일 <= 신청 종료일) AND (기존 종료일 >= 신청 시작일)
    if (leave.startDate <= endDate && leave.endDate >= startDate) {
      return {
        overlap: true,
        message: `해당 기간에 이미 승인된 휴가가 있습니다 (${leave.startDate} ~ ${leave.endDate})`,
      };
    }
  }

  return { overlap: false };
}

/**
 * 연차 차감
 */
export async function deductAnnualLeave(
  employeeId: string,
  days: number
): Promise<{ success: boolean; message?: string }> {
  const employee = await db.query.employees.findFirst({
    where: eq(employees.id, employeeId),
  });

  if (!employee) {
    return { success: false, message: '직원을 찾을 수 없습니다' };
  }

  const currentLeave = employee.annualLeave || 0;
  const newLeave = currentLeave - days;

  if (newLeave < 0) {
    return { success: false, message: '잔여 연차가 부족합니다' };
  }

  // 연차 차감
  await db
    .update(employees)
    .set({
      annualLeave: newLeave,
      updatedAt: new Date(),
    })
    .where(eq(employees.id, employeeId));

  return { success: true };
}

/**
 * 연차 복구 (반려 또는 취소 시)
 */
export async function restoreAnnualLeave(
  employeeId: string,
  days: number
): Promise<{ success: boolean; message?: string }> {
  const employee = await db.query.employees.findFirst({
    where: eq(employees.id, employeeId),
  });

  if (!employee) {
    return { success: false, message: '직원을 찾을 수 없습니다' };
  }

  const currentLeave = employee.annualLeave || 0;
  const newLeave = currentLeave + days;

  // 연차 복구
  await db
    .update(employees)
    .set({
      annualLeave: newLeave,
      updatedAt: new Date(),
    })
    .where(eq(employees.id, employeeId));

  return { success: true };
}
