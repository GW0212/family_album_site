const CONFIG = {
  defaultBranch: 'main',
  excludeRootFolders: new Set([
    '.github',
    'node_modules',
    'assets',
    'css',
    'js',
    'images',
    'img',
    'scripts',
    'styles',
    'vendor'
  ]),
  excludeRootFiles: new Set([
    'index.html',
    'script.js',
    'styles.css',
    'readme.md',
    'favicon.svg',
    'favicon.png',
    '.nojekyll',
    'cname'
  ])
};

const elements = {
  albumMenu: document.getElementById('albumMenu'),
  albumTitle: document.getElementById('albumTitle'),
  albumMeta: document.getElementById('albumMeta'),
  gallery: document.getElementById('gallery'),
  statusCard: document.getElementById('statusCard'),
  refreshBtn: document.getElementById('refreshBtn'),
  lightbox: document.getElementById('lightbox'),
  lightboxImage: document.getElementById('lightboxImage'),
  lightboxCaption: document.getElementById('lightboxCaption'),
  closeLightbox: document.getElementById('closeLightbox'),
  photoCardTemplate: document.getElementById('photoCardTemplate'),
  menuToggle: document.getElementById('menuToggle'),
  sidebarDrawer: document.getElementById('sidebarDrawer'),
  drawerBackdrop: document.getElementById('drawerBackdrop'),
};

let appState = {
  owner: '',
  repo: '',
  branch: CONFIG.defaultBranch,
  albums: [],
  activeAlbumPath: '',
  isDrawerOpen: false,
};

function detectRepoInfo() {
  const hostname = window.location.hostname;
  const pathname = window.location.pathname.split('/').filter(Boolean);

  if (hostname.endsWith('github.io')) {
    const owner = hostname.split('.')[0];
    const repo = pathname[0] || `${owner}.github.io`;
    return { owner, repo };
  }

  const repoMeta = document.querySelector('meta[name="github-repo"]')?.content || '';
  if (repoMeta.includes('/')) {
    const [owner, repo] = repoMeta.split('/');
    return { owner, repo };
  }

  throw new Error('저장소 정보를 자동으로 찾지 못했습니다. GitHub Pages 도메인에서 열어주세요.');
}

function buildApiUrl(path = '') {
  const cleanPath = path.replace(/^\/+/, '');
  return `https://api.github.com/repos/${appState.owner}/${appState.repo}/contents/${cleanPath}?ref=${encodeURIComponent(appState.branch)}`;
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json' }
  });

  if (!response.ok) {
    throw new Error(`GitHub API 요청 실패 (${response.status})`);
  }

  return response.json();
}

function isImageFile(name = '') {
  return /\.(jpg|jpeg|png|gif|webp|bmp|avif|svg)$/i.test(name);
}

function setStatus(message, isError = false) {
  elements.statusCard.classList.remove('hidden');
  elements.statusCard.innerHTML = `
    <div class="${isError ? 'status__icon' : 'loader'}">${isError ? '!' : ''}</div>
    <p>${message.replaceAll('\n', '<br>')}</p>
  `;
}

function hideStatus() {
  elements.statusCard.classList.add('hidden');
}

