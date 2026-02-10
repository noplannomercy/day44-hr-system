'use client';

import { useState } from 'react';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { SalaryDialog } from './salary-dialog';
import { Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

type SalaryWithEmployee = {
  id: string;
  employeeId: string;
  yearMonth: string;
  baseSalary: number;
  mealAllowance: number;
  transportAllowance: number;
  tax: number;
  netSalary: number;
  createdAt: Date;
  updatedAt: Date;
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

type Employee = {
  id: string;
  name: string;
  email: string;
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

interface SalaryListProps {
  salaries: SalaryWithEmployee[];
  isAdmin: boolean;
  employees: Employee[];
}

export function SalaryList({ salaries, isAdmin, employees }: SalaryListProps) {
  const router = useRouter();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/salaries/${deleteId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '급여 삭제에 실패했습니다');
      }

      toast.success('급여가 삭제되었습니다');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '급여 삭제에 실패했습니다');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ko-KR', {
      style: 'currency',
      currency: 'KRW',
    }).format(amount);
  };

  const formatYearMonth = (yearMonth: string) => {
    // yearMonth is in format YYYY-MM
    const [year, month] = yearMonth.split('-');
    return `${year}년 ${month}월`;
  };

  if (salaries.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        등록된 급여가 없습니다
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>귀속월</TableHead>
              {isAdmin && <TableHead>직원</TableHead>}
              <TableHead>기본급</TableHead>
              <TableHead>식대</TableHead>
              <TableHead>교통비</TableHead>
              <TableHead>세금</TableHead>
              <TableHead>실수령액</TableHead>
              {isAdmin && <TableHead className="text-right">작업</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {salaries.map((salary) => (
              <TableRow key={salary.id}>
                <TableCell className="font-medium">{formatYearMonth(salary.yearMonth)}</TableCell>
                {isAdmin && (
                  <TableCell>
                    <div>
                      <div className="font-medium">{salary.employee.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {salary.employee.position?.name} · {salary.employee.department?.name}
                      </div>
                    </div>
                  </TableCell>
                )}
                <TableCell>{formatCurrency(salary.baseSalary)}</TableCell>
                <TableCell>{formatCurrency(salary.mealAllowance)}</TableCell>
                <TableCell>{formatCurrency(salary.transportAllowance)}</TableCell>
                <TableCell className="text-red-600">{formatCurrency(salary.tax)}</TableCell>
                <TableCell className="font-semibold">
                  {formatCurrency(salary.netSalary)}
                </TableCell>
                {isAdmin && (
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <SalaryDialog salary={salary} employees={employees}>
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </SalaryDialog>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(salary.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>급여 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 급여를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? '삭제 중...' : '삭제'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
