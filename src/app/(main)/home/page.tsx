'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { APP_NAME } from '@/lib/utils/constants';
import { useAuth } from '@/lib/hooks/useAuth';
import { fetchMyGroups, fetchClips } from '@/lib/services/api';
import { Group } from '@/lib/models/types';

function getTodayDate(): string {
  const kst = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
  const y = kst.getFullYear();
  const m = String(kst.getMonth() + 1).padStart(2, '0');
  const d = String(kst.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function HomePage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [recordedHours, setRecordedHours] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const currentHour = new Date().getHours();
  const today = getTodayDate();

  useEffect(() => {
    if (user?.id) {
      fetchMyGroups(user.id).then((myGroups) => {
        setGroups(myGroups);
        if (myGroups.length > 0 && !selectedGroup) {
          setSelectedGroup(myGroups[0]);
        }
        setLoading(false);
      });
    }
  }, [user]);

  useEffect(() => {
    if (user?.id && selectedGroup) {
      fetchClips(selectedGroup.groupId, today).then((clips) => {
        const myHours = clips.filter((c) => c.userId === user.id).map((c) => c.hourSlot);
        setRecordedHours(new Set(myHours));
      });
    }
  }, [user, selectedGroup, today]);

  const totalSlots = 16;
  const recordedCount = recordedHours.size;
  const progress = totalSlots > 0 ? (recordedCount / totalSlots) * 100 : 0;

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="px-4 pt-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{APP_NAME}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {user?.name ? `${user.name}님, 환영해요!` : '환영해요!'}
          </p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-2xl bg-gray-50 py-16">
          <div className="mb-4 text-5xl">👋</div>
          <p className="mb-2 text-sm font-medium text-gray-600">시작하려면 그룹이 필요해요</p>
          <p className="mb-6 text-xs text-gray-400">그룹을 만들거나 친구의 초대 코드로 참여하세요</p>
          <div className="flex gap-3">
            <Link href="/groups/join" className="rounded-lg border border-primary-300 px-4 py-2 text-sm font-medium text-primary-600">
              코드 입력
            </Link>
            <Link href="/groups/create" className="rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white">
              그룹 만들기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{APP_NAME}</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {user?.name ? `${user.name}님, 오늘의 하루를 기록해보세요` : '오늘의 하루를 기록해보세요'}
          </p>
        </div>
      </div>

      {groups.length > 1 && (
        <div className="mb-4 flex gap-2 overflow-x-auto">
          {groups.map((g) => (
            <button
              key={g.groupId}
              onClick={() => setSelectedGroup(g)}
              className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-medium ${
                selectedGroup?.groupId === g.groupId
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      )}

      <div className="mb-4 rounded-2xl bg-primary-50 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-primary-700">오늘의 기록</span>
          <span className="text-sm font-bold text-primary-600">{recordedCount} / {totalSlots}시간</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-primary-200">
          <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {selectedGroup && currentHour >= 8 && currentHour <= 23 && !recordedHours.has(currentHour) && (
        <Link
          href={`/record/${selectedGroup.groupId}/${currentHour}`}
          className="mb-4 flex items-center justify-between rounded-2xl border-2 border-primary-200 bg-white p-4 active:bg-gray-50"
        >
          <div>
            <p className="text-lg font-bold text-gray-900">{currentHour}시</p>
            <p className="text-sm text-gray-500">지금 이 순간을 기록해보세요</p>
          </div>
          <span className="rounded-full bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white">기록하기</span>
        </Link>
      )}

      {selectedGroup && (
        <Link
          href={`/timeline/${selectedGroup.groupId}/${today}`}
          className="mb-4 block rounded-2xl bg-white p-4 shadow-sm active:bg-gray-50"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900">오늘의 타임라인</p>
              <p className="mt-0.5 text-xs text-gray-400">친구들의 기록을 모아보세요</p>
            </div>
            <span className="text-lg text-gray-300">›</span>
          </div>
        </Link>
      )}

      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-700">오늘의 기록 현황</h2>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 16 }, (_, i) => i + 8).map((hour) => {
            const isRecorded = recordedHours.has(hour);
            const isCurrent = hour === currentHour;
            const isPast = hour < currentHour;
            return (
              <div
                key={hour}
                className={`flex aspect-square flex-col items-center justify-center rounded-xl text-sm ${
                  isRecorded
                    ? 'bg-primary-500 font-bold text-white'
                    : isCurrent
                      ? 'border-2 border-primary-400 bg-primary-50 font-bold text-primary-600'
                      : isPast
                        ? 'bg-gray-100 text-gray-400'
                        : 'bg-gray-50 text-gray-300'
                }`}
              >
                <span>{hour}시</span>
                {isRecorded ? <span className="mt-0.5 text-xs">✓</span> : isPast ? <span className="mt-0.5 text-xs">미기록</span> : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}