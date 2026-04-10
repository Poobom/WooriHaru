'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { saveClipApi, uploadVideo } from '@/lib/services/api';
import { MAX_DESCRIPTION_LENGTH } from '@/lib/utils/constants';

export default function PreviewPage() {
  const { user } = useAuth();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [videoUrl, setVideoUrl] = useState('');
  const [groupId, setGroupId] = useState('');
  const [hour, setHour] = useState(0);
  const [description, setDescription] = useState('');
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const url = sessionStorage.getItem('recorded_video_url');
    const gId = sessionStorage.getItem('record_group_id');
    const h = sessionStorage.getItem('record_hour');

    if (!url || !gId || !h) {
      router.replace('/home');
      return;
    }

    setVideoUrl(url);
    setGroupId(gId);
    setHour(parseInt(h));
  }, [router]);

  // 영상에서 프레임 캡처 → AI 설명 요청
  const requestAiDescription = useCallback(async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    setAiLoading(true);

    try {
      // 영상 5초 지점으로 이동해서 프레임 캡처
      video.currentTime = 5;
      await new Promise((resolve) => {
        video.onseeked = resolve;
      });

      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1];

      const res = await fetch('/api/ai/describe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, hourSlot: hour }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.description) {
          setAiSuggestion(data.description);
        }
      }
    } catch (error) {
      console.error('AI 추천 실패:', error);
    } finally {
      setAiLoading(false);
    }
  }, [hour]);

  // 영상이 로드되고 hour가 설정된 후 AI 추천 요청
  useEffect(() => {
    if (videoUrl && hour > 0 && videoRef.current) {
      const video = videoRef.current;
      const handleLoaded = () => {
        requestAiDescription();
      };
      if (video.readyState >= 2) {
        requestAiDescription();
      } else {
        video.addEventListener('loadeddata', handleLoaded);
      }
      return () => video.removeEventListener('loadeddata', handleLoaded);
    }
  }, [videoUrl, requestAiDescription]);

  const handleAiSuggestionClick = () => {
    if (aiSuggestion) {
      setDescription(aiSuggestion);
    }
  };

  const handleUpload = async () => {
    if (!user?.id) return;
    setSaving(true);

    // KST 날짜
    const kst = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
    const date = `${kst.getFullYear()}-${String(kst.getMonth() + 1).padStart(2, '0')}-${String(kst.getDate()).padStart(2, '0')}`;

    // 1. 영상을 S3에 업로드
    const videoBlob = await fetch(videoUrl).then((r) => r.blob());
    const s3Url = await uploadVideo(videoBlob, user.id, groupId, date, hour);

    // 2. 클립 메타데이터를 DynamoDB에 저장
    await saveClipApi({
      clipId: crypto.randomUUID(),
      userId: user.id,
      groupId,
      videoUrl: s3Url || videoUrl, // S3 실패 시 fallback
      thumbnailUrl: null,
      description: description || null,
      aiGenerated: aiSuggestion && description === aiSuggestion ? true : description ? false : null,
      hourSlot: hour,
      date,
      durationMs: 3000,
      createdAt: new Date().toISOString(),
    });

    sessionStorage.removeItem('recorded_video_url');
    sessionStorage.removeItem('record_group_id');
    sessionStorage.removeItem('record_hour');

    router.push('/home');
  };

  if (!videoUrl) return null;

  return (
    <div className="flex h-full flex-col bg-black">
      {/* 프레임 캡처용 숨겨진 캔버스 */}
      <canvas ref={canvasRef} className="hidden" />

      {/* 영상 프리뷰 */}
      <div className="relative flex-1">
        <video
          ref={videoRef}
          src={videoUrl}
          autoPlay
          loop
          playsInline
          className="h-full w-full object-cover"
        />
        <div className="absolute top-4 left-4">
          <span className="rounded-full bg-black/50 px-3 py-1 text-sm text-white">
            {hour}시
          </span>
        </div>
      </div>

      {/* 하단 입력 영역 */}
      <div className="bg-white px-4 pb-8 pt-4">
        {/* 설명 입력 */}
        <div className="mb-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="설명을 입력하세요 (선택)"
            maxLength={MAX_DESCRIPTION_LENGTH}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
          />
          <div className="mt-1 flex items-center justify-between">
            <span className="text-xs text-gray-400">
              {description.length}/{MAX_DESCRIPTION_LENGTH}
            </span>
          </div>
        </div>

        {/* AI 추천 */}
        {aiLoading && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-200 border-t-primary-500" />
            <span className="text-sm text-gray-500">AI가 설명을 만들고 있어요...</span>
          </div>
        )}
        {!aiLoading && aiSuggestion && (
          <button
            onClick={handleAiSuggestionClick}
            className="mb-4 w-full rounded-xl border border-primary-200 bg-primary-50 px-4 py-2.5 text-left text-sm text-primary-700 active:bg-primary-100"
          >
            ✨ AI 추천: {aiSuggestion}
          </button>
        )}

        {/* 버튼들 */}
        <div className="flex gap-3">
          <button
            onClick={() => router.back()}
            className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-medium text-gray-700 active:bg-gray-50"
          >
            다시 찍기
          </button>
          <button
            onClick={handleUpload}
            disabled={saving}
            className="flex-1 rounded-xl bg-primary-500 py-3 text-sm font-semibold text-white disabled:bg-gray-300 active:bg-primary-600"
          >
            {saving ? '저장 중...' : '올리기'}
          </button>
        </div>
      </div>
    </div>
  );
}