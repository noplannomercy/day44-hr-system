import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AdminDashboard } from '@/components/dashboard/admin-dashboard';
import { EmployeeDashboard } from '@/components/dashboard/employee-dashboard';
import { db } from '@/db';

type EmployeeData = {
  id: string;
  name: string;
  email: string;
  employeeNumber: string;
  annualLeave: number | null;
  department?: {
    id: string;
    name: string;
  } | null;
  position?: {
    id: string;
    name: string;
  } | null;
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/login');
  }

  // Get current employee
  const employeeData = session.user.employeeId
    ? await db.query.employees.findFirst({
        where: (employees, { eq }) => eq(employees.id, session.user.employeeId!),
        with: {
          department: true,
          position: true,
        },
      })
    : null;

  const employee: EmployeeData | null = employeeData
    ? {
        id: employeeData.id,
        name: employeeData.name,
        email: employeeData.email,
        employeeNumber: employeeData.employeeNumber,
        annualLeave: employeeData.annualLeave,
        department: employeeData.department,
        position: employeeData.position,
      }
    : null;

  // Render role-based dashboard
  if (session.user.role === 'ADMIN') {
    return <AdminDashboard user={session.user} employee={employee} />;
  }

  if (session.user.role === 'MANAGER') {
    // Managers see admin dashboard (same features but potentially filtered data)
    return <AdminDashboard user={session.user} employee={employee} />;
  }

  // EMPLOYEE role
  if (!employee) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">직원 정보를 찾을 수 없습니다</h1>
          <p className="text-muted-foreground">관리자에게 문의하세요</p>
        </div>
      </div>
    );
  }

  return <EmployeeDashboard employee={employee} />;
}
