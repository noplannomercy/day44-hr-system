import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { departments, employees } from '@/db/schema';
import { eq, isNull, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { createDepartmentSchema } from '@/lib/validations/department';
import { z } from 'zod';

/**
 * GET /api/departments
 * 부서 목록 조회 (계층 구조)
 */
export async function GET(request: NextRequest) {
  try {
    // 인증 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    // 모든 부서 조회
    const allDepartments = await db
      .select({
        id: departments.id,
        departmentCode: departments.departmentCode,
        name: departments.name,
        parentDepartmentId: departments.parentDepartmentId,
        managerId: departments.managerId,
        managerName: employees.name,
        createdAt: departments.createdAt,
        updatedAt: departments.updatedAt,
      })
      .from(departments)
      .leftJoin(employees, eq(departments.managerId, employees.id))
      .orderBy(departments.departmentCode);

    // 각 부서의 직원 수 조회
    const departmentCounts = await db
      .select({
        departmentId: employees.departmentId,
        count: sql<number>`count(*)`,
      })
      .from(employees)
      .where(eq(employees.status, 'ACTIVE'))
      .groupBy(employees.departmentId);

    const countMap = new Map(
      departmentCounts.map((item) => [item.departmentId, Number(item.count)])
    );

    // 직원 수 정보 추가
    const departmentsWithCount = allDepartments.map((dept) => ({
      ...dept,
      employeeCount: countMap.get(dept.id) || 0,
    }));

    // 계층 구조로 변환
    const buildTree = (parentId: string | null = null): any[] => {
      return departmentsWithCount
        .filter((dept) => dept.parentDepartmentId === parentId)
        .map((dept) => ({
          ...dept,
          children: buildTree(dept.id),
        }));
    };

    const tree = buildTree(null);

    return NextResponse.json({
      data: tree,
      flat: departmentsWithCount, // 플랫 리스트도 함께 제공
    });
  } catch (error) {
    console.error('부서 목록 조회 오류:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

/**
 * POST /api/departments
 * 신규 부서 생성 (ADMIN 전용)
 */
export async function POST(request: NextRequest) {
  try {
    // 인증 및 권한 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
    }

    // 요청 본문 파싱 및 검증
    const body = await request.json();
    const validatedData = createDepartmentSchema.parse(body);

    // 부서 코드 중복 확인
    const existingDept = await db
      .select()
      .from(departments)
      .where(eq(departments.departmentCode, validatedData.departmentCode))
      .limit(1);

    if (existingDept.length > 0) {
      return NextResponse.json({ error: '이미 존재하는 부서 코드입니다' }, { status: 400 });
    }

    // 상위 부서 존재 확인 및 순환 참조 방지
    if (validatedData.parentDepartmentId) {
      const parentDept = await db
        .select()
        .from(departments)
        .where(eq(departments.id, validatedData.parentDepartmentId))
        .limit(1);

      if (parentDept.length === 0) {
        return NextResponse.json({ error: '상위 부서를 찾을 수 없습니다' }, { status: 400 });
      }
    }

    // 매니저 존재 확인
    if (validatedData.managerId) {
      const manager = await db
        .select()
        .from(employees)
        .where(eq(employees.id, validatedData.managerId))
        .limit(1);

      if (manager.length === 0) {
        return NextResponse.json({ error: '매니저를 찾을 수 없습니다' }, { status: 400 });
      }
    }

    // 부서 생성
    const newDepartment = await db
      .insert(departments)
      .values({
        departmentCode: validatedData.departmentCode,
        name: validatedData.name,
        parentDepartmentId: validatedData.parentDepartmentId,
        managerId: validatedData.managerId,
      })
      .returning() as any[];

    return NextResponse.json(
      {
        data: (newDepartment as any[])[0],
        message: '부서가 생성되었습니다',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('부서 생성 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 데이터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
