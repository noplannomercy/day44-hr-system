import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { EvaluationList } from '@/components/evaluations/evaluation-list';
import { EvaluationDialog } from '@/components/evaluations/evaluation-dialog';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

type EvaluationWithRelations = {
  id: string;
  employeeId: string;
  evaluatorId: string;
  period: string;
  performanceScore: number;
  attitudeScore: number;
  collaborationScore: number;
  developmentScore: number;
  totalScore: number;
  comments: string | null;
  createdAt: Date;
  updatedAt: Date;
  employee: {
    id: string;
    name: string;
    department: {
      id: string;
      name: string;
    } | null;
    position: {
      id: string;
      name: string;
    } | null;
  };
  evaluator: {
    id: string;
    name: string;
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
  department: {
    id: string;
    name: string;
  } | null;
  position: {
    id: string;
    name: string;
  } | null;
};

export default async function EvaluationsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/login');
  }

  const isAdmin = session.user.role === 'ADMIN';
  const isManager = session.user.role === 'MANAGER';
  const employeeId = session.user.employeeId;

  // Admin can see all evaluations, managers can see their department's evaluations
  // Employees can only see their own evaluations
  let evaluations: EvaluationWithRelations[] = [];

  if (isAdmin) {
    evaluations = await db.query.evaluations.findMany({
      with: {
        employee: {
          with: {
            department: true,
            position: true,
          },
        },
        evaluator: {
          with: {
            department: true,
            position: true,
          },
        },
      },
      orderBy: (evaluations, { desc }) => [desc(evaluations.period)],
    }) as EvaluationWithRelations[];
  } else if (isManager && employeeId) {
    // Get manager's employee record to find their department
    const managerEmployee = await db.query.employees.findFirst({
      where: (employees, { eq }) => eq(employees.id, employeeId),
    });

    if (managerEmployee?.departmentId) {
      // Get all employees in the manager's department
      const deptEmployees = await db.query.employees.findMany({
        where: (employees, { eq }) => eq(employees.departmentId, managerEmployee.departmentId!),
      });

      const deptEmployeeIds = deptEmployees.map((e) => e.id);

      evaluations = await db.query.evaluations.findMany({
        where: (evaluations, { inArray }) =>
          inArray(evaluations.employeeId, deptEmployeeIds),
        with: {
          employee: {
            with: {
              department: true,
              position: true,
            },
          },
          evaluator: {
            with: {
              department: true,
              position: true,
            },
          },
        },
        orderBy: (evaluations, { desc }) => [desc(evaluations.period)],
      }) as EvaluationWithRelations[];
    } else {
      evaluations = [];
    }
  } else if (employeeId) {
    evaluations = await db.query.evaluations.findMany({
      where: (evaluations, { eq }) => eq(evaluations.employeeId, employeeId),
      with: {
        employee: {
          with: {
            department: true,
            position: true,
          },
        },
        evaluator: {
          with: {
            department: true,
            position: true,
          },
        },
      },
      orderBy: (evaluations, { desc }) => [desc(evaluations.period)],
    }) as EvaluationWithRelations[];
  } else {
    evaluations = [];
  }

  // Get all active employees for admin/manager
  const employeeData =
    isAdmin || isManager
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
    department: emp.department,
    position: emp.position,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">인사평가</h1>
          <p className="text-muted-foreground">
            {isAdmin || isManager
              ? '직원 평가를 조회하고 관리합니다'
              : '평가 결과를 확인합니다'}
          </p>
        </div>
        {(isAdmin || isManager) && (
          <EvaluationDialog employees={employees} evaluatorId={employeeId || ''}>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              평가 등록
            </Button>
          </EvaluationDialog>
        )}
      </div>

      <EvaluationList
        evaluations={evaluations}
        isAdmin={isAdmin}
        isManager={isManager}
        employees={employees}
        evaluatorId={employeeId || ''}
      />
    </div>
  );
}
