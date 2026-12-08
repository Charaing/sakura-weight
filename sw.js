/* 홈 화면 설치용 최소 서비스 워커. 캐시는 하지 않고 네트워크 요청을 그대로 보낸다. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
