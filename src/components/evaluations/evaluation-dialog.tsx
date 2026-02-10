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
  FormDescription,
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

const evaluationSchema = z.object({
  employeeId: z.string().min(1, '직원을 선택해주세요'),
  period: z.string().regex(/^\d{4}-H[12]$/, '평가 기간 형식이 올바르지 않습니다 (예: 2024-H1 또는 2024-H2)'),
  performanceScore: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num >= 1 && num <= 5;
  }, '1-5 사이의 값을 입력해주세요'),
  attitudeScore: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num >= 1 && num <= 5;
  }, '1-5 사이의 값을 입력해주세요'),
  collaborationScore: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num >= 1 && num <= 5;
  }, '1-5 사이의 값을 입력해주세요'),
  developmentScore: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num >= 1 && num <= 5;
  }, '1-5 사이의 값을 입력해주세요'),
  comments: z.string().optional(),
});

type EvaluationFormData = z.infer<typeof evaluationSchema>;

type Evaluation = {
  id: string;
  employeeId: string;
  evaluatorId: string;
  period: string;
  performanceScore: number;
  attitudeScore: number;
  collaborationScore: number;
  developmentScore: number;
  totalScore: number;
  comments: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type Employee = {
  id: string;
  name: string;
  email: string;
  department: {
    id: string;
    name: string;
  } | null;
  position: {
    id: string;
    name: string;
  } | null;
};

interface EvaluationDialogProps {
  evaluation?: Evaluation;
  employees: Employee[];
  evaluatorId: string;
  children: React.ReactNode;
}

export function EvaluationDialog({
  evaluation,
  employees,
  evaluatorId,
  children,
}: EvaluationDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<EvaluationFormData>({
    resolver: zodResolver(evaluationSchema),
    defaultValues: {
      employeeId: '',
      period: '',
      performanceScore: '3',
      attitudeScore: '3',
      collaborationScore: '3',
      developmentScore: '3',
      comments: '',
    },
  });

  useEffect(() => {
    if (open && evaluation) {
      form.reset({
        employeeId: evaluation.employeeId,
        period: evaluation.period,
        performanceScore: evaluation.performanceScore.toString(),
        attitudeScore: evaluation.attitudeScore.toString(),
        collaborationScore: evaluation.collaborationScore.toString(),
        developmentScore: evaluation.developmentScore.toString(),
        comments: evaluation.comments || '',
      });
    } else if (open) {
      const currentYear = new Date().getFullYear();
      const currentMonth = new Date().getMonth() + 1;
      const currentPeriod = `${currentYear}-${currentMonth <= 6 ? 'H1' : 'H2'}`;
      form.reset({
        employeeId: '',
        period: currentPeriod,
        performanceScore: '3',
        attitudeScore: '3',
        collaborationScore: '3',
        developmentScore: '3',
        comments: '',
      });
    }
  }, [open, evaluation, form]);

  const onSubmit = async (data: EvaluationFormData) => {
    setIsSubmitting(true);

    try {
      const performanceScore = parseFloat(data.performanceScore);
      const attitudeScore = parseFloat(data.attitudeScore);
      const collaborationScore = parseFloat(data.collaborationScore);
      const developmentScore = parseFloat(data.developmentScore);

      // totalScore는 4개 점수의 평균
      const totalScore = (performanceScore + attitudeScore + collaborationScore + developmentScore) / 4;

      const payload = {
        employeeId: data.employeeId,
        evaluatorId,
        period: data.period,
        performanceScore,
        attitudeScore,
        collaborationScore,
        developmentScore,
        totalScore: Math.round(totalScore * 10) / 10, // 소수점 1자리
        comments: data.comments || null,
      };

      const url = evaluation ? `/api/evaluations/${evaluation.id}` : '/api/evaluations';
      const method = evaluation ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '평가 저장에 실패했습니다');
      }

      toast.success(evaluation ? '평가가 수정되었습니다' : '평가가 등록되었습니다');
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '평가 저장에 실패했습니다');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{evaluation ? '평가 수정' : '평가 등록'}</DialogTitle>
          <DialogDescription>
            {evaluation ? '평가 정보를 수정합니다' : '새로운 평가를 등록합니다'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="employeeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>평가 대상 *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={!!evaluation}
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
                name="period"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>평가 기간 *</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="2024-H1 또는 2024-H2"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>상반기: YYYY-H1, 하반기: YYYY-H2</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">평가 점수 (1-5)</h3>
              <div className="grid grid-cols-4 gap-4">
                <FormField
                  control={form.control}
                  name="performanceScore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>성과</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="1"
                          max="5"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="attitudeScore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>태도</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="1"
                          max="5"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="collaborationScore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>협업</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="1"
                          max="5"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="developmentScore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>발전</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          min="1"
                          max="5"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <FormField
              control={form.control}
              name="comments"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>추가 코멘트</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="추가로 전달하고 싶은 내용이 있다면 작성해주세요"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                {isSubmitting ? '저장 중...' : evaluation ? '수정' : '등록'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
