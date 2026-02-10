import { db } from '@/db';
import { Button } from '@/components/ui/button';
import { PositionList } from '@/components/positions/position-list';
import { PositionDialog } from '@/components/positions/position-dialog';
import { Plus } from 'lucide-react';

export default async function PositionsPage() {
  const positions = await db.query.positions.findMany({
    orderBy: (positions, { asc }) => [asc(positions.level)],
  });

  // Count employees in each position
  const positionsWithCount = await Promise.all(
    positions.map(async (pos) => {
      const employees = await db.query.employees.findMany({
        where: (employees, { eq }) => eq(employees.positionId, pos.id),
      });
      return {
        ...pos,
        employeeCount: employees.length,
      };
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">직급 관리</h1>
          <p className="text-muted-foreground">직급 정보를 조회하고 관리합니다</p>
        </div>
        <PositionDialog>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            직급 추가
          </Button>
        </PositionDialog>
      </div>

      <PositionList positions={positionsWithCount} />
    </div>
  );
}
