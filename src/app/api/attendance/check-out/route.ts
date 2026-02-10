import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { attendance } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { checkOutSchema } from '@/lib/validations/attendance';
import { calculateWorkHours, getCurrentTime, getTodayDate } from '@/lib/utils/attendance';
import { z } from 'zod';

/**
 * POST /api/attendance/check-out
 * 체크아웃 (퇴근)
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
    const validatedData = checkOutSchema.parse(body);

    // 대상 직원 ID 결정
    let targetEmployeeId = user.employeeId;

    // ADMIN이 다른 직원 대신 체크아웃하는 경우
    if (validatedData.employeeId) {
      if (user.role !== 'ADMIN') {
        return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
      }
      targetEmployeeId = validatedData.employeeId;
    }

    if (!targetEmployeeId) {
      return NextResponse.json({ error: '직원 정보가 없습니다' }, { status: 400 });
    }

    // 오늘 날짜
    const today = getTodayDate();

    // 오늘 체크인 기록 찾기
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

    if (existingAttendance.length === 0) {
      return NextResponse.json(
        { error: '체크인 기록이 없습니다' },
        { status: 400 }
      );
    }

    const attendanceRecord = existingAttendance[0];

    // 이미 체크아웃했는지 확인
    if (attendanceRecord.checkOutTime) {
      return NextResponse.json(
        { error: '이미 체크아웃하셨습니다' },
        { status: 400 }
      );
    }

    // 체크인 기록이 있는지 확인
    if (!attendanceRecord.checkInTime) {
      return NextResponse.json(
        { error: '체크인 기록이 없습니다' },
        { status: 400 }
      );
    }

    // 체크아웃 시간 결정 (수동 입력 또는 현재 시간)
    const checkOutTime = validatedData.checkOutTime || getCurrentTime();

    // 근무 시간 계산
    const workHours = calculateWorkHours(attendanceRecord.checkInTime, checkOutTime);

    // 체크아웃 기록 업데이트
    const updatedAttendance = await db
      .update(attendance)
      .set({
        checkOutTime,
        workHours,
        updatedAt: new Date(),
      })
      .where(eq(attendance.id, attendanceRecord.id))
      .returning() as any[];

    return NextResponse.json({
      data: updatedAttendance[0],
      message: '체크아웃 완료',
    });
  } catch (error) {
    console.error('체크아웃 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 데이터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
