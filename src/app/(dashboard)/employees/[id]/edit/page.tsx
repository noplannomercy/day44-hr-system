import { notFound } from 'next/navigation';
import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { employees } from '@/db/schema';
import { EmployeeForm } from '@/components/employees/employee-form';

export default async function EditEmployeePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const employee = await db.query.employees.findFirst({
    where: eq(employees.id, id),
  });

  if (!employee) {
    notFound();
  }

  // Fetch departments and positions for the form
  const departments = await db.query.departments.findMany({
    orderBy: (departments, { asc }) => [asc(departments.name)],
  });

  const positions = await db.query.positions.findMany({
    orderBy: (positions, { asc }) => [asc(positions.level)],
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">직원 정보 수정</h1>
        <p className="text-muted-foreground">{employee.name}님의 정보를 수정합니다</p>
      </div>

      <EmployeeForm
        employee={employee}
        departments={departments}
        positions={positions}
      />
    </div>
  );
}
