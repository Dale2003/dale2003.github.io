const root = document.documentElement;
root.classList.add('js');
document.querySelector('#year').textContent = new Date().getFullYear();

const theme = document.querySelector('.theme');
theme.hidden = false;

function updateThemeButton() {
  const dark = root.dataset.theme === 'dark';
  theme.setAttribute('aria-pressed', dark);
  theme.title = dark ? '切换到日间模式' : '切换到夜间模式';
}

updateThemeButton();
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  updateThemeButton();
  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch {
    // Theme switching still works with storage disabled.
  }
});

const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
menu.hidden = false;

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}

menu.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  if (open) nav.querySelector('a').focus();
});
document.querySelector('.site-header').addEventListener('focusout', event => {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const navLinks = [...nav.querySelectorAll('a')];
const sections = navLinks.map(link => document.querySelector(link.hash));
function markSection() {
  const position = Math.max(110, window.innerHeight * 0.3);
  let current = sections.length - 1;
  while (current > 0 && sections[current].getBoundingClientRect().top > position) current--;
  const active = navLinks[current];
  if (active.hasAttribute('aria-current')) return;
  nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
  active.setAttribute('aria-current', 'location');
}

markSection();
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);

const more = document.querySelector('.more');
const gallery = document.querySelector('#gallery');
gallery.classList.add('collapsed');
more.hidden = false;
more.addEventListener('click', () => {
  const collapsed = gallery.classList.toggle('collapsed');
  more.setAttribute('aria-expanded', !collapsed);
  more.querySelector('span').textContent = collapsed ? '查看全部 8 张' : '收起';
});

const viewer = document.querySelector('#viewer');
const player = document.querySelector('#player');
const media = player.querySelector('.media');

// Keep ordinary links usable without dialog support or with modifier keys.
function openInDialog(selector, dialog, render) {
  if (!dialog.showModal) return;
  document.querySelectorAll(selector).forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      render(link);
      dialog.showModal();
    });
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

let photos = [];
let index = 0;

function showImage(offset) {
  index = (index + offset + photos.length) % photos.length;
  const link = photos[index];
  const image = viewer.querySelector('img');
  image.alt = link.querySelector('img').alt;
  image.src = link.href;
  viewer.querySelector('.caption span').textContent = `${index + 1} / ${photos.length}　${image.alt}`;
  viewer.querySelector('a').href = link.href;
}

openInDialog('[data-gallery] a', viewer, link => {
  photos = [...link.parentElement.querySelectorAll('a')];
  index = photos.indexOf(link);
  showImage(0);
});
viewer.querySelector('.previous').addEventListener('click', () => showImage(-1));
viewer.querySelector('.next').addEventListener('click', () => showImage(1));
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showImage(-1);
  if (event.key === 'ArrowRight') showImage(1);
});
let touchStart;
viewer.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
});
viewer.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) showImage(dx < 0 ? 1 : -1);
});

// Removing the iframe on close also stops playback and unloads the player scripts.
openInDialog('[data-video], .playlists a', player, link => {
  player.querySelector('a').href = link.href;
  const frame = document.createElement('iframe');
  frame.title = link.textContent.trim();
  frame.allow = 'autoplay; encrypted-media; fullscreen';
  if (link.id === 'qq') {
    frame.sandbox = 'allow-scripts';
    frame.srcdoc = '<!doctype html>' + document.querySelector('#qq-player').innerHTML;
  } else if (link.id === 'apple') {
    frame.src = 'https://embed.music.apple.com' + link.pathname;
  } else {
    frame.className = 'video';
    frame.src = 'https://player.bilibili.com/player.html?bvid=' + link.pathname.split('/').pop();
  }
  media.append(frame);
});
player.addEventListener('close', () => media.replaceChildren());

function loadScript(src) {
  const script = document.createElement('script');
  script.src = src;
  document.head.append(script);
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    loadScript('https://v1.hitokoto.cn/?encode=js&select=%23hitokoto');
    loadScript('https://sdk.jinrishici.com/v2/browser/jinrishici.js');
  }, { rootMargin: '250px' });
  observer.observe(document.querySelector('.quotes'));
}
