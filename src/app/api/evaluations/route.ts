import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { evaluations, employees } from '@/db/schema';
import { createEvaluationSchema, evaluationQuerySchema } from '@/lib/validations/evaluation';
import { eq, and, desc, like, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';

/**
 * GET /api/evaluations
 * 인사 평가 조회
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
    const query = evaluationQuerySchema.parse({
      employeeId: searchParams.get('employeeId') || undefined,
      evaluatorId: searchParams.get('evaluatorId') || undefined,
      period: searchParams.get('period') || undefined,
      year: searchParams.get('year') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // 권한에 따른 필터링
    const conditions: any[] = [];

    // EMPLOYEE는 본인 평가만 조회
    if (userRole === 'EMPLOYEE') {
      if (!userEmployeeId) {
        return NextResponse.json({ error: '직원 정보를 찾을 수 없습니다' }, { status: 403 });
      }
      conditions.push(eq(evaluations.employeeId, userEmployeeId));
    }
    // ADMIN, MANAGER는 전체 또는 필터
    else if (query.employeeId) {
      conditions.push(eq(evaluations.employeeId, query.employeeId));
    }

    // 추가 필터
    if (query.evaluatorId) {
      conditions.push(eq(evaluations.evaluatorId, query.evaluatorId));
    }
    if (query.period) {
      conditions.push(eq(evaluations.period, query.period));
    }
    if (query.year) {
      conditions.push(like(evaluations.period, `${query.year}-%`));
    }

    // 페이지네이션
    const offset = (query.page - 1) * query.limit;

    // 평가 목록 조회 (직원 정보 JOIN)
    const evaluationList = await db
      .select({
        id: evaluations.id,
        employeeId: evaluations.employeeId,
        employeeName: sql<string>`e.name`,
        employeeNumber: sql<string>`e.employee_number`,
        evaluatorId: evaluations.evaluatorId,
        evaluatorName: sql<string>`ev.name`,
        period: evaluations.period,
        performanceScore: evaluations.performanceScore,
        attitudeScore: evaluations.attitudeScore,
        collaborationScore: evaluations.collaborationScore,
        developmentScore: evaluations.developmentScore,
        totalScore: evaluations.totalScore,
        comments: evaluations.comments,
        createdAt: evaluations.createdAt,
      })
      .from(evaluations)
      .leftJoin(
        sql`${employees} as e`,
        sql`${evaluations.employeeId} = e.id`
      )
      .leftJoin(
        sql`${employees} as ev`,
        sql`${evaluations.evaluatorId} = ev.id`
      )
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(evaluations.createdAt))
      .limit(query.limit)
      .offset(offset);

    // 전체 개수 조회
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(evaluations)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return NextResponse.json({
      data: evaluationList,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: count,
        totalPages: Math.ceil(count / query.limit),
      },
    });
  } catch (error: any) {
    console.error('평가 목록 조회 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '평가 목록 조회 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/evaluations
 * 인사 평가 생성 (MANAGER, ADMIN만 가능)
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

    // 권한 확인: MANAGER, ADMIN만 가능
    if (userRole !== 'MANAGER' && userRole !== 'ADMIN') {
      return NextResponse.json({ error: '평가 생성 권한이 없습니다' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = createEvaluationSchema.parse(body);

    // 직원 존재 확인
    const employee = await db.query.employees.findFirst({
      where: eq(employees.id, validatedData.employeeId),
    });

    if (!employee) {
      return NextResponse.json({ error: '직원을 찾을 수 없습니다' }, { status: 404 });
    }

    // 평가자 존재 확인
    const evaluator = await db.query.employees.findFirst({
      where: eq(employees.id, validatedData.evaluatorId),
    });

    if (!evaluator) {
      return NextResponse.json({ error: '평가자를 찾을 수 없습니다' }, { status: 404 });
    }

    // 평가 정보 생성
    const evaluationId = nanoid();
    const [newEvaluation] = await db
      .insert(evaluations)
      .values({
        id: evaluationId,
        employeeId: validatedData.employeeId,
        evaluatorId: validatedData.evaluatorId,
        period: validatedData.period,
        performanceScore: validatedData.performanceScore,
        attitudeScore: validatedData.attitudeScore,
        collaborationScore: validatedData.collaborationScore,
        developmentScore: validatedData.developmentScore,
        totalScore: validatedData.totalScore,
        comments: validatedData.comments,
        createdAt: new Date(),
      })
      .returning() as any[];

    return NextResponse.json(
      {
        data: {
          ...newEvaluation,
          employeeName: employee.name,
          employeeNumber: employee.employeeNumber,
          evaluatorName: evaluator.name,
        },
        message: '평가가 생성되었습니다',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('평가 생성 실패:', error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '평가 생성 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
