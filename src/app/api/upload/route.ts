import { NextRequest, NextResponse } from 'next/server';
import { s3Client, S3_BUCKET } from '@/lib/services/aws';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { GetObjectCommand } from '@aws-sdk/client-s3';

// POST: 영상 업로드용 Presigned URL 발급
// Presigned URL = "이 주소로 파일을 보내면 S3에 저장해줄게"라는 임시 허가증
export async function POST(request: NextRequest) {
  try {
    const { userId, groupId, date, hourSlot, fileType } = await request.json();

    if (!userId || !groupId || !date || hourSlot === undefined) {
      return NextResponse.json({ error: '필수 정보 누락' }, { status: 400 });
    }

    const key = `clips/${userId}/${date}/${hourSlot}.webm`;

    // 업로드용 Presigned URL (5분 유효)
    const uploadUrl = await getSignedUrl(
      s3Client,
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        ContentType: fileType || 'video/webm',
      }),
      { expiresIn: 300 }
    );

    // 다운로드용 Presigned URL (24시간 유효)
    const downloadUrl = await getSignedUrl(
      s3Client,
      new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      }),
      { expiresIn: 86400 }
    );

    return NextResponse.json({ uploadUrl, downloadUrl, key });
  } catch (error) {
    console.error('업로드 URL 생성 에러:', error);
    return NextResponse.json({ error: 'URL 생성 실패' }, { status: 500 });
  }
}
