import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { employees, departments, positions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { updateEmployeeSchema } from '@/lib/validations/employee';
import { z } from 'zod';

/**
 * GET /api/employees/[id]
 * 직원 상세 조회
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

    const { id: employeeId } = await params;

    // 권한 확인
    // EMPLOYEE: 본인만 조회 가능
    if (user.role === 'EMPLOYEE' && user.employeeId !== employeeId) {
      return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
    }

    // 직원 정보 조회 (부서, 직급 JOIN)
    const employee = await db
      .select({
        id: employees.id,
        employeeNumber: employees.employeeNumber,
        name: employees.name,
        email: employees.email,
        phone: employees.phone,
        departmentId: employees.departmentId,
        departmentName: departments.name,
        departmentCode: departments.departmentCode,
        positionId: employees.positionId,
        positionName: positions.name,
        positionLevel: positions.level,
        hireDate: employees.hireDate,
        resignationDate: employees.resignationDate,
        status: employees.status,
        salary: employees.salary,
        annualLeave: employees.annualLeave,
        createdAt: employees.createdAt,
        updatedAt: employees.updatedAt,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .leftJoin(positions, eq(employees.positionId, positions.id))
      .where(eq(employees.id, employeeId))
      .limit(1);

    if (employee.length === 0) {
      return NextResponse.json({ error: '직원을 찾을 수 없습니다' }, { status: 404 });
    }

    return NextResponse.json({ data: employee[0] });
  } catch (error) {
    console.error('직원 조회 오류:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

/**
 * PATCH /api/employees/[id]
 * 직원 정보 수정 (ADMIN 전용)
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

    const { id: employeeId } = await params;

    // 직원 존재 확인
    const existingEmployee = await db
      .select()
      .from(employees)
      .where(eq(employees.id, employeeId))
      .limit(1);

    if (existingEmployee.length === 0) {
      return NextResponse.json({ error: '직원을 찾을 수 없습니다' }, { status: 404 });
    }

    // 요청 본문 파싱 및 검증
    const body = await request.json();
    const validatedData = updateEmployeeSchema.parse(body);

    // 이메일 중복 확인 (본인 제외)
    if (validatedData.email) {
      const duplicateEmail = await db
        .select()
        .from(employees)
        .where(eq(employees.email, validatedData.email))
        .limit(1);

      if (duplicateEmail.length > 0 && duplicateEmail[0].id !== employeeId) {
        return NextResponse.json({ error: '이미 존재하는 이메일입니다' }, { status: 400 });
      }
    }

    // 부서 존재 확인
    if (validatedData.departmentId) {
      const dept = await db
        .select()
        .from(departments)
        .where(eq(departments.id, validatedData.departmentId))
        .limit(1);

      if (dept.length === 0) {
        return NextResponse.json({ error: '부서를 찾을 수 없습니다' }, { status: 400 });
      }
    }

    // 직급 존재 확인
    if (validatedData.positionId) {
      const position = await db
        .select()
        .from(positions)
        .where(eq(positions.id, validatedData.positionId))
        .limit(1);

      if (position.length === 0) {
        return NextResponse.json({ error: '직급을 찾을 수 없습니다' }, { status: 400 });
      }
    }

    // 직원 정보 수정
    await db
      .update(employees)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(employees.id, employeeId));

    // 수정된 직원 정보 조회 (부서, 직급 포함)
    const updatedEmployee = await db
      .select({
        id: employees.id,
        employeeNumber: employees.employeeNumber,
        name: employees.name,
        email: employees.email,
        phone: employees.phone,
        departmentId: employees.departmentId,
        departmentName: departments.name,
        positionId: employees.positionId,
        positionName: positions.name,
        hireDate: employees.hireDate,
        resignationDate: employees.resignationDate,
        status: employees.status,
        salary: employees.salary,
        annualLeave: employees.annualLeave,
        updatedAt: employees.updatedAt,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .leftJoin(positions, eq(employees.positionId, positions.id))
      .where(eq(employees.id, employeeId))
      .limit(1);

    return NextResponse.json({
      data: updatedEmployee[0],
      message: '직원 정보가 수정되었습니다',
    });
  } catch (error) {
    console.error('직원 수정 오류:', error);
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
 * DELETE /api/employees/[id]
 * 직원 삭제 (Soft Delete - ADMIN 전용)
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

    const { id: employeeId } = await params;

    // 직원 존재 확인
    const existingEmployee = await db
      .select()
      .from(employees)
      .where(eq(employees.id, employeeId))
      .limit(1);

    if (existingEmployee.length === 0) {
      return NextResponse.json({ error: '직원을 찾을 수 없습니다' }, { status: 404 });
    }

    // 이미 퇴사 처리된 경우
    if (existingEmployee[0].status === 'RESIGNED') {
      return NextResponse.json({ error: '이미 퇴사 처리된 직원입니다' }, { status: 400 });
    }

    // Soft Delete: status를 RESIGNED로 변경, 퇴사일 기록
    const today = new Date().toISOString().split('T')[0];
    await db
      .update(employees)
      .set({
        status: 'RESIGNED',
        resignationDate: today,
        updatedAt: new Date(),
      })
      .where(eq(employees.id, employeeId));

    return NextResponse.json({
      success: true,
      message: '직원이 퇴사 처리되었습니다',
    });
  } catch (error) {
    console.error('직원 삭제 오류:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
