import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { departments, employees } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { updateDepartmentSchema } from '@/lib/validations/department';
import { z } from 'zod';

/**
 * GET /api/departments/[id]
 * 부서 상세 조회
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const { id: departmentId } = await params;

    // 부서 정보 조회
    const department = await db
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
      .where(eq(departments.id, departmentId))
      .limit(1);

    if (department.length === 0) {
      return NextResponse.json({ error: '부서를 찾을 수 없습니다' }, { status: 404 });
    }

    // 부서 직원 수 조회
    const employeeCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(eq(employees.departmentId, departmentId));

    return NextResponse.json({
      data: {
        ...department[0],
        employeeCount: Number(employeeCount[0]?.count || 0),
      },
    });
  } catch (error) {
    console.error('부서 조회 오류:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

/**
 * PATCH /api/departments/[id]
 * 부서 정보 수정 (ADMIN 전용)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 및 권한 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
    }

    const { id: departmentId } = await params;

    // 부서 존재 확인
    const existingDept = await db
      .select()
      .from(departments)
      .where(eq(departments.id, departmentId))
      .limit(1);

    if (existingDept.length === 0) {
      return NextResponse.json({ error: '부서를 찾을 수 없습니다' }, { status: 404 });
    }

    // 요청 본문 파싱 및 검증
    const body = await request.json();
    const validatedData = updateDepartmentSchema.parse(body);

    // 부서 코드 중복 확인 (본인 제외)
    if (validatedData.departmentCode) {
      const duplicateCode = await db
        .select()
        .from(departments)
        .where(eq(departments.departmentCode, validatedData.departmentCode))
        .limit(1);

      if (duplicateCode.length > 0 && duplicateCode[0].id !== departmentId) {
        return NextResponse.json({ error: '이미 존재하는 부서 코드입니다' }, { status: 400 });
      }
    }

    // 상위 부서 순환 참조 방지
    if (validatedData.parentDepartmentId) {
      // 자기 자신을 상위 부서로 설정 불가
      if (validatedData.parentDepartmentId === departmentId) {
        return NextResponse.json({ error: '자기 자신을 상위 부서로 설정할 수 없습니다' }, { status: 400 });
      }

      // 상위 부서 존재 확인
      const parentDept = await db
        .select()
        .from(departments)
        .where(eq(departments.id, validatedData.parentDepartmentId))
        .limit(1);

      if (parentDept.length === 0) {
        return NextResponse.json({ error: '상위 부서를 찾을 수 없습니다' }, { status: 400 });
      }

      // 하위 부서가 상위 부서가 되는 순환 참조 방지
      // (간단한 체크: 상위 부서의 parent가 현재 부서인지 확인)
      if (parentDept[0].parentDepartmentId === departmentId) {
        return NextResponse.json({ error: '순환 참조가 발생합니다' }, { status: 400 });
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

    // 부서 정보 수정
    await db
      .update(departments)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(departments.id, departmentId));

    // 수정된 부서 정보 조회
    const updatedDepartment = await db
      .select()
      .from(departments)
      .where(eq(departments.id, departmentId))
      .limit(1);

    return NextResponse.json({
      data: updatedDepartment[0],
      message: '부서 정보가 수정되었습니다',
    });
  } catch (error) {
    console.error('부서 수정 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 데이터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

/**
 * DELETE /api/departments/[id]
 * 부서 삭제 (ADMIN 전용)
 * 소속 직원이 있으면 삭제 불가
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 인증 및 권한 확인
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
    }

    const { id: departmentId } = await params;

    // 부서 존재 확인
    const existingDept = await db
      .select()
      .from(departments)
      .where(eq(departments.id, departmentId))
      .limit(1);

    if (existingDept.length === 0) {
      return NextResponse.json({ error: '부서를 찾을 수 없습니다' }, { status: 404 });
    }

    // 소속 직원 확인
    const employeeCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(eq(employees.departmentId, departmentId));

    if (Number(employeeCount[0]?.count || 0) > 0) {
      return NextResponse.json(
        { error: '소속 직원이 있는 부서는 삭제할 수 없습니다' },
        { status: 400 }
      );
    }

    // 하위 부서 확인
    const subDepartments = await db
      .select({ count: sql<number>`count(*)` })
      .from(departments)
      .where(eq(departments.parentDepartmentId, departmentId));

    if (Number(subDepartments[0]?.count || 0) > 0) {
      return NextResponse.json(
        { error: '하위 부서가 있는 부서는 삭제할 수 없습니다' },
        { status: 400 }
      );
    }

    // 부서 삭제
    await db.delete(departments).where(eq(departments.id, departmentId));

    return NextResponse.json({
      success: true,
      message: '부서가 삭제되었습니다',
    });
  } catch (error) {
    console.error('부서 삭제 오류:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
