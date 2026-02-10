'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPosition, updatePosition } from '@/lib/actions/position';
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
import { toast } from 'sonner';

type Position = {
  id: string;
  positionCode: string;
  name: string;
  level: number;
  defaultAnnualLeave: number;
};

type PositionDialogProps = {
  children: React.ReactNode;
  position?: Position;
};

export function PositionDialog({ children, position }: PositionDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = position?.id
        ? await updatePosition(position.id, formData)
        : await createPosition(formData);

      if (result.success) {
        toast.success(
          position?.id ? '직급 정보가 수정되었습니다' : '직급이 등록되었습니다'
        );
        setOpen(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  const isEdit = !!position?.id;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? '직급 수정' : '직급 추가'}</DialogTitle>
          <DialogDescription>
            {isEdit ? '직급 정보를 수정합니다' : '새로운 직급을 등록합니다'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="positionCode">
              직급 코드 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="positionCode"
              name="positionCode"
              placeholder="예: MGR"
              defaultValue={position?.positionCode}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">
              직급명 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              name="name"
              placeholder="예: 매니저"
              defaultValue={position?.name}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="level">
              레벨 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="level"
              name="level"
              type="number"
              min="1"
              max="10"
              placeholder="1-10"
              defaultValue={position?.level}
              required
            />
            <p className="text-xs text-muted-foreground">
              숫자가 높을수록 높은 직급입니다 (1-10)
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="defaultAnnualLeave">
              기본 연차 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="defaultAnnualLeave"
              name="defaultAnnualLeave"
              type="number"
              min="0"
              placeholder="15"
              defaultValue={position?.defaultAnnualLeave || 15}
              required
            />
            <p className="text-xs text-muted-foreground">
              신규 직원 등록 시 기본으로 부여되는 연차 일수
            </p>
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
              {isPending ? '처리 중...' : isEdit ? '수정' : '등록'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
