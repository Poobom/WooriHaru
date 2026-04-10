import { NextRequest, NextResponse } from 'next/server';
import { dynamoClient } from '@/lib/services/aws';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

const TABLE = 'wooriharu-clips';

// GET: 그룹+날짜별 클립 조회
export async function GET(request: NextRequest) {
  const groupId = request.nextUrl.searchParams.get('groupId');
  const date = request.nextUrl.searchParams.get('date');

  if (!groupId) return NextResponse.json({ error: 'groupId 필요' }, { status: 400 });

  try {
    let result;
    if (date) {
      result = await dynamoClient.send(new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: 'groupId = :gid',
        FilterExpression: '#d = :date',
        ExpressionAttributeNames: { '#d': 'date' },
        ExpressionAttributeValues: { ':gid': groupId, ':date': date },
      }));
    } else {
      result = await dynamoClient.send(new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: 'groupId = :gid',
        ExpressionAttributeValues: { ':gid': groupId },
      }));
    }
    const clips = (result.Items ?? []).sort(
      (a, b) => (a.hourSlot as number) - (b.hourSlot as number)
    );
    return NextResponse.json({ clips });
  } catch (error) {
    console.error('클립 조회 에러:', error);
    return NextResponse.json({ error: '클립 조회 실패' }, { status: 500 });
  }
}

// POST: 클립 저장
export async function POST(request: NextRequest) {
  try {
    const clip = await request.json();

    if (!clip.groupId || !clip.clipId) {
      return NextResponse.json({ error: 'groupId와 clipId 필요' }, { status: 400 });
    }

    await dynamoClient.send(new PutCommand({ TableName: TABLE, Item: clip }));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('클립 저장 에러:', error);
    return NextResponse.json({ error: '클립 저장 실패' }, { status: 500 });
  }
}
