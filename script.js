/* ═══════════════════════════════════════════════════════════════
   포트폴리오 인터랙션 스크립트
   ◆ 스크롤 진행바 · 좌측 TOC · 등장 애니메이션 · 모바일 메뉴
   ◆ 일반적으로 손댈 필요 없음
   ═══════════════════════════════════════════════════════════════ */

const progress = document.getElementById('progress');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

/* 스크립트가 직접 만드는 짧은 문구 (스크린리더용 버튼 이름) */
const UI = {
  en: { openMenu: 'Open menu', closeMenu: 'Close menu', copied: 'Copied' },
  ko: { openMenu: '메뉴 열기', closeMenu: '메뉴 닫기', copied: '복사됨' },
};
let lang = 'en';

/* 모바일 햄버거 메뉴 */
function setMenu(open){
  navLinks.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? UI[lang].closeMenu : UI[lang].openMenu);
}
navToggle.addEventListener('click', () => {
  setMenu(!navLinks.classList.contains('open'));
});
navLinks.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => setMenu(false));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navLinks.classList.contains('open')){
    setMenu(false);
    navToggle.focus();
  }
});

/* ─────────────── 언어 전환 (EN ↔ KO)
   본문 글자는 index.html 에 두 벌(data-lang="en"/"ko")로 들어 있고, 숨김은 styles.css 담당.
   여기서는 ① <html lang> 바꾸기 ② 속성(alt, aria-label)과 탭 제목 바꾸기 ③ 선택 기억하기만 한다.
   ※ 주소 끝에 ?lang=ko 를 붙이면 한국어로 바로 열린다 (링크 공유용) */
const LANG_ATTRS = ['aria-label', 'alt'];
const titleEl = document.querySelector('title');
const titleEn = titleEl.textContent;

// 현재 언어에 맞는 속성 값 — 영어 원문은 처음 바꿀 때 data-en-* 에 보관해 둔다
function attrFor(el, attr){
  if (lang === 'ko' && el.hasAttribute('data-ko-' + attr)) return el.getAttribute('data-ko-' + attr);
  return el.hasAttribute('data-en-' + attr) ? el.getAttribute('data-en-' + attr) : el.getAttribute(attr);
}

function setLang(next, remember){
  lang = next === 'ko' ? 'ko' : 'en';
  document.documentElement.lang = lang;
  LANG_ATTRS.forEach(attr => {
    document.querySelectorAll('[data-ko-' + attr + ']').forEach(el => {
      if (!el.hasAttribute('data-en-' + attr)) el.setAttribute('data-en-' + attr, el.getAttribute(attr) || '');
      if (el.classList.contains('copied')) return;   // "복사됨" 표시 중이면 끝날 때 알아서 바뀐다
      el.setAttribute(attr, attrFor(el, attr));
    });
  });
  document.title = lang === 'ko' ? (titleEl.dataset.ko || titleEn) : titleEn;
  setMenu(navLinks.classList.contains('open'));      // 햄버거 버튼 이름도 새 언어로
  if (remember){
    try { localStorage.setItem('lang', lang); } catch {}   // 사생활 보호 모드 등에선 저장 안 돼도 무방
  }
}

document.getElementById('langToggle').addEventListener('click', () => {
  setLang(lang === 'ko' ? 'en' : 'ko', true);
});

(function initLang(){
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch {}
  const fromUrl = new URLSearchParams(location.search).get('lang');
  setLang(fromUrl || saved || 'en', false);
})();

/* 상단 스크롤 진행바.
   좌측 TOC 와 상단 nav 는 둘 다 항상 노출 — 숨김/등장 처리는 여기 없다.
   (TOC 는 예전엔 40% 스크롤해야 나타났지만, 첫 화면부터 보이도록 바꿨다.
    등장 효과는 styles.css 의 @keyframes tocIn 이 담당) */
