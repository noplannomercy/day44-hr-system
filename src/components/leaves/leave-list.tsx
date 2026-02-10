'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

type Leave = {
  id: string;
  employeeId: string;
  leaveType: 'ANNUAL' | 'HALF_MORNING' | 'HALF_AFTERNOON' | 'SICK' | 'FAMILY';
  startDate: string;
  endDate: string;
  days: number;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approverId: string | null;
  approvedAt: Date | null;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date | null;
};

type LeaveListProps = {
  leaves: Leave[];
};

export function LeaveList({ leaves }: LeaveListProps) {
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

  const calculateDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return days;
  };

  if (leaves.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        신청한 휴가가 없습니다
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>유형</TableHead>
            <TableHead>기간</TableHead>
            <TableHead>일수</TableHead>
            <TableHead>사유</TableHead>
            <TableHead>상태</TableHead>
            <TableHead>신청일</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leaves.map((leave) => {
            const status = statusBadgeMap[leave.status];
            const days = calculateDays(leave.startDate, leave.endDate);

            return (
              <TableRow key={leave.id}>
                <TableCell className="font-medium">
                  {leaveTypeMap[leave.leaveType]}
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    {new Date(leave.startDate).toLocaleDateString('ko-KR')}
                    {' ~ '}
                    {new Date(leave.endDate).toLocaleDateString('ko-KR')}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{days}일</Badge>
                </TableCell>
                <TableCell className="max-w-xs truncate">
                  {leave.reason}
                </TableCell>
                <TableCell>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(leave.createdAt).toLocaleDateString('ko-KR')}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
