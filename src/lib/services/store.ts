// 임시 로컬 스토리지 기반 데이터 저장소
// TODO: AWS DynamoDB로 교체 예정

import { Group, Clip } from '@/lib/models/types';
import { INVITE_CODE_CHARS, INVITE_CODE_LENGTH, MAX_GROUP_MEMBERS } from '@/lib/utils/constants';

const GROUPS_KEY = 'wooriharu_groups';
const CLIPS_KEY = 'wooriharu_clips';

// --- 유틸 ---

export function generateInviteCode(): string {
  return Array.from({ length: INVITE_CODE_LENGTH }, () =>
    INVITE_CODE_CHARS[Math.floor(Math.random() * INVITE_CODE_CHARS.length)]
  ).join('');
}

export function getTodayDate(): string {
  // 한국 시간(KST) 기준 날짜 반환
  const kst = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
  const y = kst.getFullYear();
  const m = String(kst.getMonth() + 1).padStart(2, '0');
  const d = String(kst.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`; // "2026-04-10"
}

// --- 그룹 ---

export function getGroups(): Group[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(GROUPS_KEY);
  return data ? JSON.parse(data) : [];
}

function saveGroups(groups: Group[]) {
  localStorage.setItem(GROUPS_KEY, JSON.stringify(groups));
}

export function createGroup(name: string, userId: string): Group {
  const groups = getGroups();
  const group: Group = {
    groupId: crypto.randomUUID(),
    name,
    inviteCode: generateInviteCode(),
    createdBy: userId,
    memberIds: [userId],
    memberCount: 1,
    createdAt: new Date().toISOString(),
  };
  groups.push(group);
  saveGroups(groups);
  return group;
}

export function joinGroup(inviteCode: string, userId: string): Group | null {
  const groups = getGroups();
  const group = groups.find(
    (g) => g.inviteCode.toUpperCase() === inviteCode.toUpperCase()
  );
  if (!group) return null;
  if (group.memberIds.length >= MAX_GROUP_MEMBERS) return null;
  if (!group.memberIds.includes(userId)) {
    group.memberIds.push(userId);
    group.memberCount = group.memberIds.length;
    saveGroups(groups);
  }
  return group;
}

export function getGroupById(groupId: string): Group | null {
  return getGroups().find((g) => g.groupId === groupId) ?? null;
}

export function getMyGroups(userId: string): Group[] {
  return getGroups().filter((g) => g.memberIds.includes(userId));
}

export function leaveGroup(groupId: string, userId: string) {
  const groups = getGroups();
  const group = groups.find((g) => g.groupId === groupId);
  if (group) {
    group.memberIds = group.memberIds.filter((id) => id !== userId);
    group.memberCount = group.memberIds.length;
    saveGroups(groups);
  }
}

// --- 클립 ---

export function getClips(): Clip[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(CLIPS_KEY);
  return data ? JSON.parse(data) : [];
}

function saveClips(clips: Clip[]) {
  localStorage.setItem(CLIPS_KEY, JSON.stringify(clips));
}

export function saveClip(clip: Clip) {
  const clips = getClips();
  // 같은 사용자, 같은 그룹, 같은 날짜, 같은 시간대의 기존 클립이 있으면 덮어쓰기
  const existingIndex = clips.findIndex(
    (c) =>
      c.userId === clip.userId &&
      c.groupId === clip.groupId &&
      c.date === clip.date &&
      c.hourSlot === clip.hourSlot
  );
  if (existingIndex >= 0) {
    clips[existingIndex] = clip;
  } else {
    clips.push(clip);
  }
  saveClips(clips);
}

export function getClipsByGroupAndDate(groupId: string, date: string): Clip[] {
  return getClips()
    .filter((c) => c.groupId === groupId && c.date === date)
    .sort((a, b) => a.hourSlot - b.hourSlot);
}

export function getMyClipsToday(userId: string, groupId: string): Clip[] {
  const today = getTodayDate();
  return getClips().filter(
    (c) => c.userId === userId && c.groupId === groupId && c.date === today
  );
}