window.addEventListener('scroll', () => {
  const h = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = (window.scrollY / h * 100) + '%';
});

/* TOC active section highlight */
const tocLinks = document.querySelectorAll('.toc a[data-target]');
const tocSections = Array.from(tocLinks)
  .map(a => document.getElementById(a.dataset.target))
  .filter(Boolean);
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting){
      tocLinks.forEach(a => a.classList.toggle(
        'active', a.dataset.target === e.target.id
      ));
    }
  });
}, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
tocSections.forEach(s => sectionObserver.observe(s));

/* 타임라인의 재직 중 총 기간 — data-since("연-월")부터 이번 달까지, 시작한 달과 이번 달을 모두 포함.
   두 언어 모두 영어로 표시한다 (예: 1 year 6 months). 0인 단위는 빼고, 1일 때는 s 를 붙이지 않는다 */
document.querySelectorAll('[data-since]').forEach(el => {
  const [year, month] = el.dataset.since.split('-').map(Number);
  const now = new Date();
  const total = (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month) + 1;
  el.textContent = [[Math.floor(total / 12), 'year'], [total % 12, 'month']]
    .filter(([n]) => n > 0)
    .map(([n, unit]) => n + ' ' + unit + (n === 1 ? '' : 's'))
    .join(' ');
});

/* 정확도 막대 채우기 — data-pct 값을 CSS 너비로 옮기면 트랜지션이 돈다 */
function fillBars(root){
  root.querySelectorAll('.acc-fill').forEach(el => {
    el.style.width = el.dataset.pct + '%';
  });
}

/* Reveal on scroll */
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      // 접힌 아코디언 안의 막대는 여기서 건너뛴다 — 지금 채우면
      // 나중에 펼쳤을 때 이미 다 차 있어서 애니메이션이 보이지 않는다
      e.target.querySelectorAll('.acc-fill').forEach(el => {
        if (el.closest('.exp-panel')) return;
        el.style.width = el.dataset.pct + '%';
      });
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* Experience 아코디언 — 처음엔 제목 줄만, 누르면 상세 내용이 펼쳐진다.
   여러 개를 동시에 펼쳐 둘 수 있다 (경력끼리 비교하기 편하도록) */
document.querySelectorAll('.exp-head').forEach(btn => {
  btn.addEventListener('click', () => {
    const card = btn.closest('.exp');
    const open = !card.classList.contains('open');
    card.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open) fillBars(card);
  });
});

/* 연락처 복사 버튼 — 복사할 값은 화면 글자가 아니라 button 의 data-copy 속성에서 읽는다
   (LINKEDIN 은 화면엔 아이디만 보이지만 복사되는 건 전체 주소) */
function copyText(text){
  // 표준 API 는 https 나 localhost 에서만 동작한다.
  // index.html 을 파일로 바로 열면(file://) 없으므로 아래 예전 방식으로 넘어간다.
  if (navigator.clipboard && window.isSecureContext){
    return navigator.clipboard.writeText(text).then(() => true, () => false);
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    // 화면 밖으로 보내면 iOS 가 복사를 거부하므로, 보이는 자리에 두되 투명하게 만든다
    ta.style.cssText = 'position:fixed;top:50%;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');   // 폐기 예정 API 지만 file:// 에서는 이것뿐
    document.body.removeChild(ta);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

document.querySelectorAll('.copy-btn').forEach(btn => {
  let timer;
  btn.addEventListener('click', () => {
    copyText(btn.dataset.copy).then(ok => {
      if (!ok) return;
      btn.classList.add('copied');
      btn.setAttribute('aria-label', UI[lang].copied);
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove('copied');
        // 원래 이름은 attrFor 로 다시 계산 — 연타해도 "Copied" 가 굳지 않고, 그새 언어를 바꿔도 맞는 말로 돌아간다
        btn.setAttribute('aria-label', attrFor(btn, 'aria-label'));
      }, 1600);
    });
  });
});
