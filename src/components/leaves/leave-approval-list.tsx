'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';

type Leave = {
  id: string;
  employeeId: string;
  leaveType: 'ANNUAL' | 'HALF_MORNING' | 'HALF_AFTERNOON' | 'SICK' | 'FAMILY';
  startDate: string;
  endDate: string;
  days: number;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  employee: {
    id: string;
    name: string;
    employeeNumber: string;
    department: {
      id: string;
      name: string;
    } | null;
    position: {
      id: string;
      name: string;
    } | null;
  };
};

type LeaveApprovalListProps = {
  leaves: Leave[];
};

export function LeaveApprovalList({ leaves }: LeaveApprovalListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const leaveTypeMap = {
    ANNUAL: '연차',
    HALF_MORNING: '오전반차',
    HALF_AFTERNOON: '오후반차',
    SICK: '병가',
    FAMILY: '경조사',
  };

  const calculateDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return days;
  };

  const handleApprove = async (leaveId: string) => {
    startTransition(async () => {
      try {
        const response = await fetch(`/api/leaves/${leaveId}/approve`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
        });

        const result = await response.json();

        if (response.ok) {
          toast.success('휴가가 승인되었습니다');
          setSelectedLeave(null);
          setAction(null);
          router.refresh();
        } else {
          toast.error(result.error || '승인에 실패했습니다');
        }
      } catch (error) {
        toast.error('승인 중 오류가 발생했습니다');
      }
    });
  };

  const handleReject = async (leaveId: string) => {
    if (!rejectionReason.trim()) {
      toast.error('반려 사유를 입력해주세요');
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/leaves/${leaveId}/reject`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rejectionReason }),
        });

        const result = await response.json();

        if (response.ok) {
          toast.success('휴가가 반려되었습니다');
          setSelectedLeave(null);
          setAction(null);
          setRejectionReason('');
          router.refresh();
        } else {
          toast.error(result.error || '반려에 실패했습니다');
        }
      } catch (error) {
        toast.error('반려 중 오류가 발생했습니다');
      }
    });
  };

  if (leaves.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        승인 대기 중인 휴가가 없습니다
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>직원</TableHead>
              <TableHead>부서</TableHead>
              <TableHead>유형</TableHead>
              <TableHead>기간</TableHead>
              <TableHead>일수</TableHead>
              <TableHead>사유</TableHead>
              <TableHead className="text-right">작업</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leaves.map((leave) => {
              const days = calculateDays(leave.startDate, leave.endDate);

              return (
                <TableRow key={leave.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{leave.employee.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {leave.employee.employeeNumber}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {leave.employee.department?.name || '-'}
                    </div>
                  </TableCell>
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
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => {
                          setSelectedLeave(leave);
                          setAction('approve');
                        }}
                        disabled={isPending}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        승인
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setSelectedLeave(leave);
                          setAction('reject');
                        }}
                        disabled={isPending}
                      >
                        <X className="h-4 w-4 mr-1" />
                        반려
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Approve Dialog */}
      <Dialog
        open={action === 'approve' && !!selectedLeave}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLeave(null);
            setAction(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>휴가 승인</DialogTitle>
            <DialogDescription>
              {selectedLeave?.employee.name}님의 휴가를 승인하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          {selectedLeave && (
            <div className="space-y-2 py-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">기간:</span>
                <span>
                  {new Date(selectedLeave.startDate).toLocaleDateString('ko-KR')}
                  {' ~ '}
                  {new Date(selectedLeave.endDate).toLocaleDateString('ko-KR')}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">일수:</span>
                <span>
                  {calculateDays(selectedLeave.startDate, selectedLeave.endDate)}일
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">유형:</span>
                <span>{leaveTypeMap[selectedLeave.leaveType]}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedLeave(null);
                setAction(null);
              }}
              disabled={isPending}
            >
              취소
            </Button>
            <Button
              onClick={() => selectedLeave && handleApprove(selectedLeave.id)}
              disabled={isPending}
            >
              {isPending ? '처리 중...' : '승인'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog
        open={action === 'reject' && !!selectedLeave}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLeave(null);
            setAction(null);
            setRejectionReason('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>휴가 반려</DialogTitle>
            <DialogDescription>
              {selectedLeave?.employee.name}님의 휴가를 반려하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rejectionReason">
                반려 사유 <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="반려 사유를 입력하세요"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedLeave(null);
                setAction(null);
                setRejectionReason('');
              }}
              disabled={isPending}
            >
              취소
            </Button>
            <Button
              variant="destructive"
              onClick={() => selectedLeave && handleReject(selectedLeave.id)}
              disabled={isPending}
            >
              {isPending ? '처리 중...' : '반려'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
