'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  Building2,
  Clock,
  Calendar,
  DollarSign,
  ClipboardCheck,
  Megaphone,
} from 'lucide-react';

interface MenuItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: ('ADMIN' | 'MANAGER' | 'EMPLOYEE')[];
}

const menuItems: MenuItem[] = [
  {
    title: '대시보드',
    href: '/',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'],
  },
  {
    title: '직원 관리',
    href: '/employees',
    icon: Users,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: '부서 관리',
    href: '/departments',
    icon: Building2,
    roles: ['ADMIN'],
  },
  {
    title: '근태 관리',
    href: '/attendance',
    icon: Clock,
    roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'],
  },
  {
    title: '휴가 관리',
    href: '/leaves',
    icon: Calendar,
    roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'],
  },
  {
    title: '급여 관리',
    href: '/salaries',
    icon: DollarSign,
    roles: ['ADMIN', 'EMPLOYEE'],
  },
  {
    title: '인사 평가',
    href: '/evaluations',
    icon: ClipboardCheck,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: '공지사항',
    href: '/announcements',
    icon: Megaphone,
    roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const userRole = session?.user?.role || 'EMPLOYEE';

  const filteredMenuItems = menuItems.filter((item) => item.roles.includes(userRole));

  return (
    <aside className="hidden w-64 border-r bg-white lg:block">
      <div className="flex h-full flex-col">
        <div className="border-b p-6">
          <h1 className="text-xl font-bold">HR System</h1>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {filteredMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-neutral-100 text-neutral-900'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                )}
              >
                <Icon className="h-5 w-5" />
                {item.title}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
