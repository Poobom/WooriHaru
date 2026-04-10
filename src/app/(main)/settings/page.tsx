'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import {
  requestNotificationPermission,
  getNotificationPermission,
  startHourlyNotifications,
  stopHourlyNotifications,
} from '@/lib/services/notification';
import {
  DEFAULT_NOTIFICATION_START_HOUR,
  DEFAULT_NOTIFICATION_END_HOUR,
} from '@/lib/utils/constants';

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const [notifPermission, setNotifPermission] = useState('default');
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [startHour, setStartHour] = useState(DEFAULT_NOTIFICATION_START_HOUR);
  const [endHour, setEndHour] = useState(DEFAULT_NOTIFICATION_END_HOUR);

  useEffect(() => {
    setNotifPermission(getNotificationPermission());
    const saved = localStorage.getItem('wooriharu_notif_enabled');
    if (saved === 'true') {
      setNotifEnabled(true);
    }
  }, []);

  const handleToggleNotification = async () => {
    if (!notifEnabled) {
      const granted = await requestNotificationPermission();
      if (granted) {
        setNotifPermission('granted');
        setNotifEnabled(true);
        localStorage.setItem('wooriharu_notif_enabled', 'true');
        startHourlyNotifications(startHour, endHour);
      } else {
        setNotifPermission(getNotificationPermission());
        alert('알림 권한이 거부되었어요. 브라우저 설정에서 허용해주세요.');
      }
    } else {
      setNotifEnabled(false);
      localStorage.setItem('wooriharu_notif_enabled', 'false');
      stopHourlyNotifications();
    }
  };

  const effectiveEndLabel = endHour === 0 ? '자정' : `${endHour}시`;

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-6 text-xl font-bold text-gray-900">설정</h1>

      <div className="space-y-2">
        {/* 알림 설정 */}
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">알림</h2>

          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-900">매시간 알림</p>
              <p className="text-xs text-gray-400">
                {notifPermission === 'unsupported'
                  ? '이 브라우저는 알림을 지원하지 않아요'
                  : notifPermission === 'denied'
                    ? '브라우저 설정에서 알림을 허용해주세요'
                    : `오전 ${startHour}시 ~ ${effectiveEndLabel}`}
              </p>
            </div>
            <button
              onClick={handleToggleNotification}
              disabled={notifPermission === 'unsupported'}
              className={`relative h-7 w-12 rounded-full transition-colors ${
                notifEnabled ? 'bg-primary-500' : 'bg-gray-300'
              } disabled:opacity-50`}
            >
              <span
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                  notifEnabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {notifEnabled && (
            <div className="space-y-2 border-t border-gray-100 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">시작 시간</span>
                <select
                  value={startHour}
                  onChange={(e) => {
                    const v = parseInt(e.target.value);
                    setStartHour(v);
                    startHourlyNotifications(v, endHour);
                  }}
                  className="rounded-lg border border-gray-200 px-2 py-1 text-xs"
                >
                  {Array.from({ length: 16 }, (_, i) => i + 6).map((h) => (
                    <option key={h} value={h}>{h}시</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">종료 시간</span>
                <select
                  value={endHour}
                  onChange={(e) => {
                    const v = parseInt(e.target.value);
                    setEndHour(v);
                    startHourlyNotifications(startHour, v);
                  }}
                  className="rounded-lg border border-gray-200 px-2 py-1 text-xs"
                >
                  <option value={0}>자정</option>
                  {Array.from({ length: 8 }, (_, i) => i + 17).map((h) => (
                    <option key={h} value={h}>{h}시</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* 계정 */}
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">계정</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-900">이름</p>
              <p className="text-sm text-gray-500">{user?.name ?? '-'}</p>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-900">이메일</p>
              <p className="text-sm text-gray-500">{user?.email ?? '-'}</p>
            </div>
          </div>
        </div>

        {/* 로그아웃 */}
        <button
          onClick={signOut}
          className="w-full rounded-xl bg-white p-4 text-center text-sm font-medium text-error shadow-sm active:bg-gray-50"
        >
          로그아웃
        </button>
      </div>
    </div>
  );
}