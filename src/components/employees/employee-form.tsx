'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createEmployee, updateEmployee } from '@/lib/actions/employee';
import { toast } from 'sonner';
import type { Employee, Department, Position } from '@/db/schema';

interface EmployeeFormProps {
  employee?: Partial<Employee>;
  departments: Department[];
  positions: Position[];
}

export function EmployeeForm({ employee, departments, positions }: EmployeeFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [formData, setFormData] = useState({
    name: employee?.name || '',
    email: employee?.email || '',
    phone: employee?.phone || '',
    departmentId: employee?.departmentId || '',
    positionId: employee?.positionId || '',
    hireDate: employee?.hireDate || '',
    salary: employee?.salary?.toString() || '',
    annualLeave: employee?.annualLeave?.toString() || '15',
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = employee?.id
        ? await updateEmployee(employee.id, form)
        : await createEmployee(form);

      if (result.success) {
        toast.success(employee?.id ? '직원 정보가 수정되었습니다' : '직원이 등록되었습니다');
        router.push('/employees');
        router.refresh();
      } else {
        toast.error(result.error || '오류가 발생했습니다');
      }
    });
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>기본 정보</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">
                이름 <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                required
                placeholder="홍길동"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">
                이메일 <span className="text-red-500">*</span>
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                required
                placeholder="hong@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">연락처</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder="010-1234-5678"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hireDate">
                입사일 <span className="text-red-500">*</span>
              </Label>
              <Input
                id="hireDate"
                name="hireDate"
                type="date"
                value={formData.hireDate}
                onChange={(e) => handleChange('hireDate', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="departmentId">
                부서 <span className="text-red-500">*</span>
              </Label>
              <Select
                name="departmentId"
                value={formData.departmentId}
                onValueChange={(value) => handleChange('departmentId', value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="부서 선택" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="positionId">
                직급 <span className="text-red-500">*</span>
              </Label>
              <Select
                name="positionId"
                value={formData.positionId}
                onValueChange={(value) => handleChange('positionId', value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="직급 선택" />
                </SelectTrigger>
                <SelectContent>
                  {positions.map((pos) => (
                    <SelectItem key={pos.id} value={pos.id}>
                      {pos.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="salary">급여 (원)</Label>
              <Input
                id="salary"
                name="salary"
                type="number"
                value={formData.salary}
                onChange={(e) => handleChange('salary', e.target.value)}
                placeholder="5000000"
                min="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="annualLeave">연차 (일)</Label>
              <Input
                id="annualLeave"
                name="annualLeave"
                type="number"
                value={formData.annualLeave}
                onChange={(e) => handleChange('annualLeave', e.target.value)}
                placeholder="15"
                min="0"
              />
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <Button type="submit" disabled={isPending}>
              {isPending ? '처리 중...' : employee?.id ? '수정' : '등록'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isPending}
            >
              취소
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
