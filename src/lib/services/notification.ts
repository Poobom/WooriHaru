// 브라우저 알림 서비스
// 매시간 정각에 "지금 기록하세요!" 알림을 보냄
// TODO: AWS EventBridge + Lambda + Web Push로 교체 예정

let hourlyInterval: ReturnType<typeof setInterval> | null = null;
let hourlyTimeout: ReturnType<typeof setTimeout> | null = null;

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;

  const result = await Notification.requestPermission();
  return result === 'granted';
}

export function getNotificationPermission(): string {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function sendLocalNotification(title: string, body: string) {
  if (Notification.permission !== 'granted') return;
  new Notification(title, {
    body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
  });
}

// 매시간 정각에 알림을 보내는 타이머 시작
export function startHourlyNotifications(startHour: number, endHour: number) {
  stopHourlyNotifications();

  const checkAndNotify = () => {
    const now = new Date();
    const currentHour = now.getHours();
    const effectiveEnd = endHour === 0 ? 24 : endHour;

    if (currentHour >= startHour && currentHour < effectiveEnd) {
      sendLocalNotification(
        '우리하루 📹',
        `${currentHour}시의 순간을 기록해보세요!`
      );
    }
  };

  // 다음 정각까지 남은 시간 계산
  const now = new Date();
  const msUntilNextHour =
    (60 - now.getMinutes()) * 60 * 1000 -
    now.getSeconds() * 1000 -
    now.getMilliseconds();

  hourlyTimeout = setTimeout(() => {
    checkAndNotify();
    hourlyInterval = setInterval(checkAndNotify, 60 * 60 * 1000);
  }, msUntilNextHour);
}

export function stopHourlyNotifications() {
  if (hourlyInterval) {
    clearInterval(hourlyInterval);
    hourlyInterval = null;
  }
  if (hourlyTimeout) {
    clearTimeout(hourlyTimeout);
    hourlyTimeout = null;
  }
}