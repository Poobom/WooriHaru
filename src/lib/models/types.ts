// Firestore / DynamoDB 데이터 모델 타입 정의

export interface User {
  uid: string;
  displayName: string;
  photoUrl: string | null;
  email: string;
  fcmToken: string | null;
  notificationStartHour: number; // 기본 8
  notificationEndHour: number;   // 기본 0 (자정)
  groupIds: string[];
  currentStreak: number;
  createdAt: string; // ISO string
}

export interface Group {
  groupId: string;
  name: string;
  inviteCode: string; // 6자리
  createdBy: string;  // uid
  memberIds: string[];
  memberCount: number;
  createdAt: string;
}

export interface Clip {
  clipId: string;
  userId: string;
  groupId: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  description: string | null;
  aiGenerated: boolean | null; // null=설명없음, true=AI채택, false=직접작성
  hourSlot: number;            // 0-23
  date: string;                // "YYYY-MM-DD"
  durationMs: number;
  createdAt: string;
}

export interface DailySummary {
  groupId: string;
  date: string;
  summary: string;     // AI 생성 텍스트
  clipCount: number;
  memberCount: number;
  createdAt: string;
}