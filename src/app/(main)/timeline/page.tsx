'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { fetchMyGroups } from '@/lib/services/api';
import { Group } from '@/lib/models/types';

function getTodayDate(): string {
  const kst = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
  const y = kst.getFullYear();
  const m = String(kst.getMonth() + 1).padStart(2, '0');
  const d = String(kst.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function TimelinePage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const today = getTodayDate();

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
        <div className="mb-6 text-6xl">🎬</div>
        <h1 className="mb-2 text-xl font-bold text-gray-900">타임라인</h1>
        <p className="mb-8 text-center text-sm text-gray-500">그룹에 참여하면 타임라인을 볼 수 있어요</p>
        <Link href="/groups" className="rounded-full bg-primary-500 px-8 py-3 text-sm font-semibold text-white active:scale-95">
          그룹 참여하기
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-6 text-xl font-bold text-gray-900">타임라인</h1>
      <div className="space-y-3">
        {groups.map((group) => (
          <Link key={group.groupId} href={`/timeline/${group.groupId}/${today}`}
            className="block rounded-2xl bg-white p-4 shadow-sm active:bg-gray-50">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{group.name}</h3>
                <p className="mt-1 text-xs text-gray-400">멤버 {group.memberCount}명 · 오늘의 기록</p>
              </div>
              <span className="text-lg text-gray-300">›</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}