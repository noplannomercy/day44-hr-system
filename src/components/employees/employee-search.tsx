'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, X } from 'lucide-react';

export function EmployeeSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || 'ACTIVE');

  const handleSearch = () => {
    const params = new URLSearchParams();

    if (search) params.set('search', search);
    if (status) params.set('status', status);

    router.push(`/employees?${params.toString()}`);
  };

  const handleReset = () => {
    setSearch('');
    setStatus('ACTIVE');
    router.push('/employees');
  };

  // Search on Enter key
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="flex gap-4 rounded-lg border bg-white p-4">
      <div className="flex-1">
        <Input
          placeholder="이름, 이메일, 사번으로 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyPress={handleKeyPress}
        />
      </div>

      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="상태" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ACTIVE">재직</SelectItem>
          <SelectItem value="RESIGNED">퇴사</SelectItem>
        </SelectContent>
      </Select>

      <Button onClick={handleSearch}>
        <Search className="mr-2 h-4 w-4" />
        검색
      </Button>

      <Button variant="outline" onClick={handleReset}>
        <X className="mr-2 h-4 w-4" />
        초기화
      </Button>
    </div>
  );
}
