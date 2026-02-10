'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EvaluationDialog } from './evaluation-dialog';
import { Edit, Trash2, Eye } from 'lucide-react';
import { toast } from 'sonner';

type EvaluationWithRelations = {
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
  employee: {
    id: string;
    name: string;
    department: {
      id: string;
      name: string;
    } | null;
    position: {
      id: string;
      name: string;
    } | null;
  };
  evaluator: {
    id: string;
    name: string;
    department: {
      id: string;
      name: string;
    } | null;
    position: {
      id: string;
      name: string;
    } | null;
  };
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

interface EvaluationListProps {
  evaluations: EvaluationWithRelations[];
  isAdmin: boolean;
  isManager: boolean;
  employees: Employee[];
  evaluatorId: string;
}

export function EvaluationList({
  evaluations,
  isAdmin,
  isManager,
  employees,
  evaluatorId,
}: EvaluationListProps) {
  const router = useRouter();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewEvaluation, setViewEvaluation] = useState<EvaluationWithRelations | null>(null);

  const handleDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/evaluations/${deleteId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '평가 삭제에 실패했습니다');
      }

      toast.success('평가가 삭제되었습니다');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '평가 삭제에 실패했습니다');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const getRatingBadge = (rating: number) => {
    if (rating >= 4.5) return <Badge className="bg-green-500">우수</Badge>;
    if (rating >= 3.5) return <Badge className="bg-blue-500">양호</Badge>;
    if (rating >= 2.5) return <Badge className="bg-yellow-500">보통</Badge>;
    return <Badge variant="destructive">개선필요</Badge>;
  };

  const canEdit = (evaluation: EvaluationWithRelations) => {
    return isAdmin || (isManager && evaluation.evaluatorId === evaluatorId);
  };

  if (evaluations.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        등록된 평가가 없습니다
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>평가기간</TableHead>
              <TableHead>직원</TableHead>
              {(isAdmin || isManager) && <TableHead>평가자</TableHead>}
              <TableHead>종합평가</TableHead>
              <TableHead>기술역량</TableHead>
              <TableHead>의사소통</TableHead>
              <TableHead>팀워크</TableHead>
              <TableHead>리더십</TableHead>
              <TableHead className="text-right">작업</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {evaluations.map((evaluation) => (
              <TableRow key={evaluation.id}>
                <TableCell className="font-medium">
                  {evaluation.period}
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{evaluation.employee.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {evaluation.employee.position?.name} ·{' '}
                      {evaluation.employee.department?.name}
                    </div>
                  </div>
                </TableCell>
                {(isAdmin || isManager) && (
                  <TableCell>
                    <div className="text-sm">{evaluation.evaluator.name}</div>
                  </TableCell>
                )}
                <TableCell>{getRatingBadge(evaluation.totalScore)}</TableCell>
                <TableCell>{evaluation.performanceScore.toFixed(1)}</TableCell>
                <TableCell>{evaluation.attitudeScore.toFixed(1)}</TableCell>
                <TableCell>{evaluation.collaborationScore.toFixed(1)}</TableCell>
                <TableCell>{evaluation.developmentScore.toFixed(1)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setViewEvaluation(evaluation)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {canEdit(evaluation) && (
                      <>
                        <EvaluationDialog
                          evaluation={evaluation}
                          employees={employees}
                          evaluatorId={evaluatorId}
                        >
                          <Button variant="ghost" size="icon">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </EvaluationDialog>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteId(evaluation.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* View Evaluation Dialog */}
      <Dialog open={!!viewEvaluation} onOpenChange={() => setViewEvaluation(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>평가 상세</DialogTitle>
          </DialogHeader>
          {viewEvaluation && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold mb-2">평가 대상</h3>
                  <p className="text-lg">{viewEvaluation.employee.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {viewEvaluation.employee.position?.name} ·{' '}
                    {viewEvaluation.employee.department?.name}
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">평가자</h3>
                  <p className="text-lg">{viewEvaluation.evaluator.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {viewEvaluation.evaluator.position?.name} ·{' '}
                    {viewEvaluation.evaluator.department?.name}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2">평가 기간</h3>
                <p>{viewEvaluation.period}</p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">평가 점수</h3>
                <div className="grid grid-cols-5 gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold">{viewEvaluation.totalScore.toFixed(1)}</p>
                    <p className="text-sm text-muted-foreground">종합평가</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{viewEvaluation.performanceScore.toFixed(1)}</p>
                    <p className="text-sm text-muted-foreground">기술역량</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{viewEvaluation.attitudeScore.toFixed(1)}</p>
                    <p className="text-sm text-muted-foreground">의사소통</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{viewEvaluation.collaborationScore.toFixed(1)}</p>
                    <p className="text-sm text-muted-foreground">팀워크</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{viewEvaluation.developmentScore.toFixed(1)}</p>
                    <p className="text-sm text-muted-foreground">리더십</p>
                  </div>
                </div>
              </div>

              {/* Fields not in schema - commented out
              <div>
                <h3 className="font-semibold mb-2">강점</h3>
                <p className="whitespace-pre-wrap">{viewEvaluation.strengths}</p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">개선사항</h3>
                <p className="whitespace-pre-wrap">{viewEvaluation.improvements}</p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">목표</h3>
                <p className="whitespace-pre-wrap">{viewEvaluation.goals}</p>
              </div>
              */}

              {viewEvaluation.comments && (
                <div>
                  <h3 className="font-semibold mb-2">추가 코멘트</h3>
                  <p className="whitespace-pre-wrap">{viewEvaluation.comments}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>평가 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 평가를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? '삭제 중...' : '삭제'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
