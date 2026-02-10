import { notFound } from 'next/navigation';
import Link from 'next/link';
import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { employees } from '@/db/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit } from 'lucide-react';

export default async function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const employee = await db.query.employees.findFirst({
    where: eq(employees.id, id),
    with: {
      department: true,
      position: true,
    },
  });

  if (!employee) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/employees">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              목록으로
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{employee.name}</h1>
            <p className="text-muted-foreground">{employee.employeeNumber}</p>
          </div>
        </div>
        {employee.status === 'ACTIVE' && (
          <Link href={`/employees/${id}/edit`}>
            <Button>
              <Edit className="mr-2 h-4 w-4" />
              수정
            </Button>
          </Link>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>기본 정보</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 md:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-muted-foreground">이름</dt>
              <dd className="mt-1 text-sm">{employee.name}</dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-muted-foreground">사번</dt>
              <dd className="mt-1 font-mono text-sm">{employee.employeeNumber}</dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-muted-foreground">이메일</dt>
              <dd className="mt-1 text-sm">{employee.email}</dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-muted-foreground">연락처</dt>
              <dd className="mt-1 text-sm">{employee.phone || '-'}</dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-muted-foreground">부서</dt>
              <dd className="mt-1 text-sm">{employee.department?.name || '-'}</dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-muted-foreground">직급</dt>
              <dd className="mt-1 text-sm">{employee.position?.name || '-'}</dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-muted-foreground">입사일</dt>
              <dd className="mt-1 text-sm">{employee.hireDate}</dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-muted-foreground">상태</dt>
              <dd className="mt-1">
                <Badge variant={employee.status === 'ACTIVE' ? 'default' : 'secondary'}>
                  {employee.status === 'ACTIVE' ? '재직' : '퇴사'}
                </Badge>
              </dd>
            </div>

            {employee.status === 'RESIGNED' && employee.resignationDate && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">퇴사일</dt>
                <dd className="mt-1 text-sm">{employee.resignationDate}</dd>
              </div>
            )}

            {employee.salary && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">급여</dt>
                <dd className="mt-1 text-sm">{employee.salary.toLocaleString()}원</dd>
              </div>
            )}

            <div>
              <dt className="text-sm font-medium text-muted-foreground">연차</dt>
              <dd className="mt-1 text-sm">{employee.annualLeave}일</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
