'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteDepartment } from '@/lib/actions/department';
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
import { DepartmentDialog } from './department-dialog';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

type Department = {
  id: string;
  departmentCode: string;
  name: string;
  parentDepartmentId: string | null;
  managerId: string | null;
  createdAt: Date;
  updatedAt: Date | null;
  parentDepartment?: {
    id: string;
    name: string;
  } | null;
  manager?: {
    id: string;
    name: string;
  } | null;
  employeeCount: number;
};

type DepartmentListProps = {
  departments: Department[];
};

export function DepartmentList({ departments }: DepartmentListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteDepartment(id);
      if (result.success) {
        toast.success(`${name} 부서가 삭제되었습니다`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
      setDeletingId(null);
    });
  };

  if (departments.length === 0) {
    return (
      <div className="rounded-md border p-8 text-center">
        <p className="text-muted-foreground">등록된 부서가 없습니다</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>부서 코드</TableHead>
            <TableHead>부서명</TableHead>
            <TableHead>상위 부서</TableHead>
            <TableHead>부서장</TableHead>
            <TableHead>인원</TableHead>
            <TableHead>등록일</TableHead>
            <TableHead className="text-right">작업</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {departments.map((dept) => (
            <TableRow key={dept.id}>
              <TableCell className="font-medium">{dept.departmentCode}</TableCell>
              <TableCell>{dept.name}</TableCell>
              <TableCell>
                {dept.parentDepartment ? (
                  <span className="text-sm">{dept.parentDepartment.name}</span>
                ) : (
                  <span className="text-sm text-muted-foreground">최상위 부서</span>
                )}
              </TableCell>
              <TableCell>
                {dept.manager ? (
                  <span className="text-sm">{dept.manager.name}</span>
                ) : (
                  <span className="text-sm text-muted-foreground">미지정</span>
                )}
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{dept.employeeCount}명</Badge>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {new Date(dept.createdAt).toLocaleDateString('ko-KR')}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <DepartmentDialog department={dept}>
                    <Button variant="ghost" size="sm">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </DepartmentDialog>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isPending && deletingId === dept.id}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>부서 삭제</AlertDialogTitle>
                        <AlertDialogDescription>
                          {dept.name} 부서를 삭제하시겠습니까?
                          <br />이 작업은 되돌릴 수 없습니다.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>취소</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(dept.id, dept.name)}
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
