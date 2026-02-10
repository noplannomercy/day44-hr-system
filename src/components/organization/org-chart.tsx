'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, Users, User } from 'lucide-react';

type Department = {
  id: string;
  departmentCode: string;
  name: string;
  parentDepartmentId: string | null;
  managerId: string | null;
  manager?: {
    id: string;
    name: string;
  } | null;
  employeeCount: number;
};

type OrgChartProps = {
  departments: Department[];
};

type DepartmentNode = Department & {
  children: DepartmentNode[];
};

export function OrgChart({ departments }: OrgChartProps) {
  // Build tree structure
  const tree = useMemo(() => {
    const buildTree = (parentId: string | null = null): DepartmentNode[] => {
      return departments
        .filter((dept) => dept.parentDepartmentId === parentId)
        .map((dept) => ({
          ...dept,
          children: buildTree(dept.id),
        }));
    };

    return buildTree(null);
  }, [departments]);

  if (tree.length === 0) {
    return (
      <div className="rounded-md border p-8 text-center">
        <p className="text-muted-foreground">등록된 부서가 없습니다</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {tree.map((dept) => (
        <DepartmentNode key={dept.id} department={dept} level={0} />
      ))}
    </div>
  );
}

function DepartmentNode({
  department,
  level,
}: {
  department: DepartmentNode;
  level: number;
}) {
  const hasChildren = department.children.length > 0;

  return (
    <div className="space-y-4">
      <div
        className="flex items-start gap-4"
        style={{ marginLeft: `${level * 32}px` }}
      >
        {/* Connector line for child departments */}
        {level > 0 && (
          <div className="relative">
            <div className="absolute -left-4 top-0 h-6 w-4 border-b border-l border-border" />
          </div>
        )}

        {/* Department Card */}
        <Card className="flex-1">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">{department.name}</CardTitle>
              </div>
              <Badge variant="outline">{department.departmentCode}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="h-4 w-4" />
              <span>
                부서장:{' '}
                {department.manager ? (
                  <span className="font-medium text-foreground">
                    {department.manager.name}
                  </span>
                ) : (
                  <span>미지정</span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>
                인원:{' '}
                <span className="font-medium text-foreground">
                  {department.employeeCount}명
                </span>
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Render children */}
      {hasChildren && (
        <div className="space-y-4">
          {department.children.map((child) => (
            <DepartmentNode key={child.id} department={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
