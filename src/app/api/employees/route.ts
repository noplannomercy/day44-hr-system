import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { employees, departments, positions } from '@/db/schema';
import { eq, and, or, like, sql, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/session';
import { createEmployeeSchema, employeeQuerySchema } from '@/lib/validations/employee';
import { z } from 'zod';

/**
 * GET /api/employees
 * 직원 목록 조회 (페이지네이션, 검색, 필터)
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
    const query = employeeQuerySchema.parse(searchParams);

    // 권한 확인
    // ADMIN: 모든 직원 조회 가능
    // MANAGER: 모든 직원 조회 가능 (읽기 전용)
    // EMPLOYEE: 본인만 조회 가능
    let whereConditions: any[] = [];

    if (user.role === 'EMPLOYEE') {
      // 직원은 본인만 조회
      if (!user.employeeId) {
        return NextResponse.json({ error: '직원 정보가 없습니다' }, { status: 403 });
      }
      whereConditions.push(eq(employees.id, user.employeeId));
    }

    // 검색 조건 추가
    if (query.search) {
      whereConditions.push(
        or(
          like(employees.name, `%${query.search}%`),
          like(employees.email, `%${query.search}%`),
          like(employees.employeeNumber, `%${query.search}%`)
        )
      );
    }

    // 필터 조건 추가
    if (query.departmentId) {
      whereConditions.push(eq(employees.departmentId, query.departmentId));
    }
    if (query.positionId) {
      whereConditions.push(eq(employees.positionId, query.positionId));
    }
    if (query.status) {
      whereConditions.push(eq(employees.status, query.status));
    }

    // 전체 개수 조회
    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined);

    const total = Number(totalResult[0]?.count || 0);

    // 페이지네이션 계산
    const offset = (query.page - 1) * query.limit;

    // 직원 목록 조회 (부서, 직급 JOIN)
    const employeeList = await db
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
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
      .orderBy(desc(employees.createdAt))
      .limit(query.limit)
      .offset(offset);

    return NextResponse.json({
      data: employeeList,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    });
  } catch (error) {
    console.error('직원 목록 조회 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 파라미터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

/**
 * POST /api/employees
 * 신규 직원 생성 (ADMIN 전용)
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
    const validatedData = createEmployeeSchema.parse(body);

    // 이메일 중복 확인
    const existingEmployee = await db
      .select()
      .from(employees)
      .where(eq(employees.email, validatedData.email))
      .limit(1);

    if (existingEmployee.length > 0) {
      return NextResponse.json({ error: '이미 존재하는 이메일입니다' }, { status: 400 });
    }

    // 부서 존재 확인
    const dept = await db
      .select()
      .from(departments)
      .where(eq(departments.id, validatedData.departmentId))
      .limit(1);

    if (dept.length === 0) {
      return NextResponse.json({ error: '부서를 찾을 수 없습니다' }, { status: 400 });
    }

    // 직급 존재 확인
    const position = await db
      .select()
      .from(positions)
      .where(eq(positions.id, validatedData.positionId))
      .limit(1);

    if (position.length === 0) {
      return NextResponse.json({ error: '직급을 찾을 수 없습니다' }, { status: 400 });
    }

    // employeeNumber 자동 생성 (형식: EMP-YYYYMMDD-XXXX)
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');

    // 오늘 생성된 직원 수 조회
    const todayEmployees = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(like(employees.employeeNumber, `EMP-${dateStr}-%`));

    const count = Number(todayEmployees[0]?.count || 0);
    const employeeNumber = `EMP-${dateStr}-${String(count + 1).padStart(4, '0')}`;

    // 직원 생성
    const newEmployee = await db
      .insert(employees)
      .values({
        employeeNumber,
        name: validatedData.name,
        email: validatedData.email,
        phone: validatedData.phone,
        departmentId: validatedData.departmentId,
        positionId: validatedData.positionId,
        hireDate: validatedData.hireDate,
        salary: validatedData.salary,
        annualLeave: validatedData.annualLeave ?? position[0].defaultAnnualLeave,
        status: 'ACTIVE',
      })
      .returning() as any[];

    // 생성된 직원 정보 조회 (부서, 직급 포함)
    const createdEmployee = await db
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
        status: employees.status,
        salary: employees.salary,
        annualLeave: employees.annualLeave,
        createdAt: employees.createdAt,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .leftJoin(positions, eq(employees.positionId, positions.id))
      .where(eq(employees.id, newEmployee[0].id))
      .limit(1);

    return NextResponse.json(
      {
        data: createdEmployee[0],
        message: '직원이 생성되었습니다',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('직원 생성 오류:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '잘못된 요청 데이터', details: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}
