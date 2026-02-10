'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Clock, AlertTriangle, CheckCircle } from 'lucide-react';

type Attendance = {
  id: string;
  employeeId: string;
  date: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'HALF_DAY';
  workHours: number | null;
  notes: string | null;
};

type AttendanceStatsProps = {
  employeeId: string;
  monthAttendance: Attendance[];
};

export function AttendanceStats({ employeeId, monthAttendance }: AttendanceStatsProps) {
  // Calculate statistics
  const totalDays = monthAttendance.length;
  const presentDays = monthAttendance.filter((a) => a.status === 'PRESENT').length;
  const lateDays = monthAttendance.filter((a) => a.status === 'LATE').length;
  const absentDays = monthAttendance.filter((a) => a.status === 'ABSENT').length;

  // Calculate total work hours
  const totalWorkHours = monthAttendance.reduce((sum, a) => {
    return sum + (a.workHours || 0);
  }, 0);

  const averageWorkHours = totalDays > 0 ? totalWorkHours / totalDays : 0;

  const stats = [
    {
      title: '출근 일수',
      value: `${totalDays}일`,
      icon: Calendar,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: '정상 출근',
      value: `${presentDays}일`,
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: '지각',
      value: `${lateDays}일`,
      icon: AlertTriangle,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
    },
    {
      title: '평균 근무시간',
      value: `${averageWorkHours.toFixed(1)}h`,
      icon: Clock,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-full ${stat.bgColor}`}>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
