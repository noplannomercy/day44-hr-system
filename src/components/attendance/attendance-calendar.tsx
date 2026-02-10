'use client';

import { Badge } from '@/components/ui/badge';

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

type AttendanceCalendarProps = {
  attendance: Attendance[];
};

export function AttendanceCalendar({ attendance }: AttendanceCalendarProps) {
  // Create a map of date -> attendance
  const attendanceMap = new Map<string, Attendance>();
  attendance.forEach((a) => {
    attendanceMap.set(a.date, a);
  });

  // Get current month info
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday

  // Generate calendar days
  const calendarDays: (number | null)[] = [];

  // Add empty cells for days before the first day
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(null);
  }

  // Add all days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  const weekDays = ['일', '월', '화', '수', '목', '금', '토'];

  const getStatusBadge = (date: string) => {
    const record = attendanceMap.get(date);
    if (!record) return null;

    const statusMap = {
      PRESENT: { label: '출근', variant: 'default' as const, color: 'bg-green-100 text-green-800' },
      LATE: { label: '지각', variant: 'destructive' as const, color: 'bg-yellow-100 text-yellow-800' },
      ABSENT: { label: '결근', variant: 'destructive' as const, color: 'bg-red-100 text-red-800' },
      HALF_DAY: { label: '반차', variant: 'secondary' as const, color: 'bg-blue-100 text-blue-800' },
    };

    const status = statusMap[record.status];
    return (
      <div className={`text-xs px-2 py-1 rounded ${status.color}`}>
        {status.label}
      </div>
    );
  };

  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return null;
    return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-4">
      {/* Month Header */}
      <div className="text-center text-lg font-semibold">
        {year}년 {month + 1}월
      </div>

      {/* Calendar Grid */}
      <div className="border rounded-lg overflow-hidden">
        {/* Week Days Header */}
        <div className="grid grid-cols-7 bg-muted">
          {weekDays.map((day, index) => (
            <div
              key={day}
              className={`p-2 text-center text-sm font-medium ${
                index === 0 ? 'text-red-600' : index === 6 ? 'text-blue-600' : ''
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7">
          {calendarDays.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="p-2 border-t border-r min-h-24" />;
            }

            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const record = attendanceMap.get(dateStr);
            const isToday = day === now.getDate();
            const isSunday = index % 7 === 0;
            const isSaturday = index % 7 === 6;

            return (
              <div
                key={day}
                className={`p-2 border-t border-r min-h-24 ${
                  isToday ? 'bg-primary/5 border-primary' : ''
                }`}
              >
                <div
                  className={`text-sm font-medium mb-1 ${
                    isSunday ? 'text-red-600' : isSaturday ? 'text-blue-600' : ''
                  } ${isToday ? 'font-bold' : ''}`}
                >
                  {day}
                </div>

                {record && (
                  <div className="space-y-1 text-xs">
                    {getStatusBadge(dateStr)}
                    {record.checkInTime && (
                      <div className="text-muted-foreground">
                        입: {formatTime(record.checkInTime)}
                      </div>
                    )}
                    {record.checkOutTime && (
                      <div className="text-muted-foreground">
                        출: {formatTime(record.checkOutTime)}
                      </div>
                    )}
                    {record.workHours && (
                      <div className="font-medium">
                        {record.workHours.toFixed(1)}h
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 justify-center text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-100 border border-green-300" />
          <span>정상 출근</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-yellow-100 border border-yellow-300" />
          <span>지각</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-100 border border-red-300" />
          <span>결근</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-blue-100 border border-blue-300" />
          <span>반차</span>
        </div>
      </div>
    </div>
  );
}
