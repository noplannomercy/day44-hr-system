'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { positions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

// Validation schema
const positionSchema = z.object({
  positionCode: z.string().min(2, '직급 코드는 2자 이상이어야 합니다'),
  name: z.string().min(2, '직급명은 2자 이상이어야 합니다'),
  level: z.number().min(1, '레벨은 1 이상이어야 합니다').max(10, '레벨은 10 이하여야 합니다'),
  defaultAnnualLeave: z.number().min(0, '연차는 0 이상이어야 합니다'),
});

export async function createPosition(formData: FormData) {
  try {
    const data = {
      positionCode: formData.get('positionCode') as string,
      name: formData.get('name') as string,
      level: Number(formData.get('level')),
      defaultAnnualLeave: Number(formData.get('defaultAnnualLeave') || 15),
    };

    // Validate
    const validated = positionSchema.parse(data);

    // Check code uniqueness
    const existing = await db.query.positions.findFirst({
      where: eq(positions.positionCode, validated.positionCode),
    });

    if (existing) {
      return { success: false, error: '이미 존재하는 직급 코드입니다' };
    }

    // Create position
    const [newPos] = await db.insert(positions).values(validated).returning();

    revalidatePath('/positions');

    return { success: true, data: newPos };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    console.error('Create position error:', error);
    return { success: false, error: '직급 생성에 실패했습니다' };
  }
}

export async function updatePosition(id: string, formData: FormData) {
  try {
    const data = {
      positionCode: formData.get('positionCode') as string,
      name: formData.get('name') as string,
      level: Number(formData.get('level')),
      defaultAnnualLeave: Number(formData.get('defaultAnnualLeave') || 15),
    };

    // Validate
    const validated = positionSchema.parse(data);

    // Check code uniqueness (excluding current position)
    const existing = await db.query.positions.findFirst({
      where: eq(positions.positionCode, validated.positionCode),
    });

    if (existing && existing.id !== id) {
      return { success: false, error: '이미 존재하는 직급 코드입니다' };
    }

    // Update position
    const [updated] = await db.update(positions)
      .set({
        ...validated,
        updatedAt: new Date(),
      })
      .where(eq(positions.id, id))
      .returning();

    if (!updated) {
      return { success: false, error: '직급을 찾을 수 없습니다' };
    }

    revalidatePath('/positions');

    return { success: true, data: updated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    console.error('Update position error:', error);
    return { success: false, error: '직급 수정에 실패했습니다' };
  }
}

export async function deletePosition(id: string) {
  try {
    // Check for employees with this position
    const employeesWithPos = await db.query.employees.findMany({
      where: (employees, { eq }) => eq(employees.positionId, id),
    });

    if (employeesWithPos.length > 0) {
      return {
        success: false,
        error: `해당 직급의 직원이 ${employeesWithPos.length}명 있어 삭제할 수 없습니다`,
      };
    }

    // Delete position
    await db.delete(positions).where(eq(positions.id, id));

    revalidatePath('/positions');

    return { success: true, message: '직급이 삭제되었습니다' };
  } catch (error) {
    console.error('Delete position error:', error);
    return { success: false, error: '직급 삭제에 실패했습니다' };
  }
}
