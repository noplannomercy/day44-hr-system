import { db } from '@/db';
import { Button } from '@/components/ui/button';
import { DepartmentList } from '@/components/departments/department-list';
import { DepartmentDialog } from '@/components/departments/department-dialog';
import { Plus } from 'lucide-react';

type DepartmentWithCount = {
  id: string;
  departmentCode: string;
  name: string;
  parentDepartmentId: string | null;
  managerId: string | null;
  createdAt: Date;
  updatedAt: Date | null;
  parentDepartment?: {
    id: string;
    name: string;
  } | null;
  manager?: {
    id: string;
    name: string;
  } | null;
  employeeCount: number;
};

export default async function DepartmentsPage() {
  const departments = await db.query.departments.findMany({
    with: {
      manager: true,
      parentDepartment: true,
    },
    orderBy: (departments, { asc }) => [asc(departments.departmentCode)],
  });

  // Count employees in each department
  const departmentsWithCount = await Promise.all(
    departments.map(async (dept) => {
      const employees = await db.query.employees.findMany({
        where: (employees, { eq }) => eq(employees.departmentId, dept.id),
      });
      return {
        id: dept.id,
        departmentCode: dept.departmentCode,
        name: dept.name,
        parentDepartmentId: dept.parentDepartmentId,
        managerId: dept.managerId,
        createdAt: dept.createdAt,
        updatedAt: dept.updatedAt,
        parentDepartment: dept.parentDepartment,
        manager: dept.manager,
        employeeCount: employees.length,
      } satisfies DepartmentWithCount;
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">부서 관리</h1>
          <p className="text-muted-foreground">부서 정보를 조회하고 관리합니다</p>
        </div>
        <DepartmentDialog>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            부서 추가
          </Button>
        </DepartmentDialog>
      </div>

      <DepartmentList departments={departmentsWithCount} />
    </div>
  );
}
