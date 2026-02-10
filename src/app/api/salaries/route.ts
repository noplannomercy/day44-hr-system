import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { salaries, employees } from '@/db/schema';
import { createSalarySchema, salaryQuerySchema } from '@/lib/validations/salary';
import { eq, and, desc, like, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

/**
 * GET /api/salaries
 * 급여 정보 조회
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
    const query = salaryQuerySchema.parse({
      employeeId: searchParams.get('employeeId') || undefined,
      yearMonth: searchParams.get('yearMonth') || undefined,
      year: searchParams.get('year') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // 권한에 따른 필터링
    const conditions: any[] = [];

    // EMPLOYEE는 본인 급여만 조회
    if (userRole === 'EMPLOYEE') {
      if (!userEmployeeId) {
        return NextResponse.json({ error: '직원 정보를 찾을 수 없습니다' }, { status: 403 });
      }
      conditions.push(eq(salaries.employeeId, userEmployeeId));
    }
    // ADMIN은 전체, 필터가 있으면 해당 직원
    else if (query.employeeId) {
      conditions.push(eq(salaries.employeeId, query.employeeId));
    }

    // 추가 필터
    if (query.yearMonth) {
      conditions.push(eq(salaries.yearMonth, query.yearMonth));
    }
    if (query.year) {
      conditions.push(like(salaries.yearMonth, `${query.year}-%`));
    }

    // 페이지네이션
    const offset = (query.page - 1) * query.limit;

    // 급여 목록 조회 (직원 정보 JOIN)
    const salaryList = await db
      .select({
        id: salaries.id,
        employeeId: salaries.employeeId,
        employeeName: employees.name,
        employeeNumber: employees.employeeNumber,
        yearMonth: salaries.yearMonth,
        baseSalary: salaries.baseSalary,
        mealAllowance: salaries.mealAllowance,
        transportAllowance: salaries.transportAllowance,
        tax: salaries.tax,
        netSalary: salaries.netSalary,
        createdAt: salaries.createdAt,
      })
      .from(salaries)
      .leftJoin(employees, eq(salaries.employeeId, employees.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(salaries.yearMonth))
      .limit(query.limit)
      .offset(offset);

    // 전체 개수 조회
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(salaries)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return NextResponse.json({
      data: salaryList,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: count,
        totalPages: Math.ceil(count / query.limit),
      },
    });
  } catch (error: any) {
    console.error('급여 목록 조회 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '급여 목록 조회 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/salaries
 * 급여 정보 생성 (ADMIN만 가능)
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

    // 권한 확인: ADMIN만 가능
    if (userRole !== 'ADMIN') {
      return NextResponse.json({ error: '급여 생성 권한이 없습니다' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = createSalarySchema.parse(body);

    // 직원 존재 확인
    const employee = await db.query.employees.findFirst({
      where: eq(employees.id, validatedData.employeeId),
    });

    if (!employee) {
      return NextResponse.json({ error: '직원을 찾을 수 없습니다' }, { status: 404 });
    }

    // 중복 확인 (같은 직원의 같은 년월)
    const existingSalary = await db.query.salaries.findFirst({
      where: and(
        eq(salaries.employeeId, validatedData.employeeId),
        eq(salaries.yearMonth, validatedData.yearMonth)
      ),
    });

    if (existingSalary) {
      return NextResponse.json(
        { error: '해당 년월의 급여 정보가 이미 존재합니다' },
        { status: 400 }
      );
    }

    // 급여 정보 생성
    const salaryId = nanoid();
    const [newSalary] = await db
      .insert(salaries)
      .values({
        id: salaryId,
        employeeId: validatedData.employeeId,
        yearMonth: validatedData.yearMonth,
        baseSalary: validatedData.baseSalary,
        mealAllowance: validatedData.mealAllowance,
        transportAllowance: validatedData.transportAllowance,
        tax: validatedData.tax,
        netSalary: validatedData.netSalary,
        createdAt: new Date(),
      })
      .returning() as any[];

    return NextResponse.json(
      {
        data: {
          ...newSalary,
          employeeName: employee.name,
          employeeNumber: employee.employeeNumber,
        },
        message: '급여 정보가 생성되었습니다',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('급여 생성 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '급여 생성 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
