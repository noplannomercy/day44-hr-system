'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

type LeaveRequestDialogProps = {
  children: React.ReactNode;
  employeeId: string;
};

export function LeaveRequestDialog({ children, employeeId }: LeaveRequestDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [leaveType, setLeaveType] = useState('ANNUAL');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const data = {
      employeeId,
      leaveType,
      startDate: formData.get('startDate') as string,
      endDate: formData.get('endDate') as string,
      reason: formData.get('reason') as string,
    };

    startTransition(async () => {
      try {
        const response = await fetch('/api/leaves', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });

        const result = await response.json();

        if (response.ok) {
          toast.success('휴가 신청이 완료되었습니다');
          setOpen(false);
          router.refresh();
        } else {
          toast.error(result.error || '휴가 신청에 실패했습니다');
        }
      } catch (error) {
        toast.error('휴가 신청 중 오류가 발생했습니다');
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>휴가 신청</DialogTitle>
          <DialogDescription>
            휴가 정보를 입력하고 승인을 요청하세요
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="leaveType">
              휴가 유형 <span className="text-destructive">*</span>
            </Label>
            <Select value={leaveType} onValueChange={setLeaveType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ANNUAL">연차</SelectItem>
                <SelectItem value="SICK">병가</SelectItem>
                <SelectItem value="HALF_DAY">반차</SelectItem>
                <SelectItem value="UNPAID">무급휴가</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">
                시작일 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="startDate"
                name="startDate"
                type="date"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endDate">
                종료일 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="endDate"
                name="endDate"
                type="date"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">
              사유 <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              name="reason"
              placeholder="휴가 사유를 입력하세요"
              rows={3}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              취소
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? '신청 중...' : '신청'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
