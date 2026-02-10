import { Suspense } from 'react';
import Link from 'next/link';
import { db } from '@/db';
import { employees } from '@/db/schema';
import { eq, and, or, like } from 'drizzle-orm';
import { Button } from '@/components/ui/button';
import { EmployeeTable } from '@/components/employees/employee-table';
import { EmployeeSearch } from '@/components/employees/employee-search';
import { Plus } from 'lucide-react';

type EmployeeWithRelations = {
  id: string;
  employeeNumber: string;
  name: string;
  email: string;
  phone: string | null;
  status: 'ACTIVE' | 'RESIGNED';
  hireDate: string;
  department?: { id: string; name: string } | null;
  position?: { id: string; name: string } | null;
};

interface SearchParams {
  search?: string;
  departmentId?: string;
  positionId?: string;
  status?: 'ACTIVE' | 'RESIGNED';
  page?: string;
}

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const search = params.search || '';
  const departmentId = params.departmentId;
  const positionId = params.positionId;
  const status = params.status || 'ACTIVE';
  const page = parseInt(params.page || '1');
  const limit = 20;
  const offset = (page - 1) * limit;

  // Build where conditions
  const conditions = [];

  if (status) {
    conditions.push(eq(employees.status, status));
  }

  if (search) {
    conditions.push(
      or(
        like(employees.name, `%${search}%`),
        like(employees.email, `%${search}%`),
        like(employees.employeeNumber, `%${search}%`)
      )
    );
  }

  if (departmentId) {
    conditions.push(eq(employees.departmentId, departmentId));
  }

  if (positionId) {
    conditions.push(eq(employees.positionId, positionId));
  }

  // Fetch employees with relations
  const employeeData = await db.query.employees.findMany({
    where: conditions.length > 0 ? and(...conditions) : undefined,
    with: {
      department: true,
      position: true,
    },
    limit,
    offset,
    orderBy: (employees, { desc }) => [desc(employees.createdAt)],
  });

  // Map to expected type
  const employeeList: EmployeeWithRelations[] = employeeData.map(emp => ({
    id: emp.id,
    employeeNumber: emp.employeeNumber,
    name: emp.name,
    email: emp.email,
    phone: emp.phone,
    status: emp.status,
    hireDate: emp.hireDate,
    department: emp.department,
    position: emp.position,
  }));

  // Get total count for pagination
  const totalEmployees = await db.query.employees.findMany({
    where: conditions.length > 0 ? and(...conditions) : undefined,
  });

  const totalPages = Math.ceil(totalEmployees.length / limit);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">직원 관리</h1>
          <p className="text-muted-foreground">직원 정보를 조회하고 관리합니다</p>
        </div>
        <Link href="/employees/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            신규 등록
          </Button>
        </Link>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <EmployeeSearch />
      </Suspense>

      <EmployeeTable
        employees={employeeList}
        currentPage={page}
        totalPages={totalPages}
      />
    </div>
  );
}
