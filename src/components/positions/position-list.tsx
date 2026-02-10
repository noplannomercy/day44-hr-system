'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deletePosition } from '@/lib/actions/position';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { PositionDialog } from './position-dialog';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

type Position = {
  id: string;
  positionCode: string;
  name: string;
  level: number;
  defaultAnnualLeave: number;
  createdAt: Date;
  updatedAt: Date | null;
  employeeCount: number;
};

type PositionListProps = {
  positions: Position[];
};

export function PositionList({ positions }: PositionListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    setDeletingId(id);
    startTransition(async () => {
      const result = await deletePosition(id);
      if (result.success) {
        toast.success(`${name} 직급이 삭제되었습니다`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
      setDeletingId(null);
    });
  };

  if (positions.length === 0) {
    return (
      <div className="rounded-md border p-8 text-center">
        <p className="text-muted-foreground">등록된 직급이 없습니다</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>직급 코드</TableHead>
            <TableHead>직급명</TableHead>
            <TableHead>레벨</TableHead>
            <TableHead>기본 연차</TableHead>
            <TableHead>인원</TableHead>
            <TableHead>등록일</TableHead>
            <TableHead className="text-right">작업</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {positions.map((pos) => (
            <TableRow key={pos.id}>
              <TableCell className="font-medium">{pos.positionCode}</TableCell>
              <TableCell>{pos.name}</TableCell>
              <TableCell>
                <Badge variant="outline">Level {pos.level}</Badge>
              </TableCell>
              <TableCell>
                <span className="text-sm">{pos.defaultAnnualLeave}일</span>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{pos.employeeCount}명</Badge>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {new Date(pos.createdAt).toLocaleDateString('ko-KR')}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <PositionDialog position={pos}>
                    <Button variant="ghost" size="sm">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </PositionDialog>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isPending && deletingId === pos.id}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>직급 삭제</AlertDialogTitle>
                        <AlertDialogDescription>
                          {pos.name} 직급을 삭제하시겠습니까?
                          <br />이 작업은 되돌릴 수 없습니다.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>취소</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(pos.id, pos.name)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          삭제
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
