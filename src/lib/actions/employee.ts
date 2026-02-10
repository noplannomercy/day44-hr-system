'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { employees } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

// Validation schema
const employeeSchema = z.object({
  name: z.string().min(2, '이름은 2자 이상이어야 합니다'),
  email: z.string().email('유효한 이메일 주소를 입력하세요'),
  phone: z.string().optional(),
  departmentId: z.string().min(1, '부서를 선택하세요'),
  positionId: z.string().min(1, '직급을 선택하세요'),
  hireDate: z.string().min(1, '입사일을 선택하세요'),
  salary: z.number().positive('급여는 0보다 커야 합니다').optional(),
  annualLeave: z.number().min(0, '연차는 0 이상이어야 합니다').optional(),
});

export async function createEmployee(formData: FormData) {
  try {
    const data = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string || undefined,
      departmentId: formData.get('departmentId') as string,
      positionId: formData.get('positionId') as string,
      hireDate: formData.get('hireDate') as string,
      salary: formData.get('salary') ? Number(formData.get('salary')) : undefined,
      annualLeave: formData.get('annualLeave') ? Number(formData.get('annualLeave')) : 15,
    };

    // Validate
    const validated = employeeSchema.parse(data);

    // Check email uniqueness
    const existing = await db.query.employees.findFirst({
      where: eq(employees.email, validated.email),
    });

    if (existing) {
      return { success: false, error: '이미 존재하는 이메일입니다' };
    }

    // Generate employee number
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
    const count = await db.select().from(employees);
    const employeeNumber = `EMP-${dateStr}-${String(count.length + 1).padStart(4, '0')}`;

    // Create employee
    const [newEmployee] = await db.insert(employees).values({
      ...validated,
      employeeNumber,
      status: 'ACTIVE',
    }).returning();

    revalidatePath('/employees');

    return { success: true, data: newEmployee };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    console.error('Create employee error:', error);
    return { success: false, error: '직원 생성에 실패했습니다' };
  }
}

export async function updateEmployee(id: string, formData: FormData) {
  try {
    const data = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string || undefined,
      departmentId: formData.get('departmentId') as string,
      positionId: formData.get('positionId') as string,
      hireDate: formData.get('hireDate') as string,
      salary: formData.get('salary') ? Number(formData.get('salary')) : undefined,
      annualLeave: formData.get('annualLeave') ? Number(formData.get('annualLeave')) : undefined,
    };

    // Validate
    const validated = employeeSchema.parse(data);

    // Check email uniqueness (excluding current employee)
    const existing = await db.query.employees.findFirst({
      where: eq(employees.email, validated.email),
    });

    if (existing && existing.id !== id) {
      return { success: false, error: '이미 존재하는 이메일입니다' };
    }

    // Update employee
    const [updated] = await db.update(employees)
      .set({
        ...validated,
        updatedAt: new Date(),
      })
      .where(eq(employees.id, id))
      .returning();

    if (!updated) {
      return { success: false, error: '직원을 찾을 수 없습니다' };
    }

    revalidatePath('/employees');
    revalidatePath(`/employees/${id}`);

    return { success: true, data: updated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    console.error('Update employee error:', error);
    return { success: false, error: '직원 수정에 실패했습니다' };
  }
}

export async function deleteEmployee(id: string) {
  try {
    // Soft delete
    const [deleted] = await db.update(employees)
      .set({
        status: 'RESIGNED',
        resignationDate: new Date().toISOString().split('T')[0],
        updatedAt: new Date(),
      })
      .where(eq(employees.id, id))
      .returning();

    if (!deleted) {
      return { success: false, error: '직원을 찾을 수 없습니다' };
    }

    revalidatePath('/employees');

    return { success: true, message: '직원이 퇴사 처리되었습니다' };
  } catch (error) {
    console.error('Delete employee error:', error);
    return { success: false, error: '직원 삭제에 실패했습니다' };
  }
}
