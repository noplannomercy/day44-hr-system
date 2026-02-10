'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
import { AnnouncementDialog } from './announcement-dialog';
import { Pin, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

type Announcement = {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
};

type AnnouncementListProps = {
  announcements: Announcement[];
  isAdmin: boolean;
};

export function AnnouncementList({ announcements, isAdmin }: AnnouncementListProps) {
  const router = useRouter();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (announcementId: string) => {
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/announcements/${announcementId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '삭제에 실패했습니다');
      }

      toast.success('공지사항이 삭제되었습니다');
      setDeleteId(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '삭제 중 오류가 발생했습니다');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (announcements.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">등록된 공지사항이 없습니다</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {announcements.map((announcement) => (
          <Card key={announcement.id} className={announcement.isPinned ? 'border-primary' : ''}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-xl">{announcement.title}</CardTitle>
                    {announcement.isPinned && (
                      <Badge variant="default" className="gap-1">
                        <Pin className="h-3 w-3" />
                        고정
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="mt-2">
                    {formatDate(announcement.createdAt)}
                  </CardDescription>
                </div>
                {isAdmin && (
                  <div className="flex gap-2">
                    <AnnouncementDialog announcement={announcement}>
                      <Button size="sm" variant="outline">
                        <Edit className="h-4 w-4 mr-1" />
                        수정
                      </Button>
                    </AnnouncementDialog>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setDeleteId(announcement.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      삭제
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                {announcement.content}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>공지사항 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              정말로 이 공지사항을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && handleDelete(deleteId)}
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
