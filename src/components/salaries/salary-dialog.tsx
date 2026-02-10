'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const salarySchema = z.object({
  employeeId: z.string().min(1, '직원을 선택해주세요'),
  yearMonth: z.string().min(1, '귀속월을 입력해주세요 (예: 2025-01)'),
  baseSalary: z.string().min(1, '기본급을 입력해주세요'),
  mealAllowance: z.string().min(1, '식대를 입력해주세요'),
  transportAllowance: z.string().min(1, '교통비를 입력해주세요'),
  tax: z.string().min(1, '세금을 입력해주세요'),
});

type SalaryFormData = z.infer<typeof salarySchema>;

type Salary = {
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

interface SalaryDialogProps {
  salary?: Salary;
  employees: Employee[];
  children: React.ReactNode;
}

export function SalaryDialog({ salary, employees, children }: SalaryDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<SalaryFormData>({
    resolver: zodResolver(salarySchema),
    defaultValues: {
      employeeId: '',
      yearMonth: '',
      baseSalary: '0',
      mealAllowance: '0',
      transportAllowance: '0',
      tax: '0',
    },
  });

  useEffect(() => {
    if (open && salary) {
      form.reset({
        employeeId: salary.employeeId,
        yearMonth: salary.yearMonth,
        baseSalary: salary.baseSalary.toString(),
        mealAllowance: salary.mealAllowance.toString(),
        transportAllowance: salary.transportAllowance.toString(),
        tax: salary.tax.toString(),
      });
    } else if (open) {
      form.reset({
        employeeId: '',
        yearMonth: new Date().toISOString().slice(0, 7), // YYYY-MM format
        baseSalary: '0',
        mealAllowance: '0',
        transportAllowance: '0',
        tax: '0',
      });
    }
  }, [open, salary, form]);

  const onSubmit = async (data: SalaryFormData) => {
    setIsSubmitting(true);

    try {
      const baseSalary = parseFloat(data.baseSalary);
      const mealAllowance = parseFloat(data.mealAllowance);
      const transportAllowance = parseFloat(data.transportAllowance);
      const tax = parseFloat(data.tax);
      const netSalary = baseSalary + mealAllowance + transportAllowance - tax;

      const payload = {
        employeeId: data.employeeId,
        yearMonth: data.yearMonth,
        baseSalary,
        mealAllowance,
        transportAllowance,
        tax,
        netSalary,
      };

      const url = salary ? `/api/salaries/${salary.id}` : '/api/salaries';
      const method = salary ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '급여 저장에 실패했습니다');
      }

      toast.success(salary ? '급여가 수정되었습니다' : '급여가 등록되었습니다');
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '급여 저장에 실패했습니다');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculate net salary in real-time
  const baseSalary = parseFloat(form.watch('baseSalary') || '0');
  const mealAllowance = parseFloat(form.watch('mealAllowance') || '0');
  const transportAllowance = parseFloat(form.watch('transportAllowance') || '0');
  const tax = parseFloat(form.watch('tax') || '0');
  const netSalary = baseSalary + mealAllowance + transportAllowance - tax;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{salary ? '급여 수정' : '급여 등록'}</DialogTitle>
          <DialogDescription>
            {salary ? '급여 정보를 수정합니다' : '새로운 급여를 등록합니다'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="employeeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>직원 *</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={!!salary}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="직원을 선택하세요" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {employees.map((emp) => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.name} ({emp.position?.name} · {emp.department?.name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="yearMonth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>귀속 연월 *</FormLabel>
                  <FormControl>
                    <Input type="month" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="baseSalary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>기본급 *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="mealAllowance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>식대 *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="transportAllowance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>교통비 *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tax"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>공제 *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="p-4 bg-muted rounded-md">
              <div className="flex justify-between items-center">
                <span className="font-semibold">실수령액</span>
                <span className="text-2xl font-bold">
                  {new Intl.NumberFormat('ko-KR', {
                    style: 'currency',
                    currency: 'KRW',
                  }).format(netSalary)}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isSubmitting}
              >
                취소
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? '저장 중...' : salary ? '수정' : '등록'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
