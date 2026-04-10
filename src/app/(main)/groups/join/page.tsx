'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { joinGroupApi } from '@/lib/services/api';
import { INVITE_CODE_LENGTH } from '@/lib/utils/constants';

export default function JoinGroupPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [code, setCode] = useState<string[]>(Array(INVITE_CODE_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleInput = (index: number, value: string) => {
    const char = value.toUpperCase().slice(-1);
    const newCode = [...code];
    newCode[index] = char;
    setCode(newCode);
    setError('');

    if (char && index < INVITE_CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleJoin = async () => {
    const fullCode = code.join('');
    if (fullCode.length !== INVITE_CODE_LENGTH || !user?.id) return;

    setJoining(true);
    const { group, error: err } = await joinGroupApi(fullCode, user.id);
    if (group) {
      router.push(`/groups/${group.groupId}`);
    } else {
      setError(err || '참여에 실패했어요');
    }
    setJoining(false);
  };

  const isFilled = code.every((c) => c !== '');

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-2 text-xl font-bold text-gray-900">그룹 참여하기</h1>
      <p className="mb-8 text-sm text-gray-500">친구에게 받은 6자리 초대 코드를 입력하세요</p>

      <div className="mb-4 flex justify-center gap-2">
        {code.map((char, i) => (
          <input
            key={i}
            ref={(el) => { inputRefs.current[i] = el; }}
            type="text"
            inputMode="text"
            maxLength={1}
            value={char}
            onChange={(e) => handleInput(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            className="h-14 w-11 rounded-xl border-2 border-gray-300 text-center text-xl font-bold uppercase outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
        ))}
      </div>

      {error && <p className="mb-4 text-center text-sm text-error">{error}</p>}

      <button
        onClick={handleJoin}
        disabled={!isFilled || joining}
        className="w-full rounded-xl bg-primary-500 py-3 text-sm font-semibold text-white disabled:bg-gray-300 active:bg-primary-600"
      >
        {joining ? '참여 중...' : '참여하기'}
      </button>
    </div>
  );
}