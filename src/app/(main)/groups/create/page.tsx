'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { createGroupApi } from '@/lib/services/api';

export default function CreateGroupPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!name.trim() || !user?.id) return;
    setCreating(true);
    const group = await createGroupApi(name.trim(), user.id);
    if (group) {
      setCreatedCode(group.inviteCode);
    }
    setCreating(false);
  };

  const handleCopy = async () => {
    if (createdCode) {
      await navigator.clipboard.writeText(createdCode);
      alert('초대 코드가 복사되었어요!');
    }
  };

  if (createdCode) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6">
        <div className="mb-4 text-5xl">🎉</div>
        <h1 className="mb-2 text-xl font-bold text-gray-900">그룹이 만들어졌어요!</h1>
        <p className="mb-8 text-sm text-gray-500">아래 코드를 친구에게 공유하세요</p>
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-gray-100 px-6 py-4">
          <span className="text-3xl font-bold tracking-[0.3em] text-primary-600">{createdCode}</span>
        </div>
        <button
          onClick={handleCopy}
          className="mb-4 rounded-full bg-primary-500 px-8 py-3 text-sm font-semibold text-white active:scale-95"
        >
          코드 복사하기
        </button>
        <button onClick={() => router.push('/groups')} className="text-sm text-gray-400 underline">
          그룹 목록으로
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-6 text-xl font-bold text-gray-900">새 그룹 만들기</h1>
      <div className="mb-6">
        <label className="mb-2 block text-sm font-medium text-gray-700">그룹 이름</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예: 우리 친구들"
          maxLength={20}
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
        />
        <p className="mt-1 text-xs text-gray-400">{name.length}/20자</p>
      </div>
      <button
        onClick={handleCreate}
        disabled={!name.trim() || creating}
        className="w-full rounded-xl bg-primary-500 py-3 text-sm font-semibold text-white disabled:bg-gray-300 active:bg-primary-600"
      >
        {creating ? '만드는 중...' : '만들기'}
      </button>
    </div>
  );
}