import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { leaves, employees } from '@/db/schema';
import { deductAnnualLeave } from '@/lib/services/leave';
import { eq } from 'drizzle-orm';

/**
 * PATCH /api/leaves/[id]/approve
 * 휴가 승인
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leaveId } = await params;

    // NextAuth 세션 확인
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const userId = session.user.id;
    const userRole = session.user.role;
    const userEmployeeId = session.user.employeeId;

    // 권한 확인: MANAGER 또는 ADMIN만 승인 가능
    if (userRole !== 'MANAGER' && userRole !== 'ADMIN') {
      return NextResponse.json({ error: '승인 권한이 없습니다' }, { status: 403 });
    }

    // 휴가 신청 조회
    const leave = await db.query.leaves.findFirst({
      where: eq(leaves.id, leaveId),
    });

    if (!leave) {
      return NextResponse.json({ error: '휴가 신청을 찾을 수 없습니다' }, { status: 404 });
    }

    // 이미 처리된 휴가인지 확인
    if (leave.status !== 'PENDING') {
      return NextResponse.json(
        { error: `이미 ${leave.status === 'APPROVED' ? '승인' : '반려'}된 휴가입니다` },
        { status: 400 }
      );
    }

    // 연차 휴가인 경우 연차 차감
    if (leave.leaveType === 'ANNUAL') {
      const deductResult = await deductAnnualLeave(leave.employeeId, leave.days);
      if (!deductResult.success) {
        return NextResponse.json({ error: deductResult.message }, { status: 400 });
      }
    }

    // 휴가 승인 처리
    const [updatedLeave] = await db
      .update(leaves)
      .set({
        status: 'APPROVED',
        approverId: userEmployeeId || userId,
        approvedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(leaves.id, leaveId))
      .returning() as any[];

    // 직원 정보 포함하여 반환
    const employee = await db.query.employees.findFirst({
      where: eq(employees.id, leave.employeeId),
    });

    return NextResponse.json({
      data: {
        ...updatedLeave,
        employeeName: employee?.name,
        employeeNumber: employee?.employeeNumber,
      },
      message: '휴가가 승인되었습니다',
    });
  } catch (error) {
    console.error('휴가 승인 실패:', error);
    return NextResponse.json(
      { error: '휴가 승인 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
