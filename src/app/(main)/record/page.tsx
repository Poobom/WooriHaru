'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { fetchMyGroups } from '@/lib/services/api';
import { Group } from '@/lib/models/types';

export default function RecordPage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const currentHour = new Date().getHours();

  useEffect(() => {
    if (user?.id) {
      fetchMyGroups(user.id).then((g) => { setGroups(g); setLoading(false); });
    }
  }, [user]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6">
        <div className="mb-6 text-6xl">📹</div>
        <h1 className="mb-2 text-xl font-bold text-gray-900">지금 기록하기</h1>
        <p className="mb-8 text-center text-sm text-gray-500">먼저 그룹에 참여해야 기록할 수 있어요</p>
        <Link href="/groups" className="rounded-full bg-primary-500 px-8 py-3 text-sm font-semibold text-white active:scale-95">
          그룹 선택하기
        </Link>
      </div>
    );
  }

  if (groups.length === 1) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6">
        <div className="mb-6 text-6xl">📹</div>
        <h1 className="mb-2 text-xl font-bold text-gray-900">{currentHour}시의 순간</h1>
        <p className="mb-8 text-center text-sm text-gray-500">3초 영상으로 기록해보세요</p>
        <Link
          href={`/record/${groups[0].groupId}/${currentHour}`}
          className="rounded-full bg-primary-500 px-8 py-3 text-sm font-semibold text-white active:scale-95"
        >
          촬영 시작
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-2 text-xl font-bold text-gray-900">{currentHour}시의 순간</h1>
      <p className="mb-6 text-sm text-gray-500">어떤 그룹에 기록할까요?</p>
      <div className="space-y-3">
        {groups.map((group) => (
          <Link key={group.groupId} href={`/record/${group.groupId}/${currentHour}`}
            className="block rounded-2xl bg-white p-4 shadow-sm active:bg-gray-50">
            <h3 className="font-semibold text-gray-900">{group.name}</h3>
            <p className="mt-1 text-xs text-gray-400">멤버 {group.memberCount}명</p>
          </Link>
        ))}
      </div>
    </div>
  );
}