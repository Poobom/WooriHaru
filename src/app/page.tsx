import { redirect } from 'next/navigation';

export default function RootPage() {
  // TODO: 인증 상태에 따라 /login 또는 /home으로 분기
  // Phase 2에서 Cognito 연동 후 구현
  redirect('/home');
}