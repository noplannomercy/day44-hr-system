import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { LeaveRequestDialog } from '@/components/leaves/leave-request-dialog';
import { LeaveList } from '@/components/leaves/leave-list';
import { LeaveApprovalList } from '@/components/leaves/leave-approval-list';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Plus, Palmtree } from 'lucide-react';

export default async function LeavesPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.employeeId) {
    redirect('/login');
  }

  // Get current employee
  const employee = await db.query.employees.findFirst({
    where: (employees, { eq }) => eq(employees.id, session.user.employeeId!),
    with: {
      department: true,
      position: true,
    },
  });

  if (!employee) {
    redirect('/login');
  }

  // Get employee's leave requests
  const myLeaves = await db.query.leaves.findMany({
    where: (leaves, { eq }) => eq(leaves.employeeId, employee.id),
    orderBy: (leaves, { desc }) => [desc(leaves.createdAt)],
  });

  // Calculate used leave days
  const approvedLeaves = myLeaves.filter((leave) => leave.status === 'APPROVED');
  const usedDays = approvedLeaves.reduce((sum, leave) => {
    // Calculate days between start and end date
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return sum + days;
  }, 0);

  const remainingDays = (employee.annualLeave || 0) - usedDays;

  // For managers/admins: get pending leave requests from their department
  let pendingLeaves: any[] = [];
  if (session.user.role === 'MANAGER' || session.user.role === 'ADMIN') {
    if (session.user.role === 'ADMIN') {
      // Admin can see all pending requests
      pendingLeaves = await db.query.leaves.findMany({
        where: (leaves, { eq }) => eq(leaves.status, 'PENDING'),
        with: {
          employee: {
            with: {
              department: true,
              position: true,
            },
          },
        },
        orderBy: (leaves, { asc }) => [asc(leaves.createdAt)],
      });
    } else if (employee.department) {
      // Manager can see their department's pending requests
      const deptEmployees = await db.query.employees.findMany({
        where: (employees, { eq }) => eq(employees.departmentId, employee.departmentId!),
      });

      const employeeIds = deptEmployees.map((emp) => emp.id);

      pendingLeaves = await db.query.leaves.findMany({
        where: (leaves, { eq, and, inArray }) =>
          and(
            eq(leaves.status, 'PENDING'),
            inArray(leaves.employeeId, employeeIds)
          ),
        with: {
          employee: {
            with: {
              department: true,
              position: true,
            },
          },
        },
        orderBy: (leaves, { asc }) => [asc(leaves.createdAt)],
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">휴가 관리</h1>
          <p className="text-muted-foreground">
            휴가 신청 및 사용 내역을 관리합니다
          </p>
        </div>
        <LeaveRequestDialog employeeId={employee.id}>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            휴가 신청
          </Button>
        </LeaveRequestDialog>
      </div>

      {/* Leave Balance Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">총 연차</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{employee.annualLeave || 0}일</div>
            <p className="text-xs text-muted-foreground">기본 부여 연차</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">사용 연차</CardTitle>
            <Palmtree className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usedDays}일</div>
            <p className="text-xs text-muted-foreground">승인된 휴가</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">잔여 연차</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{remainingDays}일</div>
            <p className="text-xs text-muted-foreground">사용 가능</p>
          </CardContent>
        </Card>
      </div>

      {/* Pending Approvals (for Managers/Admins) */}
      {(session.user.role === 'MANAGER' || session.user.role === 'ADMIN') &&
        pendingLeaves.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>승인 대기 중인 휴가</CardTitle>
              <CardDescription>
                {session.user.role === 'ADMIN'
                  ? '전체 직원의 휴가 승인 요청'
                  : '우리 부서의 휴가 승인 요청'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LeaveApprovalList leaves={pendingLeaves} />
            </CardContent>
          </Card>
        )}

      {/* My Leave Requests */}
      <Card>
        <CardHeader>
          <CardTitle>내 휴가 신청 내역</CardTitle>
          <CardDescription>
            신청한 휴가의 승인 상태를 확인할 수 있습니다
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LeaveList leaves={myLeaves} />
        </CardContent>
      </Card>
    </div>
  );
}
