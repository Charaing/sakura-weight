/* 홈 화면 추가 안내
   휴대폰 브라우저로 열면 기기(갤럭시/아이폰)와 브라우저에 맞는 안내를 띄운다.
   홈 화면 아이콘으로 실행(standalone)하면 뜨지 않는다. 그 전까지는 방문할 때마다 다시 뜬다. */
(function () {
  'use strict';

  var ua = navigator.userAgent || '';
  var standalone =
    window.navigator.standalone === true ||
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: fullscreen)').matches ||
    matchMedia('(display-mode: minimal-ui)').matches;

  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);

  // 서비스 워커: 안드로이드 크롬 '앱 설치'를 쓸 수 있게 등록
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  if (standalone || !(isIOS || isAndroid)) return;

  var SKIP = 'sakura-install-skip';     // 이번 방문만 건너뛰기 (탭을 닫으면 사라짐)
  var DONE = 'sakura-install-done';     // 안드로이드에서 설치 완료를 감지함
  try { if (sessionStorage.getItem(SKIP)) return; } catch (e) {}

  var inApp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp|Whale\/.*Mobile.*inapp|wv\)/i.test(ua);
  var isKakao = /KAKAOTALK/i.test(ua);
  var isSamsung = /SamsungBrowser/i.test(ua);
  var isIOSSafari = isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Whale|NAVER|KAKAOTALK/i.test(ua);
  var isIOSChrome = isIOS && /CriOS/i.test(ua);
  var hasData = false;
  try { hasData = !!localStorage.getItem('sakura-weight-v2') || !!localStorage.getItem('sakura-weight-v1'); } catch (e) {}

  var url = location.href.split('#')[0];
  var deferred = null;

  /* ---------- 아이콘 ---------- */
  var I = {
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>',
    kebab: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>'
  };
  var key = function (ic, t) { return '<span class="ig-key">' + ic + (t ? '<b>' + t + '</b>' : '') + '</span>'; };

  /* ---------- 상황별 안내 ---------- */
  function content() {
    var device = isIOS ? '아이폰' : '갤럭시';
    var c = { tag: device, title: '홈 화면에 추가하고 써 주세요', lead: '앱처럼 바로 열리고, 매일 아침 기록하기 쉬워져요.', steps: [], primary: null, note: '' };

    if (localStorage.getItem(DONE) === '1') {
      c.title = '홈 화면 아이콘으로 열어 주세요';
      c.lead = '이미 추가했어요. 홈 화면의 벚꽃 체중 아이콘을 누르면 앱으로 열려요.';
      c.steps = [];
      return c;
    }

    if (inApp) {
      c.title = isIOS ? 'Safari에서 열어 주세요' : '다른 브라우저에서 열어 주세요';
      c.lead = '이 앱 안의 브라우저에서는 홈 화면에 추가할 수 없어요.';
      if (isKakao) {
        c.primary = { label: isIOS ? 'Safari로 열기' : '기본 브라우저로 열기', act: function () { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url); } };
      } else if (isAndroid) {
        c.primary = { label: 'Chrome으로 열기', act: function () { location.href = 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'; } };
      }
      c.steps = isIOS
        ? ['화면 아래나 위의 ' + key(I.more) + ' 또는 ' + key(I.share) + ' 버튼을 눌러요', '<b>Safari로 열기</b>(또는 기본 브라우저로 열기)를 눌러요', 'Safari에서 이 안내를 따라 홈 화면에 추가해요']
        : ['화면 위나 아래의 ' + key(I.kebab) + ' 버튼을 눌러요', '<b>다른 브라우저로 열기</b>를 눌러요', 'Chrome이나 삼성 인터넷에서 이 안내를 따라 추가해요'];
      return c;
    }

    if (isIOS) {
      if (!isIOSSafari && !isIOSChrome) {
        c.title = 'Safari에서 열어 주세요';
        c.lead = '아이폰에서는 Safari에서 홈 화면에 추가하는 게 가장 확실해요.';
        c.primary = { label: '주소 복사하기', act: copyUrl };
        c.steps = ['위 버튼으로 주소를 복사해요', '<b>Safari</b>를 열고 주소창에 붙여넣어요', 'Safari에서 이 안내를 따라 홈 화면에 추가해요'];
        return c;
      }
      c.steps = isIOSChrome
        ? ['주소창 오른쪽의 ' + key(I.share, '공유') + ' 버튼을 눌러요', '목록을 내려서 ' + key(I.plus, '홈 화면에 추가') + '를 눌러요', '오른쪽 위 <b>추가</b>를 눌러요']
        : ['화면 아래의 ' + key(I.share, '공유') + ' 버튼을 눌러요<small>버튼이 안 보이면 ' + key(I.more) + '을 먼저 눌러요</small>', '목록을 위로 올려서 ' + key(I.plus, '홈 화면에 추가') + '를 눌러요<small>없으면 맨 아래 <b>더 보기</b>에 있어요</small>', '오른쪽 위 <b>추가</b>를 누른 뒤, 홈 화면 아이콘으로 열어요'];
      if (hasData) {
        c.note = 'Safari에 있던 기록은 홈 화면 앱으로 자동으로 옮겨지지 않아요. 먼저 백업 파일을 저장하고, 홈 화면 앱의 설정에서 <b>백업 파일 불러오기</b>를 눌러 주세요.';
        c.secondary = { label: '기록 백업 파일 저장', act: backup };
      }
      return c;
    }

    // 안드로이드(갤럭시)
    if (isSamsung) {
      c.steps = ['화면 아래 오른쪽의 ' + key(I.menu) + ' 메뉴를 눌러요', key(I.plus, '현재 페이지 추가') + '를 눌러요', key(I.home, '홈 화면') + '을 고르고 <b>추가</b>를 눌러요'];
    } else {
      c.steps = ['주소창 오른쪽의 ' + key(I.kebab) + ' 버튼을 눌러요', key(I.plus, '홈 화면에 추가') + ' 또는 <b>앱 설치</b>를 눌러요', '<b>설치</b>(또는 추가)를 눌러요'];
    }
    if (deferred) c.primary = { label: '홈 화면에 바로 추가', act: promptInstall };
    return c;
  }

  /* ---------- 동작 ---------- */
  function promptInstall() {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function (r) {
      deferred = null;
      if (r && r.outcome === 'accepted') markDone(); else render();
    });
  }
  function markDone() { try { localStorage.setItem(DONE, '1'); } catch (e) {} render(); }
  function copyUrl() {
    var done = function () { flash('주소를 복사했어요'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
    function fallback() { var t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
  }
  function backup() {
    var raw = localStorage.getItem('sakura-weight-v2') || localStorage.getItem('sakura-weight-v1') || '{}';
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    a.download = '벚꽃체중-백업-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    flash('백업 파일을 저장했어요');
  }
  function flash(t) { var m = root.querySelector('.ig-msg'); m.textContent = t; m.classList.add('on'); setTimeout(function () { m.classList.remove('on'); }, 1800); }
  function skip() { try { sessionStorage.setItem(SKIP, '1'); } catch (e) {} root.remove(); document.documentElement.classList.remove('ig-lock'); }

  /* ---------- 화면 ---------- */
  var css = '' +
    '.ig-lock,.ig-lock body{overflow:hidden!important}' +
    '#installGuide{position:fixed;inset:0;z-index:100;display:flex;align-items:flex-end;justify-content:center;background:var(--bg,#F5F3F4);color:var(--ink,#1D191B);font-family:inherit;overflow:auto;-webkit-overflow-scrolling:touch}' +
    '#installGuide .ig-in{width:min(100%,440px);min-height:100%;display:flex;flex-direction:column;padding:calc(28px + env(safe-area-inset-top)) 22px calc(20px + env(safe-area-inset-bottom))}' +
    '#installGuide .ig-top{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:180px}' +
    '#installGuide .ig-icon{width:76px;height:76px;border-radius:19px;box-shadow:0 10px 28px rgba(201,87,122,.22);margin-bottom:18px}' +
    '#installGuide .ig-tag{display:inline-block;align-self:flex-start;font-size:12.5px;font-weight:650;color:var(--sakura-deep,#C9577A);background:var(--sakura-wash,#FBE7ED);padding:4px 10px;border-radius:999px;margin-bottom:10px}' +
    '#installGuide h2{margin:0 0 8px;font-size:25px;line-height:1.3;font-weight:750;letter-spacing:-.03em;word-break:keep-all}' +
    '#installGuide .ig-lead{margin:0;color:var(--ink-2,#6B6367);font-size:15.5px;line-height:1.55;word-break:keep-all}' +
    '#installGuide ol{list-style:none;margin:26px 0 0;padding:0;counter-reset:s}' +
    '#installGuide li{counter-increment:s;position:relative;padding:14px 14px 14px 52px;background:var(--surface,#fff);border-radius:var(--r-md,14px);font-size:15.5px;line-height:1.75;word-break:keep-all}' +
    '#installGuide li+li{margin-top:8px}' +
    '#installGuide li::before{content:counter(s);position:absolute;left:14px;top:15px;width:26px;height:26px;border-radius:50%;background:var(--sakura-deep,#C9577A);color:#fff;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center}' +
    '#installGuide li small{display:block;font-size:13px;color:var(--ink-3,#A49B9F);line-height:1.6;margin-top:2px}' +
    '#installGuide .ig-key{display:inline-flex;align-items:center;gap:4px;vertical-align:middle;background:var(--fill,#EEEBEC);border-radius:8px;padding:2px 8px;margin:0 2px;line-height:1.5}' +
    '#installGuide .ig-key svg{width:18px;height:18px;flex:none}' +
    '#installGuide .ig-key b{font-weight:650}' +
    '#installGuide .ig-note{margin:12px 0 0;padding:12px 14px;border-radius:var(--r-md,14px);background:var(--sakura-wash,#FBE7ED);font-size:13.5px;line-height:1.6;word-break:keep-all}' +
    '#installGuide .ig-btns{margin-top:22px;display:grid;gap:8px}' +
    '#installGuide .ig-btn{display:flex;align-items:center;justify-content:center;width:100%;height:54px;border:0;border-radius:var(--r-md,14px);font:inherit;font-size:16px;font-weight:650;background:var(--primary,#1D191B);color:var(--on-primary,#fff)}' +
    '#installGuide .ig-btn.soft{background:var(--fill,#EEEBEC);color:var(--ink,#1D191B)}' +
    '#installGuide .ig-btn:active{transform:scale(.985)}' +
    '#installGuide .ig-skip{margin:14px auto 0;display:block;background:none;border:0;font:inherit;font-size:13.5px;color:var(--ink-3,#A49B9F);text-decoration:underline;text-underline-offset:3px;padding:8px}' +
    '#installGuide .ig-msg{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translate(-50%,10px);background:var(--ink,#1D191B);color:var(--surface,#fff);padding:10px 16px;border-radius:999px;font-size:14px;opacity:0;transition:.25s;pointer-events:none;white-space:nowrap}' +
    '#installGuide .ig-msg.on{opacity:1;transform:translate(-50%,0)}' +
    '#installGuide .ig-point{position:fixed;left:50%;bottom:calc(6px + env(safe-area-inset-bottom));transform:translateX(-50%);color:var(--sakura-deep,#C9577A);animation:igb 1.2s ease-in-out infinite}' +
    '#installGuide .ig-point svg{width:26px;height:26px;display:block}' +
    '@keyframes igb{50%{transform:translate(-50%,6px)}}' +
    '@media (prefers-reduced-motion:reduce){#installGuide .ig-point{animation:none}}';

  var root;
  function render() {
    var c = content();
    var html = '<div class="ig-in"><div class="ig-top">' +
      '<img class="ig-icon" src="icons/icon-180.png" alt="">' +
      '<span class="ig-tag">' + c.tag + '</span>' +
      '<h2>' + c.title + '</h2><p class="ig-lead">' + c.lead + '</p></div>';
    if (c.steps.length) html += '<ol>' + c.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>';
    if (c.note) html += '<p class="ig-note">' + c.note + '</p>';
    html += '<div class="ig-btns">';
    if (c.primary) html += '<button class="ig-btn" data-a="p">' + c.primary.label + '</button>';
    if (c.secondary) html += '<button class="ig-btn soft" data-a="s">' + c.secondary.label + '</button>';
    html += '</div><button class="ig-skip" data-a="skip">이번만 브라우저로 볼게요</button></div><div class="ig-msg"></div>';
    // 아이폰 사파리: 공유 버튼이 있는 아래쪽을 가리킨다
    if (isIOSSafari && !inApp && c.steps.length) html += '<div class="ig-point" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg></div>';
    root.innerHTML = html;
    root.onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'p') c.primary.act(); else if (a === 's') c.secondary.act(); else if (a === 'skip') skip();
    };
  }

  function mount() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div');
    root.id = 'installGuide';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '홈 화면에 추가 안내');
    document.body.appendChild(root);
    document.documentElement.classList.add('ig-lock');
    render();
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e; if (root) render();
  });
  window.addEventListener('appinstalled', markDone);
  // 홈 화면 앱으로 전환되면 안내를 닫는다
  matchMedia('(display-mode: standalone)').addEventListener('change', function (m) { if (m.matches && root) { root.remove(); document.documentElement.classList.remove('ig-lock'); } });

  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
