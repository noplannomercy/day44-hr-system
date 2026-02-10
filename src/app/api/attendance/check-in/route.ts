import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { attendance, employees } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { checkInSchema } from '@/lib/validations/attendance';
import { determineAttendanceStatus, getCurrentTime, getTodayDate } from '@/lib/utils/attendance';
import { z } from 'zod';

/**
 * POST /api/attendance/check-in
 * 체크인 (출근)
 */
export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    // 요청 본문 파싱 및 검증
    const body = await request.json().catch(() => ({}));
    const validatedData = checkInSchema.parse(body);

    // 대상 직원 ID 결정
    let targetEmployeeId = user.employeeId;

    // ADMIN이 다른 직원 대신 체크인하는 경우
    if (validatedData.employeeId) {
      if (user.role !== 'ADMIN') {
        return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
      }
      targetEmployeeId = validatedData.employeeId;
    }

    if (!targetEmployeeId) {
      return NextResponse.json({ error: '직원 정보가 없습니다' }, { status: 400 });
    }

    // 직원 존재 확인
    const employee = await db
      .select()
      .from(employees)
      .where(eq(employees.id, targetEmployeeId))
      .limit(1);

    if (employee.length === 0) {
      return NextResponse.json({ error: '직원을 찾을 수 없습니다' }, { status: 404 });
    }

    // 오늘 날짜
    const today = getTodayDate();

    // 오늘 이미 체크인했는지 확인
    const existingAttendance = await db
      .select()
      .from(attendance)
      .where(
        and(
          eq(attendance.employeeId, targetEmployeeId),
          eq(attendance.date, today)
        )
      )
      .limit(1);

    if (existingAttendance.length > 0) {
      return NextResponse.json(
        { error: '오늘 이미 체크인하셨습니다' },
        { status: 400 }
      );
    }

    // 체크인 시간 결정 (수동 입력 또는 현재 시간)
    const checkInTime = validatedData.checkInTime || getCurrentTime();

    // 근태 상태 판정 (PRESENT or LATE)
    const status = determineAttendanceStatus(checkInTime);

    // 체크인 기록 생성
    const newAttendance = await db
      .insert(attendance)
      .values({
        employeeId: targetEmployeeId,
        date: today,
        checkInTime,
        status,
      })
      .returning() as any[];

    return NextResponse.json(
      {
        data: newAttendance[0],
        message: status === 'LATE' ? '체크인 완료 (지각)' : '체크인 완료',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('체크인 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 데이터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
