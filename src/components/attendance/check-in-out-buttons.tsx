'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LogIn, LogOut, Clock } from 'lucide-react';
import { toast } from 'sonner';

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

type CheckInOutButtonsProps = {
  employeeId: string;
  todayAttendance: Attendance | null | undefined;
};

export function CheckInOutButtons({
  employeeId,
  todayAttendance,
}: CheckInOutButtonsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleCheckIn = async () => {
    startTransition(async () => {
      try {
        const response = await fetch('/api/attendance/check-in', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ employeeId }),
        });

        const result = await response.json();

        if (response.ok) {
          toast.success('출근이 기록되었습니다');
          router.refresh();
        } else {
          toast.error(result.error || '출근 기록에 실패했습니다');
        }
      } catch (error) {
        toast.error('출근 기록 중 오류가 발생했습니다');
      }
    });
  };

  const handleCheckOut = async () => {
    startTransition(async () => {
      try {
        const response = await fetch('/api/attendance/check-out', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ employeeId }),
        });

        const result = await response.json();

        if (response.ok) {
          toast.success('퇴근이 기록되었습니다');
          router.refresh();
        } else {
          toast.error(result.error || '퇴근 기록에 실패했습니다');
        }
      } catch (error) {
        toast.error('퇴근 기록 중 오류가 발생했습니다');
      }
    });
  };

  const hasCheckedIn = todayAttendance?.checkInTime;
  const hasCheckedOut = todayAttendance?.checkOutTime;

  // Format time for display
  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return null;
    return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Calculate work hours
  const getWorkHours = () => {
    if (!todayAttendance?.workHours) return null;
    const hours = Math.floor(todayAttendance.workHours);
    const minutes = Math.round((todayAttendance.workHours - hours) * 60);
    return `${hours}시간 ${minutes}분`;
  };

  const statusBadge = () => {
    if (!todayAttendance) return null;

    const statusMap = {
      PRESENT: { label: '정상 출근', variant: 'default' as const },
      LATE: { label: '지각', variant: 'destructive' as const },
      ABSENT: { label: '결근', variant: 'destructive' as const },
      HALF_DAY: { label: '반차', variant: 'secondary' as const },
    };

    const status = statusMap[todayAttendance.status];
    return <Badge variant={status.variant}>{status.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Status & Times Display */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Check In Time */}
        <div className="flex flex-col items-center p-4 border rounded-lg">
          <div className="text-sm text-muted-foreground mb-2">출근 시간</div>
          {hasCheckedIn ? (
            <div className="flex items-center gap-2">
              <LogIn className="h-4 w-4 text-green-600" />
              <span className="text-2xl font-bold">
                {formatTime(todayAttendance.checkInTime)}
              </span>
            </div>
          ) : (
            <div className="text-2xl font-bold text-muted-foreground">--:--</div>
          )}
        </div>

        {/* Check Out Time */}
        <div className="flex flex-col items-center p-4 border rounded-lg">
          <div className="text-sm text-muted-foreground mb-2">퇴근 시간</div>
          {hasCheckedOut ? (
            <div className="flex items-center gap-2">
              <LogOut className="h-4 w-4 text-blue-600" />
              <span className="text-2xl font-bold">
                {formatTime(todayAttendance.checkOutTime)}
              </span>
            </div>
          ) : (
            <div className="text-2xl font-bold text-muted-foreground">--:--</div>
          )}
        </div>

        {/* Work Hours */}
        <div className="flex flex-col items-center p-4 border rounded-lg">
          <div className="text-sm text-muted-foreground mb-2">근무 시간</div>
          {getWorkHours() ? (
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span className="text-2xl font-bold">{getWorkHours()}</span>
            </div>
          ) : (
            <div className="text-2xl font-bold text-muted-foreground">--:--</div>
          )}
        </div>
      </div>

      {/* Status Badge */}
      {todayAttendance && (
        <div className="flex justify-center">{statusBadge()}</div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-4 justify-center">
        <Button
          size="lg"
          onClick={handleCheckIn}
          disabled={isPending || !!hasCheckedIn}
          className="w-40"
        >
          <LogIn className="mr-2 h-5 w-5" />
          출근
        </Button>

        <Button
          size="lg"
          onClick={handleCheckOut}
          disabled={isPending || !hasCheckedIn || !!hasCheckedOut}
          variant="secondary"
          className="w-40"
        >
          <LogOut className="mr-2 h-5 w-5" />
          퇴근
        </Button>
      </div>

      {/* Help Text */}
      <div className="text-center text-sm text-muted-foreground">
        {!hasCheckedIn && '출근 버튼을 눌러 근무를 시작하세요'}
        {hasCheckedIn && !hasCheckedOut && '퇴근 버튼을 눌러 근무를 종료하세요'}
        {hasCheckedOut && '오늘 근무가 완료되었습니다'}
      </div>
    </div>
  );
}
