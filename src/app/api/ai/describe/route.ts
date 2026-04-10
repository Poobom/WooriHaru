import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { imageBase64, hourSlot } = await request.json();

    if (!imageBase64) {
      return NextResponse.json({ error: '이미지가 필요해요' }, { status: 400 });
    }

    // 시간대에 맞는 맥락 생성
    // hourSlot은 클라이언트에서 보내주므로 항상 KST 기준
    // fallback은 서버 시간이 UTC일 수 있으므로 KST 변환
    const hour = hourSlot ?? new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' })).getHours();
    let timeContext = '';
    if (hour >= 6 && hour < 9) timeContext = '아침 시간이야 (출근, 등교, 모닝루틴 등)';
    else if (hour >= 9 && hour < 11) timeContext = '오전이야 (공부, 업무, 카페 등)';
    else if (hour >= 11 && hour < 14) timeContext = '점심시간이야 (점심 식사, 낮 활동 등)';
    else if (hour >= 14 && hour < 17) timeContext = '오후야 (업무, 수업, 카페, 낮잠 등)';
    else if (hour >= 17 && hour < 19) timeContext = '저녁 무렵이야 (퇴근, 하교, 저녁 준비 등)';
    else if (hour >= 19 && hour < 21) timeContext = '저녁 시간이야 (저녁 식사, 운동, 약속 등)';
    else if (hour >= 21) timeContext = '밤이야 (집, 야식, 휴식, 공부 등)';
    else timeContext = '새벽이야 (늦은 밤, 올빼미 타임 등)';

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json({ error: 'API 키가 설정되지 않았어요' }, { status: 500 });
    }

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 100,
      system: `너는 20대 한국인 친구야. 친구한테 카톡 보내듯이 짧고 가볍게 말해.
규칙:
- 15자 이내
- 이모지 하나를 끝에 넣어
- 객관적으로 묘사하지 마 ("~하고 있습니다", "~이 보입니다" 금지)
- 친구한테 "나 지금 이러고 있어~" 하는 느낌으로
- 지금 시간대를 반영해서 적절한 표현을 써 (아침이면 "아침", 점심이면 "점심", 저녁이면 "저녁" 등)
- 설명만 출력해, 다른 말 하지 마`,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/jpeg',
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: `지금은 ${hour}시이고, ${timeContext}.
이 사진을 보고 한 줄 설명을 만들어줘.

예시:
- (아침) 책상 위 노트북 → "아침부터 열공 모드 🔥"
- (점심) 음식 사진 → "점심 맛집 발견 🍜"
- (저녁) 음식 사진 → "저녁 든든하게 🍖"
- (오후) 카페 음료 → "오후의 당충전 ☕"
- (밤) 침대 → "오늘도 고생했다 🛏️"
- (아침) 길거리 → "출근길 화이팅 🚶"
- (저녁) 길거리 → "퇴근길 신난다 🌆"`,
            },
          ],
        },
      ],
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    const description = textBlock ? textBlock.text.trim() : '';

    return NextResponse.json({ description });
  } catch (error) {
    console.error('AI describe error:', error);
    return NextResponse.json({ error: 'AI 설명 생성에 실패했어요' }, { status: 500 });
  }
}