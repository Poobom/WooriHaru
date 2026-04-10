export { auth as middleware } from '@/lib/auth/auth';

export const config = {
  // 로그인 필요한 경로들
  // /login, /api/auth, 정적 파일은 제외
  matcher: [
    '/home/:path*',
    '/groups/:path*',
    '/record/:path*',
    '/preview/:path*',
    '/timeline/:path*',
    '/summary/:path*',
    '/settings/:path*',
  ],
};