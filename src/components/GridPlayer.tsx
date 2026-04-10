'use client';

import { useEffect, useRef, useState } from 'react';
import { Clip } from '@/lib/models/types';

interface GridPlayerProps {
  clipsByHour: Map<number, Clip[]>;
  memberIds: string[];
  onClose: () => void;
}

export default function GridPlayer({ clipsByHour, memberIds, onClose }: GridPlayerProps) {
  const sortedHours = Array.from(clipsByHour.keys()).sort((a, b) => a - b);
  const [currentHourIndex, setCurrentHourIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentHour = sortedHours[currentHourIndex];
  const currentClips = clipsByHour.get(currentHour) ?? [];

  // 그리드 레이아웃 계산
  const memberCount = memberIds.length;
  const columns = memberCount >= 6 ? 2 : 1;
  const rows = Math.ceil(memberCount / columns);

  // 현재 시간대 재생
  useEffect(() => {
    if (!isPlaying) return;

    // 모든 영상 동시 재생
    videoRefs.current.forEach((video) => {
      video.currentTime = 0;
      video.play().catch(() => {});
    });

    // 3초 후 다음 시간대로 이동 (영상 길이 + 전환 시간)
    timerRef.current = setTimeout(() => {
      if (currentHourIndex < sortedHours.length - 1) {
        setCurrentHourIndex((prev) => prev + 1);
      } else {
        // 마지막 시간대 → 종료
        setIsPlaying(false);
      }
    }, 4000); // 영상 3초 + 전환 1초

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [currentHourIndex, isPlaying, sortedHours.length]);

  // 멤버별로 해당 시간의 클립 찾기
  const getClipForMember = (memberId: string): Clip | null => {
    return currentClips.find((c) => c.userId === memberId) ?? null;
  };

  const formatHour = (h: number) => {
    if (h < 12) return `오전 ${h}시`;
    if (h === 12) return '오후 12시';
    return `오후 ${h - 12}시`;
  };

  const handlePrevHour = () => {
    if (currentHourIndex > 0) {
      setCurrentHourIndex((prev) => prev - 1);
      setIsPlaying(true);
    }
  };

  const handleNextHour = () => {
    if (currentHourIndex < sortedHours.length - 1) {
      setCurrentHourIndex((prev) => prev + 1);
      setIsPlaying(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* 상단 바 */}
      <div className="flex items-center justify-between px-4 py-3">
        <button onClick={onClose} className="text-sm text-white">
          ✕ 닫기
        </button>
        <div className="text-center">
          <span className="text-lg font-bold text-white">{formatHour(currentHour)}</span>
          <span className="ml-2 text-xs text-white/60">
            {currentHourIndex + 1} / {sortedHours.length}
          </span>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handlePrevHour}
            disabled={currentHourIndex === 0}
            className="text-white disabled:text-white/20"
          >
            ◀
          </button>
          <button
            onClick={handleNextHour}
            disabled={currentHourIndex === sortedHours.length - 1}
            className="text-white disabled:text-white/20"
          >
            ▶
          </button>
        </div>
      </div>

      {/* 진행 바 */}
      <div className="flex gap-1 px-4 pb-2">
        {sortedHours.map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full ${
              i < currentHourIndex
                ? 'bg-white'
                : i === currentHourIndex
                  ? 'bg-primary-400'
                  : 'bg-white/20'
            }`}
          />
        ))}
      </div>

      {/* 그리드 영상 영역 */}
      <div
        className="flex-1 grid gap-[2px] p-[2px]"
        style={{
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
        }}
      >
        {memberIds.map((memberId) => {
          const clip = getClipForMember(memberId);

          return (
            <div key={memberId} className="relative overflow-hidden bg-gray-900">
              {clip ? (
                <>
                  <video
                    ref={(el) => {
                      if (el) videoRefs.current.set(memberId, el);
                    }}
                    src={clip.videoUrl}
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                  {/* 이름 + 설명 오버레이 */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 p-2">
                    <p className="text-xs font-semibold text-white">
                      {memberId.slice(0, 6)}
                    </p>
                    {clip.description && (
                      <p className="mt-0.5 truncate text-xs text-white/80">
                        {clip.description}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                // 이 시간에 기록 없는 멤버
                <div className="flex h-full flex-col items-center justify-center">
                  <p className="text-xs text-gray-500">{memberId.slice(0, 6)}</p>
                  <p className="mt-1 text-xs text-gray-600">미기록</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
