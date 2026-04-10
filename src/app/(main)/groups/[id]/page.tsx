'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { fetchMyGroups, fetchClips } from '@/lib/services/api';
import { Group } from '@/lib/models/types';
import Link from 'next/link';

function getTodayDate(): string {
  const kst = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
  const y = kst.getFullYear();
  const m = String(kst.getMonth() + 1).padStart(2, '0');
  const d = String(kst.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function GroupDetailPage() {
  const { user } = useAuth();
  const params = useParams();
  const [group, setGroup] = useState<Group | null>(null);
  const [todayCount, setTodayCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const groupId = params.id as string;
  const today = getTodayDate();

  useEffect(() => {
    if (user?.id) {
      fetchMyGroups(user.id).then((groups) => {
        const g = groups.find((g) => g.groupId === groupId) ?? null;
        setGroup(g);
        setLoading(false);
      });
      fetchClips(groupId, today).then((clips) => {
        const myClips = clips.filter((c) => c.userId === user.id);
        setTodayCount(myClips.length);
      });
    }
  }, [groupId, user, today]);

  const handleCopy = async () => {
    if (group) {
      await navigator.clipboard.writeText(group.inviteCode);
      alert('초대 코드가 복사되었어요!');
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-gray-400">그룹을 찾을 수 없어요</p>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-1 text-xl font-bold text-gray-900">{group.name}</h1>
      <p className="mb-6 text-xs text-gray-400">멤버 {group.memberCount}명</p>

      <div className="mb-4 rounded-2xl bg-primary-50 p-4">
        <p className="mb-2 text-xs font-medium text-primary-700">초대 코드</p>
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold tracking-[0.2em] text-primary-600">{group.inviteCode}</span>
          <button onClick={handleCopy} className="rounded-lg bg-primary-500 px-3 py-1.5 text-xs font-medium text-white active:bg-primary-600">
            복사
          </button>
        </div>
      </div>

      <div className="mb-4 rounded-2xl bg-white p-4 shadow-sm">
        <p className="mb-2 text-xs font-medium text-gray-500">오늘의 기록</p>
        <p className="text-lg font-bold text-gray-900">{todayCount}개 기록됨</p>
      </div>

      <div className="space-y-2">
        <Link
          href={`/record/${group.groupId}/${new Date().getHours()}`}
          className="block w-full rounded-xl bg-primary-500 py-3 text-center text-sm font-semibold text-white active:bg-primary-600"
        >
          지금 기록하기
        </Link>
        <Link
          href={`/timeline/${group.groupId}/${today}`}
          className="block w-full rounded-xl border border-primary-300 py-3 text-center text-sm font-semibold text-primary-600 active:bg-primary-50"
        >
          오늘의 타임라인 보기
        </Link>
      </div>
    </div>
  );
}