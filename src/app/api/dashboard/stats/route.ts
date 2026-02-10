import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAdminDashboardStats, getEmployeeDashboardStats } from '@/lib/services/dashboard';

/**
 * GET /api/dashboard/stats
 * 역할별 대시보드 통계 조회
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

    // 역할에 따라 다른 통계 반환
    if (userRole === 'ADMIN' || userRole === 'MANAGER') {
      // ADMIN/MANAGER: 전체 통계
      const stats = await getAdminDashboardStats();
      return NextResponse.json({
        data: {
          role: userRole,
          ...stats,
        },
      });
    } else {
      // EMPLOYEE: 개인 통계
      if (!userEmployeeId) {
        return NextResponse.json(
          { error: '직원 정보를 찾을 수 없습니다' },
          { status: 403 }
        );
      }

      const stats = await getEmployeeDashboardStats(userEmployeeId);
      return NextResponse.json({
        data: {
          role: userRole,
          ...stats,
        },
      });
    }
  } catch (error: any) {
    console.error('대시보드 통계 조회 실패:', error);
    return NextResponse.json(
      { error: error.message || '대시보드 통계 조회 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