function escapeHtml(text = '') {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function setDrawer(open) {
  appState.isDrawerOpen = open;
  document.body.classList.toggle('drawer-open', open);
  elements.sidebarDrawer.setAttribute('aria-hidden', String(!open));
  elements.menuToggle.setAttribute('aria-expanded', String(open));
  elements.drawerBackdrop.hidden = !open;
}

function renderAlbumMenu() {
  elements.albumMenu.innerHTML = '';

  if (!appState.albums.length) {
    elements.albumMenu.innerHTML = '<p class="empty-copy">표시할 앨범 폴더가 없습니다.</p>';
    return;
  }

  appState.albums.forEach(album => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `album-menu__btn${album.path === appState.activeAlbumPath ? ' is-active' : ''}`;
    button.innerHTML = `
      <span class="album-menu__name">${escapeHtml(album.name)}</span>
      <span class="album-menu__count">사진 ${album.images.length}장</span>
    `;
    button.addEventListener('click', () => {
      appState.activeAlbumPath = album.path;
      renderAlbumMenu();
      renderActiveAlbum();
      setDrawer(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    elements.albumMenu.appendChild(button);
  });
}

function renderActiveAlbum() {
  const album = appState.albums.find(item => item.path === appState.activeAlbumPath) || appState.albums[0];

  if (!album) {
    elements.albumTitle.textContent = '앨범이 없습니다';
    elements.albumMeta.textContent = '저장소 루트에 이미지가 들어 있는 폴더를 추가해 주세요.';
    elements.gallery.innerHTML = '';
    setStatus('저장소 루트에 이미지가 들어 있는 폴더가 없습니다.', true);
    return;
  }

  appState.activeAlbumPath = album.path;
  elements.albumTitle.textContent = album.name;
  elements.albumMeta.textContent = `${album.images.length}장의 사진 · 폴더 경로: ${album.path}`;
  elements.gallery.innerHTML = '';

  if (!album.images.length) {
    setStatus('이 폴더 안에는 표시할 이미지가 없습니다.', true);
    return;
  }

  hideStatus();

  album.images.forEach(image => {
    const node = elements.photoCardTemplate.content.firstElementChild.cloneNode(true);
    const button = node.querySelector('.photo-card__button');
    const img = node.querySelector('.photo-card__image');
    const title = node.querySelector('.photo-card__title');

    img.src = image.download_url;
    img.alt = image.name;
    title.textContent = image.name;

    if (/\.png$/i.test(image.name)) {
      node.classList.add('is-transparent');
    }

    button.addEventListener('click', () => openLightbox(image.download_url, image.name));
    elements.gallery.appendChild(node);
  });
}

function openLightbox(src, caption) {
  elements.lightboxImage.src = src;
  elements.lightboxCaption.textContent = caption;
  elements.lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  elements.lightbox.hidden = true;
  elements.lightboxImage.src = '';
  elements.lightboxCaption.textContent = '';
  document.body.style.overflow = '';
}

function shouldIgnoreRootItem(item) {
  const normalizedName = (item.name || '').toLowerCase();
  if (item.type === 'file') return CONFIG.excludeRootFiles.has(normalizedName);
  if (item.type === 'dir') return CONFIG.excludeRootFolders.has(normalizedName) || normalizedName.startsWith('.');
  return true;
}

async function loadAlbums() {
  try {
    setStatus('앨범 데이터를 불러오는 중입니다.');
    elements.gallery.innerHTML = '';

    const { owner, repo } = detectRepoInfo();
    appState.owner = owner;
    appState.repo = repo;

    const rootItems = await fetchJson(buildApiUrl(''));
    const folders = Array.isArray(rootItems)
      ? rootItems.filter(item => item.type === 'dir' && !shouldIgnoreRootItem(item))
      : [];

    const albumResults = await Promise.all(
      folders.map(async folder => {
        const items = await fetchJson(buildApiUrl(folder.path));
        const images = Array.isArray(items)
          ? items.filter(file => file.type === 'file' && isImageFile(file.name))
          : [];
        return {
          name: folder.name,
          path: folder.path,
          images,
        };
      })
    );

    appState.albums = albumResults
      .filter(album => album.images.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'));

    appState.activeAlbumPath = appState.albums[0]?.path || '';

    renderAlbumMenu();
    renderActiveAlbum();
  } catch (error) {
    console.error(error);
    elements.albumTitle.textContent = '불러오기에 실패했습니다';
    elements.albumMeta.textContent = '저장소 구조 또는 공개 설정을 확인해 주세요.';
    elements.albumMenu.innerHTML = '';
    elements.gallery.innerHTML = '';
    setStatus(
      `${error.message}\n\n확인할 것:\n1) 저장소가 공개(public) 상태인지\n2) 저장소 루트에 폴더가 있는지\n3) 각 폴더 안에 이미지 파일이 있는지`,
      true
    );
  }
}

elements.refreshBtn.addEventListener('click', loadAlbums);
elements.closeLightbox.addEventListener('click', closeLightbox);
elements.menuToggle.addEventListener('click', () => setDrawer(!appState.isDrawerOpen));
elements.drawerBackdrop.addEventListener('click', () => setDrawer(false));
elements.lightbox.addEventListener('click', (event) => {
  if (event.target === elements.lightbox) closeLightbox();
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !elements.lightbox.hidden) closeLightbox();
  if (event.key === 'Escape' && appState.isDrawerOpen) setDrawer(false);
});

setDrawer(false);
loadAlbums();
