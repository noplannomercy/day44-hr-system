import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { AttendanceCalendar } from '@/components/attendance/attendance-calendar';
import { CheckInOutButtons } from '@/components/attendance/check-in-out-buttons';
import { AttendanceStats } from '@/components/attendance/attendance-stats';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Clock } from 'lucide-react';

export default async function AttendancePage() {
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

  // Get today's attendance
  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = await db.query.attendance.findFirst({
    where: (attendance, { eq, and }) =>
      and(
        eq(attendance.employeeId, employee.id),
        eq(attendance.date, today)
      ),
  });

  // Get this month's attendance records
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
    orderBy: (attendance, { asc }) => [asc(attendance.date)],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">근태 관리</h1>
        <p className="text-muted-foreground">
          출퇴근 기록 및 근무 시간을 관리합니다
        </p>
      </div>

      {/* Check In/Out Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            오늘 출퇴근
          </CardTitle>
          <CardDescription>
            {new Date().toLocaleDateString('ko-KR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long',
            })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CheckInOutButtons
            employeeId={employee.id}
            todayAttendance={todayAttendance}
          />
        </CardContent>
      </Card>

      {/* Stats Section */}
      <AttendanceStats
        employeeId={employee.id}
        monthAttendance={monthAttendance}
      />

      {/* Calendar Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            이번 달 근태 현황
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AttendanceCalendar attendance={monthAttendance} />
        </CardContent>
      </Card>
    </div>
  );
}
