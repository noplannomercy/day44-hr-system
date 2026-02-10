import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { leaves, employees } from '@/db/schema';
import { createLeaveSchema, leaveQuerySchema } from '@/lib/validations/leave';
import {
  calculateLeaveDays,
  checkRemainingAnnualLeave,
  checkLeaveDateOverlap,
} from '@/lib/services/leave';
import { eq, and, desc, gte, lte, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

/**
 * GET /api/leaves
 * 휴가 목록 조회
 */
export async function GET(request: NextRequest) {
  try {
    // NextAuth 세션 확인
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const userId = session.user.id;
    const userRole = session.user.role;
    const userEmployeeId = session.user.employeeId;

    // 쿼리 파라미터 파싱
    const searchParams = request.nextUrl.searchParams;
    const query = leaveQuerySchema.parse({
      employeeId: searchParams.get('employeeId') || undefined,
      status: searchParams.get('status') || undefined,
      leaveType: searchParams.get('leaveType') || undefined,
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // 권한에 따른 필터링
    const conditions: any[] = [];

    // EMPLOYEE는 본인 휴가만 조회
    if (userRole === 'EMPLOYEE') {
      if (!userEmployeeId) {
        return NextResponse.json({ error: '직원 정보를 찾을 수 없습니다' }, { status: 403 });
      }
      conditions.push(eq(leaves.employeeId, userEmployeeId));
    }
    // MANAGER, ADMIN은 필터가 있으면 해당 직원, 없으면 전체
    else if (query.employeeId) {
      conditions.push(eq(leaves.employeeId, query.employeeId));
    }

    // 추가 필터
    if (query.status) {
      conditions.push(eq(leaves.status, query.status));
    }
    if (query.leaveType) {
      conditions.push(eq(leaves.leaveType, query.leaveType));
    }
    if (query.startDate) {
      conditions.push(gte(leaves.startDate, query.startDate));
    }
    if (query.endDate) {
      conditions.push(lte(leaves.endDate, query.endDate));
    }

    // 페이지네이션
    const offset = (query.page - 1) * query.limit;

    // 휴가 목록 조회 (직원 정보 JOIN)
    const leaveList = await db
      .select({
        id: leaves.id,
        employeeId: leaves.employeeId,
        employeeName: employees.name,
        employeeNumber: employees.employeeNumber,
        leaveType: leaves.leaveType,
        startDate: leaves.startDate,
        endDate: leaves.endDate,
        days: leaves.days,
        reason: leaves.reason,
        status: leaves.status,
        approverId: leaves.approverId,
        approvedAt: leaves.approvedAt,
        rejectionReason: leaves.rejectionReason,
        createdAt: leaves.createdAt,
      })
      .from(leaves)
      .leftJoin(employees, eq(leaves.employeeId, employees.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(leaves.createdAt))
      .limit(query.limit)
      .offset(offset);

    // 전체 개수 조회
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(leaves)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return NextResponse.json({
      data: leaveList,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: count,
        totalPages: Math.ceil(count / query.limit),
      },
    });
  } catch (error) {
    console.error('휴가 목록 조회 실패:', error);
    return NextResponse.json(
      { error: '휴가 목록 조회 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/leaves
 * 휴가 신청
 */
export async function POST(request: NextRequest) {
  try {
    // NextAuth 세션 확인
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const userId = session.user.id;
    const userRole = session.user.role;
    const userEmployeeId = session.user.employeeId;

    const body = await request.json();
    const validatedData = createLeaveSchema.parse(body);

    // 대상 직원 ID 결정
    let targetEmployeeId: string;

    if (validatedData.employeeId && userRole === 'ADMIN') {
      // ADMIN이 다른 직원을 대신 신청
      targetEmployeeId = validatedData.employeeId;
    } else {
      // 본인 신청
      if (!userEmployeeId) {
        return NextResponse.json(
          { error: '직원 정보를 찾을 수 없습니다' },
          { status: 403 }
        );
      }
      targetEmployeeId = userEmployeeId;
    }

    // 휴가 일수 계산
    const days = calculateLeaveDays(validatedData.startDate, validatedData.endDate);

    // 연차 휴가인 경우 잔여 연차 확인
    if (validatedData.leaveType === 'ANNUAL') {
      const leaveCheck = await checkRemainingAnnualLeave(targetEmployeeId, days);
      if (!leaveCheck.success) {
        return NextResponse.json({ error: leaveCheck.message }, { status: 400 });
      }
    }

    // 날짜 중복 확인
    const overlapCheck = await checkLeaveDateOverlap(
      targetEmployeeId,
      validatedData.startDate,
      validatedData.endDate
    );
    if (overlapCheck.overlap) {
      return NextResponse.json({ error: overlapCheck.message }, { status: 400 });
    }

    // 휴가 신청 생성
    const leaveId = nanoid();
    const [newLeave] = await db
      .insert(leaves)
      .values({
        id: leaveId,
        employeeId: targetEmployeeId,
        leaveType: validatedData.leaveType,
        startDate: validatedData.startDate,
        endDate: validatedData.endDate,
        days,
        reason: validatedData.reason,
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning() as any[];

    // 직원 정보 포함하여 반환
    const employee = await db.query.employees.findFirst({
      where: eq(employees.id, targetEmployeeId),
    });

    return NextResponse.json(
      {
        data: {
          ...newLeave,
          employeeName: employee?.name,
          employeeNumber: employee?.employeeNumber,
        },
        message: '휴가가 신청되었습니다',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('휴가 신청 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '휴가 신청 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
