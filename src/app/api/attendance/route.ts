import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { attendance, employees } from '@/db/schema';
import { eq, and, sql, gte, lte } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { attendanceQuerySchema } from '@/lib/validations/attendance';
import { z } from 'zod';

/**
 * GET /api/attendance
 * 근태 조회 (월별)
 */
export async function GET(request: NextRequest) {
  try {
    // 인증 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    // 쿼리 파라미터 파싱
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = attendanceQuerySchema.parse(searchParams);

    // 대상 직원 ID 결정
    let targetEmployeeId: string;

    if (query.employeeId) {
      // 다른 직원 조회 시 권한 확인
      if (user.role !== 'ADMIN' && user.role !== 'MANAGER') {
        return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
      }
      targetEmployeeId = query.employeeId;
    } else {
      // 본인 조회
      if (!user.employeeId) {
        return NextResponse.json({ error: '직원 정보가 없습니다' }, { status: 400 });
      }
      targetEmployeeId = user.employeeId;
    }

    // 날짜 범위 계산
    const startDate = `${query.year}-${String(query.month).padStart(2, '0')}-01`;
    const lastDay = new Date(query.year, query.month, 0).getDate();
    const endDate = `${query.year}-${String(query.month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    // 근태 기록 조회
    const attendanceRecords = await db
      .select({
        id: attendance.id,
        employeeId: attendance.employeeId,
        employeeName: employees.name,
        date: attendance.date,
        checkInTime: attendance.checkInTime,
        checkOutTime: attendance.checkOutTime,
        workHours: attendance.workHours,
        status: attendance.status,
        notes: attendance.notes,
        createdAt: attendance.createdAt,
        updatedAt: attendance.updatedAt,
      })
      .from(attendance)
      .leftJoin(employees, eq(attendance.employeeId, employees.id))
      .where(
        and(
          eq(attendance.employeeId, targetEmployeeId),
          gte(attendance.date, startDate),
          lte(attendance.date, endDate)
        )
      )
      .orderBy(attendance.date);

    // 통계 계산
    const totalDays = attendanceRecords.length;
    const presentDays = attendanceRecords.filter((r) => r.status === 'PRESENT').length;
    const lateDays = attendanceRecords.filter((r) => r.status === 'LATE').length;
    const absentDays = attendanceRecords.filter((r) => r.status === 'ABSENT').length;
    const totalWorkHours = attendanceRecords.reduce(
      (sum, r) => sum + (r.workHours || 0),
      0
    );

    return NextResponse.json({
      data: attendanceRecords,
      summary: {
        year: query.year,
        month: query.month,
        totalDays,
        presentDays,
        lateDays,
        absentDays,
        totalWorkHours: Math.round(totalWorkHours * 100) / 100,
        averageWorkHours:
          totalDays > 0 ? Math.round((totalWorkHours / totalDays) * 100) / 100 : 0,
      },
    });
  } catch (error) {
    console.error('근태 조회 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 파라미터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
