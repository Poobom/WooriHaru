'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { fetchMyGroups } from '@/lib/services/api';
import { Group } from '@/lib/models/types';

export default function GroupsPage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchMyGroups(user.id).then((g) => {
        setGroups(g);
        setLoading(false);
      });
    }
  }, [user]);

  return (
    <div className="px-4 pt-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">내 그룹</h1>
        <div className="flex gap-2">
          <Link
            href="/groups/join"
            className="rounded-lg border border-primary-300 px-3 py-1.5 text-xs font-medium text-primary-600 active:bg-primary-50"
          >
            참여하기
          </Link>
          <Link
            href="/groups/create"
            className="rounded-lg bg-primary-500 px-3 py-1.5 text-xs font-medium text-white active:bg-primary-600"
          >
            만들기
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-gray-50 py-16">
          <div className="mb-4 text-4xl">👥</div>
          <p className="text-sm font-medium text-gray-600">아직 참여한 그룹이 없어요</p>
          <p className="mt-1 text-xs text-gray-400">그룹을 만들거나 초대 코드로 참여해보세요</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((group) => (
            <Link
              key={group.groupId}
              href={`/groups/${group.groupId}`}
              className="block rounded-2xl bg-white p-4 shadow-sm active:bg-gray-50"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{group.name}</h3>
                  <p className="mt-1 text-xs text-gray-400">멤버 {group.memberCount}명</p>
                </div>
                <span className="text-sm text-gray-300">›</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}