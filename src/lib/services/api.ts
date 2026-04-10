// 클라이언트에서 API를 호출하는 함수들
// 기존 localStorage 기반 store.ts를 대체

import { Group, Clip } from '@/lib/models/types';

// --- 그룹 ---

export async function fetchMyGroups(userId: string): Promise<Group[]> {
  const res = await fetch(`/api/groups?userId=${userId}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.groups;
}

export async function createGroupApi(name: string, userId: string): Promise<Group | null> {
  const res = await fetch('/api/groups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create', name, userId }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.group;
}

export async function joinGroupApi(inviteCode: string, userId: string): Promise<{ group?: Group; error?: string }> {
  const res = await fetch('/api/groups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'join', inviteCode, userId }),
  });
  const data = await res.json();
  if (!res.ok) return { error: data.error };
  return { group: data.group };
}

// --- 클립 ---

export async function fetchClips(groupId: string, date: string): Promise<Clip[]> {
  const res = await fetch(`/api/clips?groupId=${groupId}&date=${date}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.clips;
}

export async function saveClipApi(clip: Clip): Promise<boolean> {
  const res = await fetch('/api/clips', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clip),
  });
  return res.ok;
}

// --- 영상 업로드 ---

export async function uploadVideo(
  blob: Blob,
  userId: string,
  groupId: string,
  date: string,
  hourSlot: number
): Promise<string | null> {
  try {
    // 1. Presigned URL 발급
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, groupId, date, hourSlot, fileType: blob.type }),
    });
    if (!res.ok) return null;
    const { uploadUrl, downloadUrl } = await res.json();

    // 2. S3에 직접 업로드
    const uploadRes = await fetch(uploadUrl, {
      method: 'PUT',
      body: blob,
      headers: { 'Content-Type': blob.type },
    });
    if (!uploadRes.ok) return null;

    return downloadUrl;
  } catch (error) {
    console.error('영상 업로드 실패:', error);
    return null;
  }
}
