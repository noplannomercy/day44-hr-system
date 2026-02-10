'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { departments } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

// Validation schema
const departmentSchema = z.object({
  departmentCode: z.string().min(2, '부서 코드는 2자 이상이어야 합니다'),
  name: z.string().min(2, '부서명은 2자 이상이어야 합니다'),
  parentDepartmentId: z.string().optional(),
  managerId: z.string().optional(),
});

export async function createDepartment(formData: FormData) {
  try {
    const data = {
      departmentCode: formData.get('departmentCode') as string,
      name: formData.get('name') as string,
      parentDepartmentId: (formData.get('parentDepartmentId') as string) || undefined,
      managerId: (formData.get('managerId') as string) || undefined,
    };

    // Validate
    const validated = departmentSchema.parse(data);

    // Check code uniqueness
    const existing = await db.query.departments.findFirst({
      where: eq(departments.departmentCode, validated.departmentCode),
    });

    if (existing) {
      return { success: false, error: '이미 존재하는 부서 코드입니다' };
    }

    // Create department
    const [newDept] = await db.insert(departments).values(validated).returning();

    revalidatePath('/departments');
    revalidatePath('/organization');

    return { success: true, data: newDept };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    console.error('Create department error:', error);
    return { success: false, error: '부서 생성에 실패했습니다' };
  }
}

export async function updateDepartment(id: string, formData: FormData) {
  try {
    const data = {
      departmentCode: formData.get('departmentCode') as string,
      name: formData.get('name') as string,
      parentDepartmentId: (formData.get('parentDepartmentId') as string) || undefined,
      managerId: (formData.get('managerId') as string) || undefined,
    };

    // Validate
    const validated = departmentSchema.parse(data);

    // Check code uniqueness (excluding current department)
    const existing = await db.query.departments.findFirst({
      where: eq(departments.departmentCode, validated.departmentCode),
    });

    if (existing && existing.id !== id) {
      return { success: false, error: '이미 존재하는 부서 코드입니다' };
    }

    // Check circular reference
    if (validated.parentDepartmentId === id) {
      return { success: false, error: '자기 자신을 상위 부서로 설정할 수 없습니다' };
    }

    // Update department
    const [updated] = await db.update(departments)
      .set({
        ...validated,
        updatedAt: new Date(),
      })
      .where(eq(departments.id, id))
      .returning();

    if (!updated) {
      return { success: false, error: '부서를 찾을 수 없습니다' };
    }

    revalidatePath('/departments');
    revalidatePath('/organization');

    return { success: true, data: updated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    console.error('Update department error:', error);
    return { success: false, error: '부서 수정에 실패했습니다' };
  }
}

export async function deleteDepartment(id: string) {
  try {
    // Check for employees in this department
    const employeesInDept = await db.query.employees.findMany({
      where: (employees, { eq }) => eq(employees.departmentId, id),
    });

    if (employeesInDept.length > 0) {
      return {
        success: false,
        error: `소속 직원이 ${employeesInDept.length}명 있어 삭제할 수 없습니다`,
      };
    }

    // Check for sub-departments
    const subDepts = await db.query.departments.findMany({
      where: eq(departments.parentDepartmentId, id),
    });

    if (subDepts.length > 0) {
      return {
        success: false,
        error: `하위 부서가 ${subDepts.length}개 있어 삭제할 수 없습니다`,
      };
    }

    // Delete department
    await db.delete(departments).where(eq(departments.id, id));

    revalidatePath('/departments');
    revalidatePath('/organization');

    return { success: true, message: '부서가 삭제되었습니다' };
  } catch (error) {
    console.error('Delete department error:', error);
    return { success: false, error: '부서 삭제에 실패했습니다' };
  }
}
