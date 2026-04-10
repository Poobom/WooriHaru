'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchMyGroups, fetchClips } from '@/lib/services/api';
import { useAuth } from '@/lib/hooks/useAuth';
import { Group } from '@/lib/models/types';

export default function SummaryPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();

  const groupId = params.groupId as string;
  const date = params.date as string;

  const [group, setGroup] = useState<Group | null>(null);
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.id) {
      fetchMyGroups(user.id).then((groups) => {
        setGroup(groups.find((g) => g.groupId === groupId) ?? null);
      });
    }
  }, [groupId, user]);

  const generateSummary = async () => {
    setLoading(true);
    setError('');

    try {
      const clips = await fetchClips(groupId, date);
      if (clips.length === 0) {
        setError('오늘 기록된 클립이 없어요');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/ai/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clips: clips.map((c) => ({
            hourSlot: c.hourSlot,
            userId: c.userId,
            description: c.description,
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
      } else {
        setError('요약 생성에 실패했어요. API 키를 확인해주세요.');
      }
    } catch {
      setError('요약 생성 중 오류가 발생했어요');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!summary) return;
    const text = `[우리하루] ${group?.name ?? ''} - ${date}\n\n${summary}`;
    if (navigator.share) {
      await navigator.share({ text });
    } else {
      await navigator.clipboard.writeText(text);
      alert('요약이 복사되었어요!');
    }
  };

  const formatDate = (d: string) => {
    const [y, m, day] = d.split('-');
    return `${y}년 ${parseInt(m)}월 ${parseInt(day)}일`;
  };

  return (
    <div className="px-4 pt-6">
      <button onClick={() => router.back()} className="mb-4 text-xs text-gray-400">← 돌아가기</button>
      <h1 className="mb-1 text-xl font-bold text-gray-900">하루 요약</h1>
      <p className="mb-6 text-sm text-gray-500">{group?.name} · {formatDate(date)}</p>

      {!summary && !loading && (
        <div className="flex flex-col items-center rounded-2xl bg-gray-50 py-12">
          <div className="mb-4 text-5xl">✨</div>
          <p className="mb-2 text-sm font-medium text-gray-600">AI가 오늘의 하루를 요약해드려요</p>
          <p className="mb-6 text-xs text-gray-400">그룹 멤버들의 기록을 바탕으로 하루를 이야기해줘요</p>
          <button onClick={generateSummary} className="rounded-full bg-primary-500 px-8 py-3 text-sm font-semibold text-white active:scale-95">
            요약 생성하기
          </button>
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center rounded-2xl bg-gray-50 py-12">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
          <p className="text-sm text-gray-500">AI가 하루를 정리하고 있어요...</p>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-red-50 p-4">
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={generateSummary} className="mt-2 text-sm font-medium text-red-700 underline">다시 시도</button>
        </div>
      )}

      {summary && (
        <div>
          <div className="mb-4 rounded-2xl bg-primary-50 p-5">
            <p className="leading-relaxed text-gray-800">{summary}</p>
          </div>
          <button onClick={handleShare} className="w-full rounded-xl border border-primary-300 py-3 text-center text-sm font-semibold text-primary-600 active:bg-primary-50">
            공유하기
          </button>
        </div>
      )}
    </div>
  );
}