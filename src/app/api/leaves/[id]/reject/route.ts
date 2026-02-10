import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { leaves, employees } from '@/db/schema';
import { rejectLeaveSchema } from '@/lib/validations/leave';
import { eq } from 'drizzle-orm';

/**
 * PATCH /api/leaves/[id]/reject
 * 휴가 반려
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

    // 권한 확인: MANAGER 또는 ADMIN만 반려 가능
    if (userRole !== 'MANAGER' && userRole !== 'ADMIN') {
      return NextResponse.json({ error: '반려 권한이 없습니다' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = rejectLeaveSchema.parse(body);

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

    // 휴가 반려 처리
    const [updatedLeave] = await db
      .update(leaves)
      .set({
        status: 'REJECTED',
        approverId: userEmployeeId || userId,
        approvedAt: new Date(),
        rejectionReason: validatedData.rejectionReason,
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
      message: '휴가가 반려되었습니다',
    });
  } catch (error: any) {
    console.error('휴가 반려 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '휴가 반려 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
