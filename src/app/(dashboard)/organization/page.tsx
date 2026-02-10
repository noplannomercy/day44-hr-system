import { db } from '@/db';
import { OrgChart } from '@/components/organization/org-chart';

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

export default async function OrganizationPage() {
  // Fetch all departments with relations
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
        where: (employees, { eq, and }) =>
          and(
            eq(employees.departmentId, dept.id),
            eq(employees.status, 'ACTIVE')
          ),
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
      <div>
        <h1 className="text-3xl font-bold">조직도</h1>
        <p className="text-muted-foreground">회사 조직 구조를 확인합니다</p>
      </div>

      <OrgChart departments={departmentsWithCount} />
    </div>
  );
}
