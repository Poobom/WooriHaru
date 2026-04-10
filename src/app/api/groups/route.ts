import { NextRequest, NextResponse } from 'next/server';
import { dynamoClient } from '@/lib/services/aws';
import { PutCommand, QueryCommand, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { INVITE_CODE_CHARS, INVITE_CODE_LENGTH, MAX_GROUP_MEMBERS } from '@/lib/utils/constants';

const TABLE = 'wooriharu-groups';

function generateInviteCode(): string {
  return Array.from({ length: INVITE_CODE_LENGTH }, () =>
    INVITE_CODE_CHARS[Math.floor(Math.random() * INVITE_CODE_CHARS.length)]
  ).join('');
}

// GET: 내 그룹 목록 조회
export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId');
  if (!userId) return NextResponse.json({ error: 'userId 필요' }, { status: 400 });

  try {
    const result = await dynamoClient.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'contains(memberIds, :uid)',
      ExpressionAttributeValues: { ':uid': userId },
    }));
    return NextResponse.json({ groups: result.Items ?? [] });
  } catch (error) {
    console.error('그룹 조회 에러:', error);
    return NextResponse.json({ error: '그룹 조회 실패' }, { status: 500 });
  }
}

// POST: 그룹 생성 / 참여
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { action } = body;

  if (action === 'create') {
    const { name, userId } = body;
    if (!name || !userId) return NextResponse.json({ error: '이름과 userId 필요' }, { status: 400 });

    const group = {
      groupId: crypto.randomUUID(),
      name,
      inviteCode: generateInviteCode(),
      createdBy: userId,
      memberIds: [userId],
      memberCount: 1,
      createdAt: new Date().toISOString(),
    };

    await dynamoClient.send(new PutCommand({ TableName: TABLE, Item: group }));
    return NextResponse.json({ group });
  }

  if (action === 'join') {
    const { inviteCode, userId } = body;
    if (!inviteCode || !userId) return NextResponse.json({ error: '코드와 userId 필요' }, { status: 400 });

    // 초대 코드로 그룹 찾기
    const result = await dynamoClient.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'inviteCode = :code',
      ExpressionAttributeValues: { ':code': inviteCode.toUpperCase() },
    }));

    const group = result.Items?.[0];
    if (!group) return NextResponse.json({ error: '존재하지 않는 초대 코드예요' }, { status: 404 });
    if (group.memberIds.length >= MAX_GROUP_MEMBERS) {
      return NextResponse.json({ error: '그룹이 꽉 찼어요 (최대 8명)' }, { status: 400 });
    }
    if (group.memberIds.includes(userId)) {
      return NextResponse.json({ group }); // 이미 멤버
    }

    // 멤버 추가
    const newMemberIds = [...group.memberIds, userId];
    await dynamoClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { groupId: group.groupId },
      UpdateExpression: 'SET memberIds = :members, memberCount = :count',
      ExpressionAttributeValues: {
        ':members': newMemberIds,
        ':count': newMemberIds.length,
      },
    }));

    return NextResponse.json({ group: { ...group, memberIds: newMemberIds, memberCount: newMemberIds.length } });
  }

  return NextResponse.json({ error: '알 수 없는 action' }, { status: 400 });
}
