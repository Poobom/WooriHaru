'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { MAX_VIDEO_DURATION_SEC } from '@/lib/utils/constants';

type RecordingState = 'ready' | 'recording' | 'done';

export default function CameraPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();

  const groupId = params.groupId as string;
  const hour = parseInt(params.hour as string);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const [state, setState] = useState<RecordingState>('ready');
  const [countdown, setCountdown] = useState(MAX_VIDEO_DURATION_SEC);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');

  // 카메라 시작
  const startCamera = async () => {
    try {
      // 기존 스트림 정리
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setError('카메라에 접근할 수 없어요. 브라우저 권한을 확인해주세요.');
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [facingMode]);

  // 녹화 시작
  const startRecording = () => {
    if (!streamRef.current) return;

    chunksRef.current = [];
    const mediaRecorder = new MediaRecorder(streamRef.current, {
      mimeType: 'video/webm;codecs=vp9',
    });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setRecordedBlob(blob);
      setState('done');
    };

    mediaRecorder.start();
    mediaRecorderRef.current = mediaRecorder;
    setState('recording');
    setCountdown(MAX_VIDEO_DURATION_SEC);

    // 카운트다운
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          mediaRecorder.stop();
          streamRef.current?.getTracks().forEach((t) => t.stop());
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // 카메라 전환
  const toggleCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  // 다시 찍기
  const handleRetake = () => {
    setRecordedBlob(null);
    setState('ready');
    setCountdown(MAX_VIDEO_DURATION_SEC);
    startCamera();
  };

  // 프리뷰로 이동
  const handleNext = () => {
    if (!recordedBlob) return;
    // blob을 sessionStorage에 URL로 임시 저장
    const url = URL.createObjectURL(recordedBlob);
    sessionStorage.setItem('recorded_video_url', url);
    sessionStorage.setItem('record_group_id', groupId);
    sessionStorage.setItem('record_hour', hour.toString());
    router.push('/preview');
  };

  if (error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-black px-6">
        <p className="mb-4 text-center text-white">{error}</p>
        <button
          onClick={() => router.back()}
          className="rounded-full bg-white px-6 py-2 text-sm font-medium text-black"
        >
          돌아가기
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-screen bg-black">
      {/* 카메라 프리뷰 */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="h-full w-full object-cover"
      />

      {/* 상단 바 */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between p-4">
        <button
          onClick={() => router.back()}
          className="rounded-full bg-black/50 px-4 py-2 text-sm text-white"
        >
          취소
        </button>
        <span className="rounded-full bg-black/50 px-3 py-1 text-sm text-white">
          {hour}시
        </span>
        {state === 'ready' && (
          <button
            onClick={toggleCamera}
            className="rounded-full bg-black/50 p-2 text-white"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          </button>
        )}
      </div>

      {/* 카운트다운 */}
      {state === 'recording' && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-full bg-red-500 px-4 py-2">
            <div className="h-3 w-3 animate-pulse rounded-full bg-white" />
            <span className="text-lg font-bold text-white">{countdown}s</span>
          </div>
        </div>
      )}

      {/* 하단 버튼 */}
      <div className="absolute bottom-10 left-0 right-0 flex items-center justify-center gap-8">
        {state === 'ready' && (
          <button
            onClick={startRecording}
            className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-red-500 transition-transform active:scale-90"
          >
            <div className="h-8 w-8 rounded-full bg-white" />
          </button>
        )}

        {state === 'done' && (
          <>
            <button
              onClick={handleRetake}
              className="rounded-full bg-white/20 px-6 py-3 text-sm font-medium text-white"
            >
              다시 찍기
            </button>
            <button
              onClick={handleNext}
              className="rounded-full bg-primary-500 px-8 py-3 text-sm font-semibold text-white"
            >
              다음
            </button>
          </>
        )}
      </div>
    </div>
  );
}