import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { clips } = await request.json();

    if (!clips || clips.length === 0) {
      return NextResponse.json({ error: '클립 데이터가 필요해요' }, { status: 400 });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json({ error: 'API 키가 설정되지 않았어요' }, { status: 500 });
    }

    // 클립 데이터를 텍스트로 변환
    const clipDescriptions = clips
      .map((clip: { hourSlot: number; userId: string; description: string | null }) =>
        `${clip.hourSlot}시 ${clip.userId.slice(0, 4)}: ${clip.description ?? '(설명 없음)'}`
      )
      .join('\n');

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: `다음은 친구 그룹의 하루 기록입니다. 따뜻하고 친근한 톤으로 3-4문장으로 하루를 요약해주세요. 이모지를 적절히 넣어주세요.

${clipDescriptions}`,
        },
      ],
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    const summary = textBlock ? textBlock.text.trim() : '';

    return NextResponse.json({ summary });
  } catch (error) {
    console.error('AI summary error:', error);
    return NextResponse.json({ error: 'AI 요약 생성에 실패했어요' }, { status: 500 });
  }
}