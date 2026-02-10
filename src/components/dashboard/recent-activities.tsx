import { db } from '@/db';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity } from 'lucide-react';

export async function RecentActivities() {
  // Get recent leave requests (last 10)
  const recentLeaves = await db.query.leaves.findMany({
    with: {
      employee: true,
    },
    orderBy: (leaves, { desc }) => [desc(leaves.createdAt)],
    limit: 10,
  });

  // Get recent hires (last 10)
  const recentHires = await db.query.employees.findMany({
    orderBy: (employees, { desc }) => [desc(employees.createdAt)],
    limit: 5,
  });

  const leaveTypeMap = {
    ANNUAL: '연차',
    HALF_MORNING: '오전반차',
    HALF_AFTERNOON: '오후반차',
    SICK: '병가',
    FAMILY: '경조사',
  } as const;

  const statusBadgeMap = {
    PENDING: { label: '대기중', variant: 'secondary' as const },
    APPROVED: { label: '승인', variant: 'default' as const },
    REJECTED: { label: '반려', variant: 'destructive' as const },
  };

  // Combine activities
  const activities = [
    ...recentLeaves.map(leave => ({
      type: 'leave' as const,
      date: leave.createdAt,
      description: `${(leave.employee as any).name}님이 ${leaveTypeMap[leave.leaveType as keyof typeof leaveTypeMap]} 신청`,
      status: leave.status,
    })),
    ...recentHires.map(emp => ({
      type: 'hire' as const,
      date: emp.createdAt,
      description: `${emp.name}님 입사`,
      status: null,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          최근 활동
        </CardTitle>
        <CardDescription>최근 10개의 활동 내역</CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            최근 활동이 없습니다
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map((activity, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{activity.description}</span>
                    {activity.status && (
                      <Badge variant={statusBadgeMap[activity.status].variant}>
                        {statusBadgeMap[activity.status].label}
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {new Date(activity.date).toLocaleString('ko-KR')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
