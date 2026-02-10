'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createDepartment, updateDepartment } from '@/lib/actions/department';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { db } from '@/db';

type Department = {
  id: string;
  departmentCode: string;
  name: string;
  parentDepartmentId: string | null;
  managerId: string | null;
  parentDepartment?: {
    id: string;
    name: string;
  } | null;
  manager?: {
    id: string;
    name: string;
  } | null;
};

type DepartmentDialogProps = {
  children: React.ReactNode;
  department?: Department;
};

export function DepartmentDialog({ children, department }: DepartmentDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  // For parent department and manager selects
  const [parentDepartmentId, setParentDepartmentId] = useState(
    department?.parentDepartmentId || 'NONE'
  );
  const [managerId, setManagerId] = useState(department?.managerId || 'NONE');

  // Reset form when dialog closes
  useEffect(() => {
    if (!open) {
      setParentDepartmentId(department?.parentDepartmentId || 'NONE');
      setManagerId(department?.managerId || 'NONE');
    }
  }, [open, department]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    // Add select values to formData (convert "NONE" to null)
    if (parentDepartmentId && parentDepartmentId !== 'NONE') {
      formData.set('parentDepartmentId', parentDepartmentId);
    }
    if (managerId && managerId !== 'NONE') {
      formData.set('managerId', managerId);
    }

    startTransition(async () => {
      const result = department?.id
        ? await updateDepartment(department.id, formData)
        : await createDepartment(formData);

      if (result.success) {
        toast.success(
          department?.id ? '부서 정보가 수정되었습니다' : '부서가 등록되었습니다'
        );
        setOpen(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  const isEdit = !!department?.id;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? '부서 수정' : '부서 추가'}</DialogTitle>
          <DialogDescription>
            {isEdit ? '부서 정보를 수정합니다' : '새로운 부서를 등록합니다'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="departmentCode">
              부서 코드 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="departmentCode"
              name="departmentCode"
              placeholder="예: DEV"
              defaultValue={department?.departmentCode}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">
              부서명 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              name="name"
              placeholder="예: 개발팀"
              defaultValue={department?.name}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="parentDepartmentId">상위 부서</Label>
            <DepartmentSelect
              value={parentDepartmentId}
              onValueChange={setParentDepartmentId}
              excludeId={department?.id}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="managerId">부서장</Label>
            <ManagerSelect value={managerId} onValueChange={setManagerId} />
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

// Department Select Component (fetches on client)
function DepartmentSelect({
  value,
  onValueChange,
  excludeId,
}: {
  value: string;
  onValueChange: (value: string) => void;
  excludeId?: string;
}) {
  const [departments, setDepartments] = useState<
    Array<{ id: string; name: string; departmentCode: string }>
  >([]);

  useEffect(() => {
    // Fetch departments
    fetch('/api/departments')
      .then((res) => res.json())
      .then((data) => {
        if (data.flat) {
          // Use flat list and filter out the current department (prevent circular reference)
          const filtered = excludeId
            ? data.flat.filter((d: any) => d.id !== excludeId)
            : data.flat;
          setDepartments(filtered);
        }
      })
      .catch((err) => console.error('Failed to fetch departments:', err));
  }, [excludeId]);

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger>
        <SelectValue placeholder="상위 부서 선택 (선택사항)" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="NONE">상위 부서 없음 (최상위)</SelectItem>
        {departments.map((dept) => (
          <SelectItem key={dept.id} value={dept.id}>
            {dept.departmentCode} - {dept.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// Manager Select Component (fetches on client)
function ManagerSelect({
  value,
  onValueChange,
}: {
  value: string;
  onValueChange: (value: string) => void;
}) {
  const [employees, setEmployees] = useState<
    Array<{ id: string; name: string; employeeNumber: string }>
  >([]);

  useEffect(() => {
    // Fetch active employees only
    fetch('/api/employees?status=ACTIVE')
      .then((res) => res.json())
      .then((data) => {
        if (data.data) {
          setEmployees(data.data);
        }
      })
      .catch((err) => console.error('Failed to fetch employees:', err));
  }, []);

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger>
        <SelectValue placeholder="부서장 선택 (선택사항)" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="NONE">부서장 미지정</SelectItem>
        {employees.map((emp) => (
          <SelectItem key={emp.id} value={emp.id}>
            {emp.employeeNumber} - {emp.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
