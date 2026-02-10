import { db } from '@/db';
import { EmployeeForm } from '@/components/employees/employee-form';

export default async function NewEmployeePage() {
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
        <h1 className="text-3xl font-bold">직원 등록</h1>
        <p className="text-muted-foreground">새로운 직원을 등록합니다</p>
      </div>

      <EmployeeForm
        departments={departments}
        positions={positions}
      />
    </div>
  );
}
