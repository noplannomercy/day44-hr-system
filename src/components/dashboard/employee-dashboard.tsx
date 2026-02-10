import { db } from '@/db';
import { StatsCard } from './stats-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Palmtree, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

type EmployeeDashboardProps = {
  employee: {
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
};

export async function EmployeeDashboard({ employee }: EmployeeDashboardProps) {
  // Get today's attendance
  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = await db.query.attendance.findFirst({
    where: (attendance, { eq, and }) =>
      and(
        eq(attendance.employeeId, employee.id),
        eq(attendance.date, today)
      ),
  });

  // Get this month's attendance
  const currentMonth = new Date();
  const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

  const monthAttendance = await db.query.attendance.findMany({
    where: (attendance, { eq, and, gte, lte }) =>
      and(
        eq(attendance.employeeId, employee.id),
        gte(attendance.date, firstDay.toISOString().split('T')[0]),
        lte(attendance.date, lastDay.toISOString().split('T')[0])
      ),
  });

  // Get leave requests
  const myLeaves = await db.query.leaves.findMany({
    where: (leaves, { eq }) => eq(leaves.employeeId, employee.id),
    orderBy: (leaves, { desc }) => [desc(leaves.createdAt)],
    limit: 5,
  });

  // Calculate stats
  const presentDays = monthAttendance.filter(a => a.status === 'PRESENT').length;
  const lateDays = monthAttendance.filter(a => a.status === 'LATE').length;

  const approvedLeaves = myLeaves.filter(l => l.status === 'APPROVED');
  const usedLeaves = approvedLeaves.reduce((sum, leave) => {
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return sum + days;
  }, 0);

  const remainingLeaves = (employee.annualLeave || 0) - usedLeaves;

  const totalWorkHours = monthAttendance.reduce((sum, a) => sum + (a.workHours || 0), 0);
  const avgWorkHours = monthAttendance.length > 0
    ? (totalWorkHours / monthAttendance.length).toFixed(1)
    : '0';

  const leaveTypeMap = {
    ANNUAL: '연차',
    HALF_MORNING: '오전반차',
    HALF_AFTERNOON: '오후반차',
    SICK: '병가',
    FAMILY: '경조사',
  };

  const statusBadgeMap = {
    PENDING: { label: '대기중', variant: 'secondary' as const },
    APPROVED: { label: '승인', variant: 'default' as const },
    REJECTED: { label: '반려', variant: 'destructive' as const },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">내 대시보드</h1>
        <p className="text-muted-foreground">
          안녕하세요, {employee.name}님! ({employee.department?.name} · {employee.position?.name})
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="이번 달 출근"
          value={presentDays}
          icon={CheckCircle}
          description={`지각 ${lateDays}일`}
        />
        <StatsCard
          title="평균 근무시간"
          value={`${avgWorkHours}h`}
          icon={Clock}
          description="이번 달 평균"
        />
        <StatsCard
          title="잔여 연차"
          value={remainingLeaves}
          icon={Palmtree}
          description={`총 ${employee.annualLeave || 0}일 중 ${usedLeaves}일 사용`}
        />
        <StatsCard
          title="오늘 근태"
          value={todayAttendance ? '출근' : '미출근'}
          icon={Calendar}
          description={
            todayAttendance?.checkOutTime
              ? `${todayAttendance.workHours?.toFixed(1)}시간 근무`
              : todayAttendance?.checkInTime
              ? '근무 중'
              : '출근 전'
          }
        />
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>빠른 작업</CardTitle>
          <CardDescription>자주 사용하는 기능에 빠르게 접근하세요</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 md:grid-cols-3">
            <Link href="/attendance">
              <Button variant="outline" className="w-full">
                <Clock className="mr-2 h-4 w-4" />
                출퇴근 기록
              </Button>
            </Link>
            <Link href="/leaves">
              <Button variant="outline" className="w-full">
                <Palmtree className="mr-2 h-4 w-4" />
                휴가 신청
              </Button>
            </Link>
            <Link href={`/employees/${employee.id}`}>
              <Button variant="outline" className="w-full">
                <CheckCircle className="mr-2 h-4 w-4" />
                내 정보
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Recent Leave Requests */}
      <Card>
        <CardHeader>
          <CardTitle>최근 휴가 신청</CardTitle>
          <CardDescription>최근 5개의 휴가 신청 내역</CardDescription>
        </CardHeader>
        <CardContent>
          {myLeaves.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              신청한 휴가가 없습니다
            </div>
          ) : (
            <div className="space-y-3">
              {myLeaves.map((leave) => {
                const status = statusBadgeMap[leave.status];
                return (
                  <div
                    key={leave.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {leaveTypeMap[leave.leaveType]}
                        </span>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {new Date(leave.startDate).toLocaleDateString('ko-KR')}
                        {' ~ '}
                        {new Date(leave.endDate).toLocaleDateString('ko-KR')}
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(leave.createdAt).toLocaleDateString('ko-KR')}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
