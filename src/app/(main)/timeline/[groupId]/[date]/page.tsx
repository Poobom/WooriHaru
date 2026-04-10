'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchMyGroups, fetchClips } from '@/lib/services/api';
import { useAuth } from '@/lib/hooks/useAuth';
import { Clip, Group } from '@/lib/models/types';
import GridPlayer from '@/components/GridPlayer';

export default function TimelineDetailPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();

  const groupId = params.groupId as string;
  const date = params.date as string;

  const [group, setGroup] = useState<Group | null>(null);
  const [clipsByHour, setClipsByHour] = useState<Map<number, Clip[]>>(new Map());
  const [showGridPlayer, setShowGridPlayer] = useState(false);
  const [playingClip, setPlayingClip] = useState<Clip | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchMyGroups(user.id).then((groups) => {
        setGroup(groups.find((g) => g.groupId === groupId) ?? null);
      });
    }

    fetchClips(groupId, date).then((clips) => {
      const grouped = new Map<number, Clip[]>();
      clips.forEach((clip) => {
        const existing = grouped.get(clip.hourSlot) ?? [];
        existing.push(clip);
        grouped.set(clip.hourSlot, existing);
      });
      setClipsByHour(grouped);
      setLoading(false);
    });
  }, [groupId, date, user]);

  const formatDate = (d: string) => {
    const [y, m, day] = d.split('-');
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    const dateObj = new Date(parseInt(y), parseInt(m) - 1, parseInt(day));
    return `${y}년 ${parseInt(m)}월 ${parseInt(day)}일 (${weekdays[dateObj.getDay()]})`;
  };

  const sortedHours = Array.from(clipsByHour.keys()).sort((a, b) => a - b);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-24">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <button onClick={() => router.back()} className="mb-1 text-xs text-gray-400">
            ← {group?.name ?? '그룹'}
          </button>
          <h1 className="text-lg font-bold text-gray-900">{formatDate(date)}</h1>
        </div>
        {sortedHours.length > 0 && (
          <button
            onClick={() => setShowGridPlayer(true)}
            className="rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold text-white active:scale-95"
          >
            ▶ 전체 재생
          </button>
        )}
      </div>

      {sortedHours.length > 0 && (
        <Link
          href={`/summary/${groupId}/${date}`}
          className="mb-6 block rounded-2xl border border-primary-200 bg-primary-50 p-4 text-center active:bg-primary-100"
        >
          <span className="text-sm font-semibold text-primary-700">✨ AI 하루 요약 보기</span>
        </Link>
      )}

      {sortedHours.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-gray-50 py-16">
          <div className="mb-4 text-4xl">📭</div>
          <p className="text-sm font-medium text-gray-600">아직 기록이 없어요</p>
          <p className="mt-1 text-xs text-gray-400">첫 번째로 기록을 남겨보세요!</p>
        </div>
      )}

      {sortedHours.map((hour) => {
        const clips = clipsByHour.get(hour) ?? [];
        return (
          <div key={hour} className="mb-6">
            <div className="mb-2 flex items-center gap-2">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs font-semibold text-gray-500">
                {hour < 12 ? `오전 ${hour}시` : hour === 12 ? '오후 12시' : `오후 ${hour - 12}시`}
              </span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {clips.map((clip) => (
                <button key={clip.clipId} onClick={() => setPlayingClip(clip)} className="flex-shrink-0">
                  <div className="relative h-32 w-24 overflow-hidden rounded-xl bg-gray-200">
                    <video src={clip.videoUrl} className="h-full w-full object-cover" muted playsInline />
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 p-2">
                      <p className="text-xs font-medium text-white">{clip.userId.slice(0, 4)}</p>
                    </div>
                  </div>
                  {clip.description && (
                    <p className="mt-1 w-24 truncate text-xs text-gray-500">{clip.description}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {showGridPlayer && group && (
        <GridPlayer clipsByHour={clipsByHour} memberIds={group.memberIds} onClose={() => setShowGridPlayer(false)} />
      )}

      {playingClip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black">
          <video src={playingClip.videoUrl} autoPlay playsInline controls className="h-full w-full object-contain" />
          <div className="absolute bottom-20 left-4 right-4">
            <p className="text-sm font-semibold text-white">{playingClip.hourSlot}시 · {playingClip.userId.slice(0, 4)}</p>
            {playingClip.description && <p className="mt-1 text-sm text-white/80">{playingClip.description}</p>}
          </div>
          <button onClick={() => setPlayingClip(null)} className="absolute top-4 right-4 rounded-full bg-black/50 p-2 text-white">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}