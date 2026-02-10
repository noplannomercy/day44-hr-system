import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { announcements } from '@/db/schema';
import { desc } from 'drizzle-orm';
import { AnnouncementList } from '@/components/announcements/announcement-list';
import { AnnouncementDialog } from '@/components/announcements/announcement-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search } from 'lucide-react';

interface SearchParams {
  search?: string;
  page?: string;
}

interface AnnouncementsPageProps {
  searchParams: SearchParams;
}

export default async function AnnouncementsPage({ searchParams }: AnnouncementsPageProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/login');
  }

  const isAdmin = session.user.role === 'ADMIN';

  // 공지사항 목록 조회 (고정 공지 우선, 최신순)
  const announcementList = await db
    .select()
    .from(announcements)
    .orderBy(desc(announcements.isPinned), desc(announcements.createdAt));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">공지사항</h1>
          <p className="text-muted-foreground mt-2">
            중요한 소식과 공지사항을 확인하세요
          </p>
        </div>
        {isAdmin && (
          <AnnouncementDialog>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              공지사항 작성
            </Button>
          </AnnouncementDialog>
        )}
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="공지사항 검색..."
            className="pl-10"
            defaultValue={searchParams.search}
          />
        </div>
      </div>

      {/* Announcements List */}
      <Suspense
        fallback={
          <div className="text-center py-12">
            <p className="text-muted-foreground">로딩 중...</p>
          </div>
        }
      >
        <AnnouncementList announcements={announcementList} isAdmin={isAdmin} />
      </Suspense>

      {/* Stats */}
      <div className="border-t pt-6">
        <div className="text-sm text-muted-foreground">
          전체 공지사항: {announcementList.length}개
          {announcementList.filter((a) => a.isPinned).length > 0 && (
            <span className="ml-2">
              · 고정 공지: {announcementList.filter((a) => a.isPinned).length}개
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
