import { db } from '@/db';
import { StatsCard } from './stats-card';
import { DepartmentPieChart } from '../charts/department-pie-chart';
import { HiringLineChart } from '../charts/hiring-line-chart';
import { RecentActivities } from './recent-activities';
import { Users, UserCheck, Calendar, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type AdminDashboardProps = {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    role: string;
  };
  employee?: any;
};

export async function AdminDashboard({ user, employee }: AdminDashboardProps) {
  // Fetch statistics
  const [
    totalEmployees,
    activeEmployees,
    departments,
    todayAttendance,
    pendingLeaves,
  ] = await Promise.all([
    // Total employees
    db.query.employees.findMany(),

    // Active employees
    db.query.employees.findMany({
      where: (employees, { eq }) => eq(employees.status, 'ACTIVE'),
    }),

    // Departments with employee count
    db.query.departments.findMany({
      with: {
        employees: true,
      },
    }),

    // Today's attendance
    db.query.attendance.findMany({
      where: (attendance, { eq }) =>
        eq(attendance.date, new Date().toISOString().split('T')[0]),
    }),

    // Pending leave requests
    db.query.leaves.findMany({
      where: (leaves, { eq }) => eq(leaves.status, 'PENDING'),
    }),
  ]);

  const activeCount = activeEmployees.length;
  const resignedCount = totalEmployees.length - activeCount;
  const attendanceRate = activeCount > 0
    ? ((todayAttendance.length / activeCount) * 100).toFixed(1)
    : '0';

  // Get monthly hiring data for chart (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const recentEmployees = totalEmployees.filter(emp => {
    const hireDate = new Date(emp.hireDate);
    return hireDate >= sixMonthsAgo;
  });

  // Prepare department data for pie chart
  const departmentData = departments.map(dept => ({
    name: dept.name,
    value: dept.employees?.length || 0,
  })).filter(d => d.value > 0);

  // Prepare hiring trend data
  const monthlyData: { [key: string]: { hired: number; resigned: number } } = {};

  // Initialize last 6 months
  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    monthlyData[key] = { hired: 0, resigned: 0 };
  }

  // Count hired employees
  recentEmployees.forEach(emp => {
    const hireDate = new Date(emp.hireDate);
    const key = `${hireDate.getFullYear()}-${String(hireDate.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyData[key]) {
      monthlyData[key].hired++;
    }
  });

  // Count resigned employees
  totalEmployees.forEach(emp => {
    if (emp.resignationDate) {
      const resignDate = new Date(emp.resignationDate);
      if (resignDate >= sixMonthsAgo) {
        const key = `${resignDate.getFullYear()}-${String(resignDate.getMonth() + 1).padStart(2, '0')}`;
        if (monthlyData[key]) {
          monthlyData[key].resigned++;
        }
      }
    }
  });

  const hiringTrendData = Object.entries(monthlyData).map(([month, data]) => ({
    month,
    입사: data.hired,
    퇴사: data.resigned,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">대시보드</h1>
        <p className="text-muted-foreground">
          안녕하세요, {user.name}님! 전체 현황을 확인하세요.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="전체 직원"
          value={totalEmployees.length}
          icon={Users}
          description={`재직 ${activeCount}명 / 퇴사 ${resignedCount}명`}
        />
        <StatsCard
          title="오늘 출근율"
          value={`${attendanceRate}%`}
          icon={UserCheck}
          description={`${todayAttendance.length}명 / ${activeCount}명 출근`}
        />
        <StatsCard
          title="휴가 승인 대기"
          value={pendingLeaves.length}
          icon={Calendar}
          description="승인이 필요한 휴가 신청"
        />
        <StatsCard
          title="활성 부서"
          value={departments.length}
          icon={TrendingUp}
          description="운영 중인 부서 수"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>부서별 인원</CardTitle>
            <CardDescription>각 부서의 직원 분포</CardDescription>
          </CardHeader>
          <CardContent>
            <DepartmentPieChart data={departmentData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>입사/퇴사 추이</CardTitle>
            <CardDescription>최근 6개월 동향</CardDescription>
          </CardHeader>
          <CardContent>
            <HiringLineChart data={hiringTrendData} />
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities */}
      <RecentActivities />
    </div>
  );
}
