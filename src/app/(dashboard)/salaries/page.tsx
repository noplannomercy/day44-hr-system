import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { SalaryList } from '@/components/salaries/salary-list';
import { SalaryDialog } from '@/components/salaries/salary-dialog';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

type SalaryWithRelations = {
  id: string;
  employeeId: string;
  yearMonth: string;
  baseSalary: number;
  mealAllowance: number;
  transportAllowance: number;
  tax: number;
  netSalary: number;
  createdAt: Date;
  updatedAt: Date;
  employee: {
    id: string;
    name: string;
    employeeNumber: string;
    department: {
      id: string;
      name: string;
    } | null;
    position: {
      id: string;
      name: string;
    } | null;
  };
};

type EmployeeForDialog = {
  id: string;
  name: string;
  email: string;
  employeeNumber: string;
  department: {
    id: string;
    name: string;
  } | null;
  position: {
    id: string;
    name: string;
  } | null;
};

export default async function SalariesPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/login');
  }

  const isAdmin = session.user.role === 'ADMIN';
  const employeeId = session.user.employeeId;

  // Admin can see all salaries, employees can only see their own
  let salaries: SalaryWithRelations[] = [];

  if (isAdmin) {
    salaries = (await db.query.salaries.findMany({
      with: {
        employee: {
          with: {
            department: true,
            position: true,
          },
        },
      },
      orderBy: (salaries, { desc }) => [desc(salaries.yearMonth)],
    })) as SalaryWithRelations[];
  } else if (employeeId) {
    salaries = (await db.query.salaries.findMany({
      where: (salaries, { eq }) => eq(salaries.employeeId, employeeId),
      with: {
        employee: {
          with: {
            department: true,
            position: true,
          },
        },
      },
      orderBy: (salaries, { desc }) => [desc(salaries.yearMonth)],
    })) as SalaryWithRelations[];
  } else {
    salaries = [];
  }

  // Get all active employees for admin
  const employeeData = isAdmin
    ? await db.query.employees.findMany({
        where: (employees, { eq }) => eq(employees.status, 'ACTIVE'),
        with: {
          department: true,
          position: true,
        },
        orderBy: (employees, { asc }) => [asc(employees.name)],
      })
    : [];

  const employees: EmployeeForDialog[] = employeeData.map(emp => ({
    id: emp.id,
    name: emp.name,
    email: emp.email,
    employeeNumber: emp.employeeNumber,
    department: emp.department,
    position: emp.position,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">급여 관리</h1>
          <p className="text-muted-foreground">
            {isAdmin ? '급여 정보를 조회하고 관리합니다' : '급여 명세서를 확인합니다'}
          </p>
        </div>
        {isAdmin && (
          <SalaryDialog employees={employees}>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              급여 등록
            </Button>
          </SalaryDialog>
        )}
      </div>

      <SalaryList salaries={salaries} isAdmin={isAdmin} employees={employees} />
    </div>
  );
}
