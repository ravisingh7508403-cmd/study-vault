(() => {
  'use strict';

  function loadLocalStatuses() {
    try {
      return JSON.parse(localStorage.getItem('sv_local_statuses') || '{}');
    } catch {
      return {};
    }
  }

  function loadAiHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem('sv_ai_history_v2') || '[]');
      return Array.isArray(saved) ? saved.slice(-40) : [];
    } catch {
      return [];
    }
  }

  function saveAiHistory() {
    try {
      localStorage.setItem('sv_ai_history_v2', JSON.stringify(state.aiHistory.slice(-40)));
    } catch {
      // Ignore storage quota errors
    }
  }

  const state = {
    isAdmin: false,
    student: null,
    settings: {
      site_title: 'StudyVolet',
      site_tagline: 'Free Student Library',
      announcement: '',
      allow_downloads: true
    },
    subjects: [],
    teachers: [],
    liveSessions: [],
    videos: [],
    materials: [],
    adminOverview: null,
    stats: { total: 0, pinned: 0, to_read: 0, revised: 0, teacher_count: 0, live_now_count: 0, video_count: 0 },
    view: 'home',
    goal: localStorage.getItem('sv_goal') || 'all',
    activeBatchStream: null,
    batchTab: 'lectures',
    doubtsTab: 'ai-teacher',
    dppQuestions: [],
    dppCurrentIdx: 0,
    dppAnswers: {},
    dppSubmitted: null,
    dppStartTs: 0,
    dppStats: { totalAttempts: 0, totalSolved: 0, totalCorrect: 0, avgAccuracy: 0 },
    videoCatFilter: 'all',
    videoLangFilter: 'all',
    videoBranchFilter: 'all',
    videoDurationFilter: 'all',
    videoTeacherFilter: 'all',
    bpharmSemFilter: 'all',
    batchSemFilter: 'all',
    teacherSectionFilter: 'all',
    teacherLangFilter: 'all',
    chatRoom: 'medical',
    chatPollTimer: null,
    aiHistory: loadAiHistory(),
    aiMode: 'auto',
    aiQuizContext: null,
    aiSuggestionsLoadedFor: null,
    myTicketCodes: JSON.parse(localStorage.getItem('sv_my_tickets') || '[]'),
    typeFilter: 'all',
    statusFilter: 'all',
    searchQuery: '',
    listView: localStorage.getItem('sv_list_view') === '1',
    darkMode: localStorage.getItem('sv_dark_mode') !== '0',
    readerTheme: localStorage.getItem('sv_reader_theme') || 'light',
    readerFont: localStorage.getItem('sv_reader_font') || 'sans',
    readerFontSize: Number(localStorage.getItem('sv_reader_size') || 17),
    localStatuses: loadLocalStatuses(),
    activeMaterial: null
  };

  const SECTION_META = {
    medical: { label: '🩺 Medical (MBBS)', title: '🩺 Medical Science Marathons & Lectures' },
    bpharm: { label: '💊 B.Pharm (All 4 Years)', title: '💊 B.Pharm (Sem 1–8) • 1–2 Hr Classes & Marathons' },
    'merchant-navy': { label: '⚓ Merchant Navy', title: '⚓ Merchant Navy (IMU CET, Sponsorship & GP Rating) • 1–3 Hr Classes & Marathons' },
    coding: { label: '💻 Coding & Programming', title: '💻 Coding & Programming (Python, Java, C++, C#, C, JS, SQL & DSA)' },
    neet: { label: '🧬 NEET UG', title: '🧬 NEET UG Free Classes & Marathons' },
    jee: { label: '⚙️ JEE (Mains & Adv)', title: '⚙️ JEE Main & Advanced Free Lectures' },
    boards: { label: '🏫 Boards (9–12)', title: '🏫 Board Classes (Class 9–12)' },
    arts: { label: '🎨 Arts & Humanities', title: '🎨 Arts & Humanities (Class 11–12 / BA / CUET)' },
    class1to8: { label: '🎒 Class 1 to 8', title: '🎒 Class 1 to 8 School Foundation' },
    ssc: { label: '🏛️ SSC Exams', title: '🏛️ SSC (CGL / CHSL / MTS / GD) Free Prep' },
    uppp: { label: '👮 UP Police (UPPP)', title: '👮 UP Police (Constable & SI) Free Prep' },
    railway: { label: '🚆 Railway NTPC', title: '🚆 Railway (NTPC / Group D / ALP) Free Prep' },
    general: { label: '📖 General', title: '📖 General Study Materials' }
  };

  const STREAM_LIST = [
    { id: 'medical', icon: '🩺', name: 'Medical (MBBS)', desc: 'Anatomy, Physiology, Pathology & Clinicals' },
    { id: 'bpharm', icon: '💊', name: 'B.Pharm (All 4 Years)', desc: 'Sem 1–8 PCI Subjects & GPAT' },
    { id: 'merchant-navy', icon: '⚓', name: 'Merchant Navy', desc: 'IMU CET, DNS Sponsorship & GP Rating' },
    { id: 'coding', icon: '💻', name: 'Coding & Programming', desc: 'Python, Java, C++, C#, C, JS, SQL & DSA' },
    { id: 'neet', icon: '🧬', name: 'NEET UG', desc: 'Physics, Chemistry & NCERT Biology' },
    { id: 'jee', icon: '⚙️', name: 'JEE (Mains & Adv)', desc: 'IIT-JEE Physics, Chemistry & Maths' },
    { id: 'boards', icon: '🏫', name: 'Boards (Class 9–12)', desc: 'CBSE & State Board All Subjects' },
    { id: 'arts', icon: '🎨', name: 'Arts & Humanities', desc: 'History, Pol Sci, Geography, BA & CUET' },
    { id: 'class1to8', icon: '🎒', name: 'Class 1 to 8', desc: 'Primary & Middle School NCERT' },
    { id: 'ssc', icon: '🏛️', name: 'SSC Exams', desc: 'CGL, CHSL, MTS, GD & CPO' },
    { id: 'uppp', icon: '👮', name: 'UP Police (UPPP)', desc: 'Constable, UPSI, Hindi & UP GK' },
    { id: 'railway', icon: '🚆', name: 'Railway NTPC', desc: 'NTPC, Group D, ALP & Technician' }
  ];

  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      return '';
    }
    return '';
  }

  function renderMarkdown(raw) {
    if (!raw || !raw.trim()) return '';
    const codeBlocks = [];
    let text = String(raw).replace(/\r\n/g, '\n');

    text = text.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
      return `\n@@CODEBLOCK_${idx}@@\n`;
    });

    const lines = text.split('\n');
    const html = [];
    let inUl = false;
    let inOl = false;
    let tableRows = [];

    const closeLists = () => {
      if (inUl) { html.push('</ul>'); inUl = false; }
      if (inOl) { html.push('</ol>'); inOl = false; }
    };

    const flushTable = () => {
      if (!tableRows.length) return;
      const parseCells = (row) =>
        row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const hasSep = tableRows.length >= 2 && /^[\s|:-]+$/.test(tableRows[1]) && tableRows[1].includes('-');
      const header = hasSep ? parseCells(tableRows[0]) : null;
      const bodyStart = hasSep ? 2 : 0;
      const out = ['<div class="md-table-wrap"><table>'];
      if (header) {
        out.push('<thead><tr>' + header.map((c) => `<th>${formatInline(c)}</th>`).join('') + '</tr></thead>');
      }
      out.push('<tbody>');
      for (let i = bodyStart; i < tableRows.length; i++) {
        const cells = parseCells(tableRows[i]);
        out.push('<tr>' + cells.map((c) => `<td>${formatInline(c)}</td>`).join('') + '</tr>');
      }
      out.push('</tbody></table></div>');
      html.push(out.join(''));
      tableRows = [];
    };

    const formatInline = (line) => {
      let out = escapeHtml(line);
      out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
      out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
        const clean = safeUrl(url.replace(/&amp;/g, '&'));
        if (!clean) return alt;
        return `<img class="md-lazy-img" src="${escapeHtml(clean)}" alt="${alt}" loading="lazy" decoding="async">`;
      });
      out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
        const clean = safeUrl(url.replace(/&amp;/g, '&'));
        if (!clean) return label;
        return `<a href="${escapeHtml(clean)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      });
      return out;
    };

    for (const line of lines) {
      const trimmed = line.trim();

      const cbMatch = trimmed.match(/^@@CODEBLOCK_(\d+)@@$/);
      if (cbMatch) {
        closeLists();
        flushTable();
        html.push(codeBlocks[Number(cbMatch[1])]);
        continue;
      }

      if (trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.includes('|')) {
        closeLists();
        tableRows.push(trimmed);
        continue;
      }
      flushTable();

      if (!trimmed) { closeLists(); continue; }

      if (/^---+$/.test(trimmed)) {
        closeLists();
        html.push('<hr>');
        continue;
      }

      const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        closeLists();
        const level = hMatch[1].length;
        html.push(`<h${level}>${formatInline(hMatch[2])}</h${level}>`);
        continue;
      }

      if (trimmed.startsWith('> ')) {
        closeLists();
        html.push(`<blockquote>${formatInline(trimmed.slice(2))}</blockquote>`);
        continue;
      }

      const taskMatch = trimmed.match(/^[-*]\s+\[( |x|X)\]\s+(.+)$/);
      if (taskMatch) {
        if (inOl) { html.push('</ol>'); inOl = false; }
        if (!inUl) { html.push('<ul>'); inUl = true; }
        const checked = taskMatch[1].toLowerCase() === 'x';
        html.push(
          `<li style="list-style:none;margin-left:-1.1em">${checked ? '☑' : '☐'} ${formatInline(taskMatch[2])}</li>`
        );
        continue;
      }

      const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) { html.push('</ol>'); inOl = false; }
        if (!inUl) { html.push('<ul>'); inUl = true; }
        html.push(`<li>${formatInline(ulMatch[1])}</li>`);
        continue;
      }

      const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        if (inUl) { html.push('</ul>'); inUl = false; }
        if (!inOl) { html.push('<ol>'); inOl = true; }
        html.push(`<li>${formatInline(olMatch[1])}</li>`);
        continue;
      }

      closeLists();
      html.push(`<p>${formatInline(trimmed)}</p>`);
    }

    closeLists();
    flushTable();
    return html.join('\n');
  }

  function showToast(msg) {
    const toast = $('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.add('hidden'), 2800);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let num = bytes;
    while (num >= 1024 && i < units.length - 1) {
      num /= 1024;
      i++;
    }
    return `${num.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  }

  function getEffectiveStatus(mat) {
    if (!state.isAdmin && state.localStatuses[mat.id]) {
      return state.localStatuses[mat.id];
    }
    return mat.status || 'to_read';
  }

  function statusLabel(status) {
    if (status === 'reading') return '✍️ Reading';
    if (status === 'revised') return '✅ Revised';
    return '📖 To Read';
  }

  function typeLabel(mat) {
    if (mat.type === 'note') return '📝 Note';
    if (mat.type === 'link') return '🔗 Link';
    const mime = (mat.file_mime || '').toLowerCase();
    const name = (mat.file_name || '').toLowerCase();
    if (mime === 'application/pdf' || name.endsWith('.pdf')) return '📕 PDF';
    if (mime.startsWith('image/')) return '🖼️ Image';
    return '📄 File';
  }

  function readingTimeText(content) {
    const words = String(content || '').trim().split(/\s+/).filter(Boolean).length;
    if (words < 20) return '';
    const mins = Math.max(1, Math.round(words / 180));
    return `~${mins} min read`;
  }

  function extractYouTubeId(url) {
    try {
      const u = new URL(url);
      if (u.hostname.includes('youtu.be')) {
        return u.pathname.slice(1).split('/')[0] || null;
      }
      if (u.hostname.includes('youtube.com')) {
        return u.searchParams.get('v')
          || (u.pathname.startsWith('/shorts/') ? u.pathname.split('/')[2] : null)
          || (u.pathname.startsWith('/live/') ? u.pathname.split('/')[2] : null)
          || null;
      }
    } catch {
      return null;
    }
    return null;
  }

  function extractYouTubeEmbed(url) {
    try {
      const u = new URL(url);
      const vidId = extractYouTubeId(url);
      if (vidId) return `https://www.youtube.com/embed/${encodeURIComponent(vidId)}`;
      if (u.hostname.includes('youtube.com')) {
        const listId = u.searchParams.get('list');
        if (listId) return `https://www.youtube.com/embed?listType=playlist&list=${encodeURIComponent(listId)}`;
      }
    } catch {
      return null;
    }
    return null;
  }

  /**
   * Build a material-aware thumbnail banner for any card/box.
   * Uses real image/YouTube thumbnails when available and falls back to
   * a subject- and type-matched gradient + icon artwork.
   */
  function buildCardThumbnail(opts = {}) {
    const kind = String(opts.kind || 'note').toLowerCase();
    const hint = `${opts.hint || ''} ${opts.title || ''} ${opts.badge || ''}`.toLowerCase();
    const compactClass = opts.compact ? ' sv-thumb-compact' : (opts.mini ? ' sv-thumb-mini' : '');

    let theme = 'theme-indigo';
    let icon = '📘';
    let label = opts.badge || 'STUDY';

    if (kind === 'live' || hint.includes('live')) {
      theme = 'theme-live';
      icon = '📡';
      if (!opts.badge) label = 'LIVE CLASS';
    } else if (kind === 'video' || hint.includes('marathon') || hint.includes('lecture')) {
      theme = 'theme-video';
      icon = '🎬';
      if (!opts.badge) label = 'VIDEO';
    } else if (kind === 'dpp' || hint.includes('dpp') || hint.includes('pyq') || hint.includes('test') || hint.includes('quiz')) {
      theme = 'theme-dpp';
      icon = '🎯';
      if (!opts.badge) label = hint.includes('pyq') ? 'PYQ' : 'DPP TEST';
    } else if (kind === 'doubts' || hint.includes('ai guru') || hint.includes('doubt')) {
      theme = 'theme-ai';
      icon = '🤖';
      if (!opts.badge) label = 'AI GURU';
    } else if (kind === 'teacher') {
      theme = 'theme-teacher';
      icon = '👩‍🏫';
      if (!opts.badge) label = 'FACULTY';
    } else if (kind === 'pdf' || hint.includes('.pdf') || hint.includes('ebook') || hint.includes('e-book')) {
      theme = 'theme-pdf';
      icon = '📄';
      if (!opts.badge) label = 'PDF';
    } else if (kind === 'link') {
      theme = 'theme-link';
      icon = '🔗';
      if (!opts.badge) label = 'LINK';
    } else if (kind === 'file') {
      theme = 'theme-file';
      icon = '📁';
      if (!opts.badge) label = 'FILE';
    } else if (kind === 'batch') {
      theme = 'theme-batch';
      icon = opts.icon || '🎓';
      if (!opts.badge) label = 'BATCH';
    }

    if (hint.includes('pharm') || hint.includes('gpat') || hint.includes('drug') || hint.includes('med')) {
      icon = opts.icon || '💊';
      if (kind === 'note' || kind === 'batch' || kind === 'file') theme = 'theme-pharma';
    } else if (hint.includes('chem') || hint.includes('organic')) {
      icon = opts.icon || '🧪';
      if (kind === 'note' || kind === 'batch' || kind === 'file') theme = 'theme-chem';
    } else if (hint.includes('bio') || hint.includes('anat') || hint.includes('neet') || hint.includes('physio')) {
      icon = opts.icon || '🧬';
      if (kind === 'note' || kind === 'batch' || kind === 'file') theme = 'theme-bio';
    } else if (hint.includes('phys') || hint.includes('jee') || hint.includes('math')) {
      icon = opts.icon || '⚛️';
      if (kind === 'note' || kind === 'batch' || kind === 'file') theme = 'theme-phys';
    } else if (opts.icon) {
      icon = opts.icon;
    }

    const subtitle = opts.subtitle ? `<span class="sv-thumb-sub">${escapeHtml(opts.subtitle)}</span>` : '';
    const playOverlay = (kind === 'video' || kind === 'live') ? '<span class="sv-thumb-play" aria-hidden="true">▶</span>' : '';
    const imgHtml = opts.imageUrl
      ? `<img class="sv-thumb-img" src="${escapeHtml(opts.imageUrl)}" alt="${escapeHtml(opts.title || label)}" loading="lazy" onerror="this.remove()" />`
      : '';

    return `
      <div class="sv-thumb ${theme}${compactClass}">
        ${imgHtml}
        <div class="sv-thumb-overlay">
          <span class="sv-thumb-icon" aria-hidden="true">${icon}</span>
          <div class="sv-thumb-meta">
            <span class="sv-thumb-badge">${escapeHtml(label)}</span>
            ${subtitle}
          </div>
          ${playOverlay}
        </div>
      </div>
    `;
  }

  function applySettingsUI() {
    const s = state.settings;
    $('brandTitle').textContent = s.site_title || 'StudyVolet';
    document.title = `${s.site_title || 'StudyVolet'} — Free Study Notes, PDFs, Teachers & Live Classes`;
    $('modeBadge').textContent = state.isAdmin
      ? 'Admin Mode (Owner)'
      : (s.site_tagline || 'Free Student Library');

    const banner = $('announcementBanner');
    if (s.announcement && s.announcement.trim()) {
      $('announcementText').textContent = s.announcement;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  function updateAuthUI() {
    document.querySelectorAll('.admin-only').forEach((el) => {
      el.classList.toggle('hidden', !state.isAdmin);
    });
    if ($('openLoginModalBtn')) $('openLoginModalBtn').classList.add('hidden');
    $('loggedInActions').classList.toggle('hidden', !state.isAdmin);
    applySettingsUI();
    if (state.isAdmin) {
      resetAdminAutoLockTimer();
    } else {
      clearAdminAutoLockTimers();
    }
  }

  async function loadSettings() {
    const { settings } = await api('/api/settings');
    state.settings = settings;
    applySettingsUI();
  }

  async function loadAuth() {
    const { isAdmin, role } = await api('/api/auth');
    state.isAdmin = Boolean(isAdmin);
    state.staffRole = role || '';
    updateAuthUI();
  }

  function canBroadcastLive() {
    return Boolean(state.isAdmin && state.staffRole === 'teacher');
  }

  async function loadSubjects() {
    const { subjects } = await api('/api/subjects');
    state.subjects = subjects;
    renderSubjects();
    populateSelects();
  }

  async function loadTeachers() {
    const { teachers } = await api('/api/teachers');
    state.teachers = teachers;
    $('statTeachers').textContent = teachers.length;
    populateSelects();
    if (state.view === 'teachers') renderTeachersView();
  }

  function hasLiveAccess() {
    return Boolean(state.isAdmin || (state.student && state.student.hasActiveSubscription));
  }

  async function loadLiveSessions() {
    if (!hasLiveAccess()) {
      state.liveSessions = [];
      $('statLive').textContent = '🔒';
      $('liveNowBanner').classList.add('hidden');
      return;
    }
    const { liveSessions } = await api('/api/live');
    state.liveSessions = liveSessions;
    const liveNow = liveSessions.filter((l) => l.status === 'live');
    $('statLive').textContent = liveNow.length > 0 ? `${liveNow.length} LIVE` : liveSessions.length;

    const banner = $('liveNowBanner');
    if (liveNow.length > 0 && state.view !== 'live') {
      $('liveNowText').textContent = `LIVE NOW: ${liveNow[0].title}`;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }

    if (state.view === 'live') renderLiveView();
    syncFloatingLiveBar();
    syncLiveStudioHub();
  }

  async function loadVideos() {
    const { videos } = await api('/api/videos');
    state.videos = videos;
    $('statVideos').textContent = videos.length;
    populateVideoBranchOptions();
    if (state.view.startsWith('videos')) renderVideosView();
  }

  function populateVideoBranchOptions() {
    const sel = $('videoBranchSelect');
    if (!sel) return;
    const prev = state.videoBranchFilter;
    const branches = Array.from(new Set(
      state.videos
        .filter((v) => state.videoCatFilter === 'all' || v.category === state.videoCatFilter)
        .map((v) => v.branch)
        .filter(Boolean)
    ));
    sel.innerHTML = '<option value="all">All Branches / Classes</option>';
    for (const b of branches) {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      sel.appendChild(opt);
    }
    sel.value = branches.includes(prev) ? prev : 'all';
    state.videoBranchFilter = sel.value;
  }

  function renderSkeletonCards(container, count = 6) {
    if (!container) return;
    const cards = Array.from({ length: count }, () => `
      <div class="sv-skeleton-card" aria-hidden="true">
        <div class="sv-skeleton sv-skeleton-line badge"></div>
        <div class="sv-skeleton sv-skeleton-line title"></div>
        <div class="sv-skeleton sv-skeleton-line"></div>
        <div class="sv-skeleton sv-skeleton-line mid"></div>
        <div class="sv-skeleton sv-skeleton-line short"></div>
      </div>
    `).join('');
    container.innerHTML = cards;
  }

  function renderSkeletonPanel(container) {
    if (!container) return;
    container.innerHTML = `
      <div class="sv-skeleton-card" aria-hidden="true">
        <div class="sv-skeleton sv-skeleton-line badge"></div>
        <div class="sv-skeleton sv-skeleton-line title"></div>
        <div class="sv-skeleton sv-skeleton-line"></div>
        <div class="sv-skeleton sv-skeleton-line mid"></div>
        <div class="sv-skeleton sv-skeleton-line short"></div>
      </div>
    `;
  }

  async function loadGamification() {
    try {
      const data = await api('/api/student/gamification');
      state.gamification = data;
      updateTopStudentBadge();
      if (state.view === 'home') renderHomeView();
    } catch {
      // non-blocking
    }
  }

  function updateTopStudentBadge() {
    const box = $('topStudentBadgeBox');
    if (!box) return;
    const top = state.gamification && state.gamification.topStudent;
    if (state.view === 'home' && top && top.name) {
      box.textContent = `👑 ${top.name} • ${top.tierName || 'Beginner'} ${top.starsDisplay || '★☆☆☆☆'}`;
      box.classList.remove('hidden');
    } else {
      box.classList.add('hidden');
    }
  }

  async function awardStudyXp(kind) {
    if (!state.student) return;
    try {
      const res = await api('/api/student/xp/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind })
      });
      if (res && res.ok) {
        state.gamification = { me: res.me, topStudent: res.topStudent };
        updateTopStudentBadge();
        if (state.view === 'home') renderHomeView();
      }
    } catch {
      // ignore
    }
  }

  function buildGrowthCurveSvg(curveArr) {
    const pts = Array.isArray(curveArr) && curveArr.length >= 2 ? curveArr : [0, 20, 40, 65, 90];
    const min = Math.min(...pts);
    const max = Math.max(...pts, min + 1);
    const w = 140;
    const h = 34;
    const coords = pts.map((v, idx) => {
      const x = Math.round((idx / Math.max(1, pts.length - 1)) * (w - 8) + 4);
      const y = Math.round(h - 4 - ((v - min) / (max - min)) * (h - 8));
      return `${x},${y}`;
    }).join(' ');
    return `<svg class="sv-growth-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline fill="none" stroke="#22d3ee" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${coords}" /></svg>`;
  }

  async function loadMaterials() {
    const isLib = !['teachers', 'live', 'stream-login', 'chat', 'ai-teacher', 'feedback', 'support', 'home', 'batches', 'dpp'].includes(state.view) && !state.view.startsWith('videos');
    if (isLib) {
      $('emptyState').classList.add('hidden');
      renderSkeletonCards($('materialsContainer'), 6);
    }
    const params = new URLSearchParams();
    if (state.view === 'pinned') {
      params.set('pinned', '1');
    } else if (state.view === 'recent') {
      params.set('sort', 'recent_read');
    } else if (state.view === 'to_read' && state.isAdmin) {
      params.set('status', 'to_read');
    } else if (state.view === 'syllabus' && !state.searchQuery.trim()) {
      params.set('q', 'syllabus');
    } else if (state.view.startsWith('subject:')) {
      params.set('subject_id', state.view.split(':')[1]);
    } else if (state.view.startsWith('teacher:')) {
      params.set('teacher_id', state.view.split(':')[1]);
    }

    if (state.typeFilter !== 'all') params.set('type', state.typeFilter);
    if (state.isAdmin && state.statusFilter !== 'all' && state.view !== 'to_read') {
      params.set('status', state.statusFilter);
    }
    if (state.searchQuery.trim()) {
      params.set('q', state.searchQuery.trim());
    }

    const { materials, stats } = await api(`/api/materials?${params.toString()}`);
    state.materials = materials;
    state.stats = stats || state.stats;
    renderStats();
    if (isLib) {
      renderMaterials();
    }
  }

  function matchesLibraryCategory(mat, cat) {
    if (!cat || cat === 'all') return true;
    const hay = `${mat.title || ''} ${mat.tags || ''} ${mat.subject_name || ''} ${mat.type || ''}`.toLowerCase();
    if (cat === 'pyq') {
      return /\b(pyq|previous|last[- ]?5[- ]?years|paper|question[- ]?bank|exam)\b/i.test(hay);
    }
    if (cat === 'ebook') {
      return mat.type === 'file' || /\b(ebook|book|pdf|chapter|module|notes|bpharm|sem)\b/i.test(hay);
    }
    if (cat === 'reference') {
      return mat.type === 'link' || /\b(ref|reference|guide|syllabus|formula|cheatsheet)\b/i.test(hay);
    }
    return true;
  }

  function getFilteredMaterials() {
    const libCat = state.libraryCategory || 'all';
    return state.materials.filter((mat) => {
      if (!matchesLibraryCategory(mat, libCat)) return false;
      if (state.isAdmin) return true;
      const eff = getEffectiveStatus(mat);
      if (state.view === 'to_read' && eff !== 'to_read') return false;
      if (state.statusFilter !== 'all' && eff !== state.statusFilter) return false;
      return true;
    });
  }

  function renderStats() {
    const total = Number(state.stats.total || 0);
    let revised = Number(state.stats.revised || 0);
    let toRead = Number(state.stats.to_read || 0);

    if (!state.isAdmin && state.materials.length > 0 && state.view === 'all' && !state.searchQuery) {
      revised = state.materials.filter((m) => getEffectiveStatus(m) === 'revised').length;
      toRead = state.materials.filter((m) => getEffectiveStatus(m) === 'to_read').length;
    }

    $('statTotal').textContent = total;
    $('statPinned').textContent = Number(state.stats.pinned || 0);
    $('statToRead').textContent = toRead;
    $('statRevisedLabel').textContent = `${revised} / ${total}`;
    const pct = total > 0 ? Math.round((revised / total) * 100) : 0;
    $('revisedProgressBar').style.width = `${pct}%`;
  }

  function renderSubjects() {
    const container = $('subjectsList');
    container.innerHTML = '';

    for (const sub of state.subjects) {
      const row = document.createElement('div');
      row.className = 'subject-row';

      const btn = document.createElement('button');
      const viewKey = `subject:${sub.id}`;
      btn.className = `nav-item${state.view === viewKey ? ' active' : ''}`;
      btn.innerHTML = `
        <span class="subject-dot" style="background:${escapeHtml(sub.color)}"></span>
        <span>${escapeHtml(sub.icon)}</span>
        <span class="subject-name">${escapeHtml(sub.name)}</span>
        <span class="badge">${sub.material_count}</span>
      `;
      btn.addEventListener('click', () => selectView(viewKey, `${sub.icon} ${sub.name}`));
      row.appendChild(btn);

      if (state.isAdmin) {
        const editBtn = document.createElement('button');
        editBtn.className = 'subject-edit-btn';
        editBtn.title = 'Edit subject';
        editBtn.textContent = '✎';
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openSubjectModal(sub);
        });
        row.appendChild(editBtn);
      }

      container.appendChild(row);
    }

    const uncatBtn = document.createElement('button');
    uncatBtn.className = `nav-item${state.view === 'subject:uncategorized' ? ' active' : ''}`;
    uncatBtn.innerHTML = `<span>📁</span><span class="subject-name">Uncategorized</span>`;
    uncatBtn.addEventListener('click', () => selectView('subject:uncategorized', '📁 Uncategorized'));
    container.appendChild(uncatBtn);
  }

  function populateSelects() {
    const subjectSelects = ['matSubject', 'liveSubject', 'vidSubject'];
    for (const id of subjectSelects) {
      const el = $(id);
      if (!el) continue;
      const cur = el.value;
      el.innerHTML = '<option value="">Uncategorized</option>';
      for (const sub of state.subjects) {
        const opt = document.createElement('option');
        opt.value = String(sub.id);
        opt.textContent = `${sub.icon} ${sub.name}`;
        el.appendChild(opt);
      }
      if (cur) el.value = cur;
    }

    const teacherSelects = ['matTeacher', 'liveTeacher', 'vidTeacher'];
    for (const id of teacherSelects) {
      const el = $(id);
      if (!el) continue;
      const cur = el.value;
      el.innerHTML = '<option value="">No teacher selected</option>';
      for (const t of state.teachers) {
        const opt = document.createElement('option');
        opt.value = String(t.id);
        opt.textContent = `${t.avatar || '👩‍🏫'} ${t.name} (${t.language || 'English'})`;
        el.appendChild(opt);
      }
      if (cur) el.value = cur;
    }
  }

  function effectiveGoalStream() {
    if (state.student && !state.isAdmin) return state.student.stream;
    return state.goal || 'all';
  }

  function setGoal(goalId) {
    state.goal = goalId || 'all';
    localStorage.setItem('sv_goal', state.goal);
    if ($('goalSelect')) $('goalSelect').value = state.goal;
    if (state.view === 'home') renderHomeView();
    else if (state.view === 'batches') renderBatchesView();
    else if (state.view === 'dpp') loadAndRenderDpp();
    else if (state.view === 'videos' || state.view.startsWith('videos:')) {
      state.videoCatFilter = state.goal;
      renderVideosView();
    } else if (state.view === 'teachers' || (state.view === 'doubts' && state.doubtsTab === 'teachers')) {
      state.teacherSectionFilter = state.goal;
      renderTeachersView();
    }
  }

  function selectView(viewKey, title) {
    // Map doubts hub sub-views cleanly
    let resolvedKey = viewKey;
    let inDoubtsHub = false;
    if (viewKey === 'doubts') {
      inDoubtsHub = true;
      resolvedKey = state.doubtsTab || 'ai-teacher';
    } else if (['ai-teacher', 'chat', 'teachers'].includes(viewKey) && state.view === 'doubts') {
      inDoubtsHub = true;
      state.doubtsTab = viewKey;
    }

    state.view = viewKey === 'doubts' ? 'doubts' : resolvedKey;
    document.querySelectorAll('.sidebar .nav-item[data-view]').forEach((el) => {
      el.classList.toggle('active', el.dataset.view === state.view);
    });
    document.querySelectorAll('#mobileBottomNav .mb-nav-item[data-view]').forEach((el) => {
      el.classList.toggle('active', el.dataset.view === state.view);
    });
    renderSubjects();

    const titles = {
      home: 'Welcome to Ravi Classes!',
      batches: '📚 Batches & Classroom',
      dpp: '✍️ Daily Practice Problems (DPP) & Tests',
      doubts: '🤖 Doubts, Chat & Mentors',
      all: '📝 All Notes & PDFs',
      syllabus: '📑 Chapter-wise Syllabus',
      'stream-login': '📱 Branch-Wise Student Login (Mobile No)',
      videos: '🎬 Lectures & Marathons',
      live: '🔴 Live Classes & Sessions',
      teachers: '👩‍🏫 Indian Teachers Directory',
      chat: '💬 Same-Stream Student Chat',
      'ai-teacher': '🤖 StudyVolet AI Guru',
      feedback: '⭐ Student Feedback & Reviews',
      support: '🆘 Student Support & Helpdesk',
      pinned: '📌 Pinned for Revision',
      recent: '🕒 Recently Read',
      to_read: '📖 To Read Queue'
    };
    if (resolvedKey.startsWith('videos:') && resolvedKey !== 'videos:teacher') {
      const cat = resolvedKey.slice('videos:'.length);
      titles[resolvedKey] = (SECTION_META[cat] && SECTION_META[cat].title) || titles.videos;
    }
    $('currentViewTitle').textContent = title || titles[state.view] || titles[resolvedKey] || 'StudyVolet';

    const isHome = state.view === 'home';
    const isBatches = state.view === 'batches';
    const isDpp = state.view === 'dpp';
    const isVideos = resolvedKey === 'videos' || resolvedKey.startsWith('videos:');
    const isTeachers = resolvedKey === 'teachers';
    const isLive = resolvedKey === 'live';
    const isStreamLogin = resolvedKey === 'stream-login';
    const isChat = resolvedKey === 'chat';
    const isAi = resolvedKey === 'ai-teacher';
    const isFeedback = resolvedKey === 'feedback';
    const isSupport = resolvedKey === 'support';
    const isProfile = resolvedKey === 'profile';
    const isSyllabus = resolvedKey === 'syllabus';
    const isPublicUtility = isHome || isBatches || isDpp || isStreamLogin || isFeedback || isSupport || isProfile;

    let showPaywall = false;
    if (!state.isAdmin && !isPublicUtility) {
      if (!state.student) {
        return selectView('stream-login');
      } else if (!state.student.hasActiveSubscription) {
        showPaywall = true;
      }
    }

    const isLibrary =
      !showPaywall &&
      !isHome &&
      !isBatches &&
      !isDpp &&
      !isProfile &&
      !isTeachers &&
      !isLive &&
      !isVideos &&
      !isStreamLogin &&
      !isChat &&
      !isAi &&
      !isFeedback &&
      !isSupport;

    $('doubtsSubNav').classList.toggle('hidden', showPaywall || !inDoubtsHub);
    if (inDoubtsHub) {
      document.querySelectorAll('#doubtsSubNav [data-doubt-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.doubtTab === resolvedKey);
      });
    }

    $('libraryFilters').classList.toggle('hidden', !isLibrary);
    $('syllabusTagBar').classList.toggle('hidden', showPaywall || !isSyllabus);
    $('videoFiltersBar').classList.toggle('hidden', showPaywall || !isVideos);
    $('teacherActionsBar').classList.toggle('hidden', showPaywall || !isTeachers);
    $('liveActionsBar').classList.toggle('hidden', showPaywall || !isLive);
    if ($('liveStudioHub')) {
      $('liveStudioHub').classList.toggle('hidden', showPaywall || !isLive);
      if (isLive && !showPaywall) syncLiveStudioHub();
    }
    if (!isLive || showPaywall) {
      if (!liveBroadcast.active) $('liveBroadcasterPanel').classList.add('hidden');
      if (liveWatch.sessionId) closeInAppLivePlayer();
    }

    $('homeContainer').classList.toggle('hidden', !isHome);
    if ($('resultCount')) $('resultCount').classList.toggle('hidden', isHome);
    updateTopStudentBadge();
    $('batchesContainer').classList.toggle('hidden', !isBatches);
    $('dppContainer').classList.toggle('hidden', !isDpp);
    if ($('profileContainer')) $('profileContainer').classList.toggle('hidden', !isProfile);
    $('materialsContainer').classList.toggle('hidden', !isLibrary);
    $('videosContainer').classList.toggle('hidden', showPaywall || !isVideos);
    $('teachersContainer').classList.toggle('hidden', showPaywall || !isTeachers);
    $('liveContainer').classList.toggle('hidden', showPaywall || !isLive);
    $('streamLoginContainer').classList.toggle('hidden', !isStreamLogin);
    $('subscriptionContainer').classList.toggle('hidden', !showPaywall);
    $('chatContainer').classList.toggle('hidden', showPaywall || !isChat);
    $('aiContainer').classList.toggle('hidden', showPaywall || !isAi);
    $('feedbackContainer').classList.toggle('hidden', !isFeedback);
    $('supportContainer').classList.toggle('hidden', !isSupport);
    $('emptyState').classList.add('hidden');

    const visibleViewEl = [
      $('homeContainer'),
      $('batchesContainer'),
      $('dppContainer'),
      $('materialsContainer'),
      $('videosContainer'),
      $('teachersContainer'),
      $('liveContainer'),
      $('streamLoginContainer'),
      $('subscriptionContainer'),
      $('chatContainer'),
      $('aiContainer'),
      $('feedbackContainer'),
      $('supportContainer')
    ].find((el) => el && !el.classList.contains('hidden'));
    if (visibleViewEl) {
      visibleViewEl.classList.remove('sv-page-transition');
      void visibleViewEl.offsetWidth;
      visibleViewEl.classList.add('sv-page-transition');
      initGsapScrollAnimations(visibleViewEl);
    }
    if (window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (state.chatPollTimer) {
      clearInterval(state.chatPollTimer);
      state.chatPollTimer = null;
    }
    if (state.livePollTimer) {
      clearInterval(state.livePollTimer);
      state.livePollTimer = null;
    }

    closeSidebarMobile();

    if (showPaywall) {
      renderSubscriptionView();
      return;
    }

    if (isProfile) {
      renderProfileView();
    } else if (isHome) {
      renderHomeView();
    } else if (isBatches) {
      renderBatchesView();
    } else if (isDpp) {
      loadAndRenderDpp();
    } else if (isVideos) {
      if (resolvedKey.startsWith('videos:') && resolvedKey !== 'videos:teacher') {
        state.videoCatFilter = resolvedKey.slice('videos:'.length);
        state.videoBranchFilter = 'all';
        state.videoTeacherFilter = 'all';
      } else if (resolvedKey === 'videos') {
        state.videoCatFilter = effectiveGoalStream();
        state.videoBranchFilter = 'all';
        state.videoTeacherFilter = 'all';
      }
      document.querySelectorAll('#videoCategoryChips .chip').forEach((c) => {
        c.classList.toggle('active', c.dataset.vcat === state.videoCatFilter);
      });
      populateVideoBranchOptions();
      renderVideosView();
    } else if (isTeachers) {
      if (!state.isAdmin && !state.student) state.teacherSectionFilter = effectiveGoalStream();
      renderTeachersView();
    } else if (isLive) {
      loadLiveSessions();
      renderLiveView();
      state.livePollTimer = setInterval(() => {
        if (state.view === 'live' && !liveWatch.sessionId && !liveBroadcast.active) {
          loadLiveSessions();
        }
      }, 5000);
    } else if (isStreamLogin) {
      $('resultCount').textContent = `${STREAM_LIST.length} branches`;
      renderStreamLoginGrid('streamLoginGrid');
    } else if (isChat) {
      if (state.student && !state.isAdmin) {
        state.chatRoom = state.student.stream;
      }
      loadChatMessages();
      state.chatPollTimer = setInterval(() => {
        if (state.view === 'doubts' && (state.student || state.isAdmin)) loadChatMessages(true);
      }, 4000);
    } else if (isAi) {
      $('resultCount').textContent = '24×7 AI Guru & Mentor';
      const syncedStream = effectiveGoalStream();
      if ($('aiSectionSelect') && syncedStream && syncedStream !== 'all' && $('aiSectionSelect').value === 'general') {
        $('aiSectionSelect').value = syncedStream;
      }
      renderAiMessages();
      loadAiSuggestions();
    } else if (isFeedback) {
      loadFeedback();
    } else if (isSupport) {
      loadSupportTickets();
    } else {
      loadMaterials();
    }
  }

  const BPHARM_SEMESTERS = [
    { key: 'sem1', short: 'Sem 1', title: '1st Year — Semester 1', icon: '💊' },
    { key: 'sem2', short: 'Sem 2', title: '1st Year — Semester 2', icon: '💊' },
    { key: 'sem3', short: 'Sem 3', title: '2nd Year — Semester 3', icon: '🧪' },
    { key: 'sem4', short: 'Sem 4', title: '2nd Year — Semester 4', icon: '🧪' },
    { key: 'sem5', short: 'Sem 5', title: '3rd Year — Semester 5', icon: '⚗️' },
    { key: 'sem6', short: 'Sem 6', title: '3rd Year — Semester 6', icon: '⚗️' },
    { key: 'sem7', short: 'Sem 7', title: '4th Year — Semester 7', icon: '🏥' },
    { key: 'sem8', short: 'Sem 8', title: '4th Year — Semester 8', icon: '🎓' },
    { key: 'yearly', short: 'GPAT & Yearly', title: 'Combined Year-Wise & GPAT', icon: '🏆' }
  ];

  function getBpharmSemKey(branch) {
    const b = String(branch || '').toLowerCase();
    for (let i = 1; i <= 8; i++) {
      if (new RegExp(`sem\\s*${i}\\b`).test(b)) return `sem${i}`;
    }
    return 'yearly';
  }

  function buildVideoCard(v) {
    const card = document.createElement('article');
    card.className = 'live-card';
    const catLabel = (SECTION_META[v.category] && SECTION_META[v.category].label) || '📖 General';
    const cleanUrl = safeUrl(v.video_url || '');
    const ytId = cleanUrl ? extractYouTubeId(cleanUrl) : null;
    const embedUrl = cleanUrl ? extractYouTubeEmbed(cleanUrl) : null;
    const isDirectVideo = Boolean(cleanUrl && !embedUrl && /\.(mp4|webm|mov|m4v|mkv)(\?|$)/i.test(cleanUrl));
    const thumbHtml = buildCardThumbnail({
      kind: 'video',
      title: v.title,
      hint: `${v.category || ''} ${v.branch || ''} ${v.tags || ''} ${v.title || ''}`,
      imageUrl: ytId ? `https://img.youtube.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg` : '',
      badge: v.duration_label || 'VIDEO',
      subtitle: v.branch || catLabel.replace(/^[^\w]+/, ''),
      compact: Boolean(embedUrl || isDirectVideo)
    });

    card.innerHTML = `
      ${thumbHtml}
      <div class="card-top">
        <div class="card-badges">
          <span class="subject-pill">${catLabel}</span>
          ${v.branch ? `<span class="type-badge">${escapeHtml(v.branch)}</span>` : ''}
          <span class="type-badge">🌐 ${escapeHtml(v.language || 'English')}</span>
        </div>
        ${v.duration_label ? `<span class="status-pill status-reading">${escapeHtml(v.duration_label)}</span>` : ''}
      </div>
      <h3 class="card-title">${escapeHtml(v.title)}</h3>
      ${v.teacher_name ? `<div class="muted-text">${escapeHtml(v.teacher_avatar || '👩‍🏫')} ${escapeHtml(v.teacher_name)}</div>` : ''}
      <p class="card-snippet">${escapeHtml(v.description || '')}</p>
      ${embedUrl ? `<iframe class="live-embed" src="${escapeHtml(embedUrl)}" allowfullscreen></iframe>` : ''}
      ${isDirectVideo ? `<video class="live-embed" controls playsinline preload="metadata" src="${escapeHtml(cleanUrl)}"></video>` : ''}
      <div class="card-footer">
        <div>
          ${cleanUrl ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(cleanUrl)}" target="_blank" rel="noopener noreferrer">▶ Watch Marathon / Class ↗</a>` : '<span class="muted-text">Video link coming soon</span>'}
        </div>
        ${state.isAdmin ? `
          <div class="card-actions">
            <button class="mini-btn" data-vedit title="Edit video">✎</button>
            <button class="mini-btn" data-vdel title="Delete video">🗑</button>
          </div>
        ` : ''}
      </div>
    `;

    if (state.isAdmin) {
      card.querySelector('[data-vedit]').addEventListener('click', () => openVideoModal(v));
      card.querySelector('[data-vdel]').addEventListener('click', async () => {
        if (!confirm(`Delete "${v.title}"?`)) return;
        await api(`/api/videos/${v.id}`, { method: 'DELETE' });
        showToast('Video removed');
        await Promise.all([loadTeachers(), loadVideos()]);
      });
    }
    return card;
  }

  function renderVideosView() {
    const container = $('videosContainer');
    const empty = $('emptyState');
    const q = state.searchQuery.trim().toLowerCase();
    const isBpharmView = state.videoCatFilter === 'bpharm';

    const baseList = state.videos.filter((v) => {
      if (state.videoCatFilter !== 'all' && v.category !== state.videoCatFilter) return false;
      if (state.videoLangFilter !== 'all' && (v.language || '').toLowerCase() !== state.videoLangFilter.toLowerCase()) return false;
      if (state.videoBranchFilter !== 'all' && v.branch !== state.videoBranchFilter) return false;
      if (state.videoDurationFilter !== 'all' && v.duration_type !== state.videoDurationFilter) return false;
      if (state.videoTeacherFilter !== 'all' && String(v.teacher_id) !== String(state.videoTeacherFilter)) return false;
      if (q) {
        return (
          v.title.toLowerCase().includes(q) ||
          (v.description || '').toLowerCase().includes(q) ||
          (v.branch || '').toLowerCase().includes(q) ||
          (v.language || '').toLowerCase().includes(q) ||
          (v.teacher_name || '').toLowerCase().includes(q) ||
          (v.tags || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    container.innerHTML = '';

    // When B.Pharm is selected, show clean Semester-Wise pills (Sem 1–8 + GPAT/Yearly)!
    let list = baseList;
    if (isBpharmView) {
      const counts = {};
      for (const sem of BPHARM_SEMESTERS) counts[sem.key] = 0;
      for (const v of baseList) {
        const k = getBpharmSemKey(v.branch);
        counts[k] = (counts[k] || 0) + 1;
      }

      const bar = document.createElement('div');
      bar.className = 'sem-pills-bar';
      bar.style.gridColumn = '1 / -1';
      bar.innerHTML = `
        <button type="button" class="chip ${state.bpharmSemFilter === 'all' ? 'active' : ''}" data-bpharm-sem="all">📚 All Semesters (${baseList.length})</button>
        ${BPHARM_SEMESTERS.filter((s) => counts[s.key] > 0).map((s) => `
          <button type="button" class="chip ${state.bpharmSemFilter === s.key ? 'active' : ''}" data-bpharm-sem="${s.key}">${s.icon} ${s.short} (${counts[s.key]})</button>
        `).join('')}
      `;
      bar.querySelectorAll('[data-bpharm-sem]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.bpharmSemFilter = btn.dataset.bpharmSem;
          state.videoBranchFilter = 'all';
          if ($('videoBranchSelect')) $('videoBranchSelect').value = 'all';
          renderVideosView();
        });
      });
      container.appendChild(bar);

      if (state.bpharmSemFilter !== 'all') {
        list = baseList.filter((v) => getBpharmSemKey(v.branch) === state.bpharmSemFilter);
      }
    }

    $('resultCount').textContent = `${list.length} video${list.length === 1 ? '' : 's'}`;

    if (list.length === 0) {
      empty.classList.remove('hidden');
      $('emptyStateTitle').textContent = 'No marathon or video found for these filters';
      $('emptyStateText').textContent = state.isAdmin
        ? 'Try resetting filters or click "+ Add Marathon / Video".'
        : 'Try switching semester, language, or clearing your search.';
      return;
    }
    empty.classList.add('hidden');

    if (isBpharmView) {
      // Group B.Pharm classes neatly into separate Semester sections!
      const grouped = {};
      for (const sem of BPHARM_SEMESTERS) grouped[sem.key] = [];
      for (const v of list) {
        const k = getBpharmSemKey(v.branch);
        if (!grouped[k]) grouped[k] = [];
        grouped[k].push(v);
      }
      for (const sem of BPHARM_SEMESTERS) {
        const items = grouped[sem.key];
        if (!items || !items.length) continue;
        const sec = document.createElement('section');
        sec.className = 'sem-section';
        sec.innerHTML = `
          <div class="sem-section-header">
            <h3 class="sem-section-title">${sem.icon} B.Pharm ${sem.title}</h3>
            <span class="sem-section-count">${items.length} Class${items.length === 1 ? '' : 'es'}</span>
          </div>
          <div class="sem-section-grid"></div>
        `;
        const grid = sec.querySelector('.sem-section-grid');
        for (const v of items) grid.appendChild(buildVideoCard(v));
        container.appendChild(sec);
      }
      return;
    }

    for (const v of list) {
      container.appendChild(buildVideoCard(v));
    }
  }

  function renderTeachersView() {
    const container = $('teachersContainer');
    const empty = $('emptyState');
    const q = state.searchQuery.trim().toLowerCase();
    const list = state.teachers.filter((t) => {
      if (state.teacherSectionFilter !== 'all' && (t.section || 'general').toLowerCase() !== state.teacherSectionFilter.toLowerCase()) {
        return false;
      }
      if (state.teacherLangFilter !== 'all' && (t.language || '').toLowerCase() !== state.teacherLangFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q) ||
        (t.section || '').toLowerCase().includes(q) ||
        (t.language || '').toLowerCase().includes(q) ||
        (t.bio || '').toLowerCase().includes(q)
      );
    });

    $('resultCount').textContent = `${list.length} teacher${list.length === 1 ? '' : 's'}`;
    container.innerHTML = '';

    if (list.length === 0) {
      empty.classList.remove('hidden');
      $('emptyStateTitle').textContent = 'No teachers found';
      $('emptyStateText').textContent = state.isAdmin
        ? 'Click "+ Add Teacher" or switch section/language filter.'
        : 'Try switching section, language filter, or clearing your search.';
      return;
    }
    empty.classList.add('hidden');

    for (const t of list) {
      const card = document.createElement('article');
      card.className = 'teacher-card';
      const cleanUrl = safeUrl(t.contact_url || '');
      const cleanTg = safeUrl(t.telegram_url || '');
      const cleanTw = safeUrl(t.twitter_url || '');
      const secBadge = (SECTION_META[t.section] && SECTION_META[t.section].label) || '';

      card.innerHTML = `
        ${buildCardThumbnail({
          kind: 'teacher',
          title: t.name,
          hint: `${t.subject || ''} ${t.section || ''}`,
          icon: t.avatar || '👩‍🏫',
          badge: (SECTION_META[t.section] && SECTION_META[t.section].label) || 'FACULTY',
          subtitle: t.subject || 'Mentor',
          compact: true
        })}
        <div class="teacher-head">
          <div class="teacher-avatar">${escapeHtml(t.avatar || '👩‍🏫')}</div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <h3 class="teacher-name">${escapeHtml(t.name)}</h3>
              ${secBadge ? `<span class="subject-pill">${secBadge}</span>` : ''}
              <span class="type-badge">🌐 ${escapeHtml(t.language || 'English')}</span>
            </div>
            <div class="teacher-sub">${escapeHtml(t.subject || 'Faculty')}</div>
            ${t.qualification ? `<div class="muted-text">${escapeHtml(t.qualification)}</div>` : ''}
          </div>
          ${state.isAdmin ? `<button class="mini-btn" data-tedit title="Edit teacher">✎</button>` : ''}
        </div>
        <p class="teacher-bio">${escapeHtml(t.bio || 'Sharing study materials and guidance.')}</p>
        <div class="teacher-footer">
          <button class="btn btn-primary btn-sm" data-tview>
            📚 Notes (${t.material_count || 0})
          </button>
          <button class="btn btn-ghost btn-sm" data-tvideos>
            🎬 Videos (${t.video_count || 0})
          </button>
          ${cleanUrl ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(cleanUrl)}" target="_blank" rel="noopener noreferrer">▶ YouTube ↗</a>` : ''}
          ${cleanTg ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(cleanTg)}" target="_blank" rel="noopener noreferrer">✈ Telegram ↗</a>` : ''}
          ${cleanTw ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(cleanTw)}" target="_blank" rel="noopener noreferrer">𝕏 Twitter ↗</a>` : ''}
        </div>
      `;

      card.querySelector('[data-tview]').addEventListener('click', () => {
        selectView(`teacher:${t.id}`, `${t.avatar || '👩‍🏫'} ${t.name}'s Notes`);
      });

      card.querySelector('[data-tvideos]').addEventListener('click', () => {
        state.videoTeacherFilter = String(t.id);
        state.videoCatFilter = 'all';
        state.videoLangFilter = 'all';
        $('videoLangSelect').value = 'all';
        selectView('videos:teacher', `🎬 ${t.name}'s Videos (${t.language || 'English'})`);
      });

      const editBtn = card.querySelector('[data-tedit]');
      if (editBtn) {
        editBtn.addEventListener('click', () => openTeacherModal(t));
      }
      container.appendChild(card);
    }
  }

  // Direct In-App Live Broadcaster & Subscriber Player
  const liveBroadcast = {
    active: false,
    sessionId: null,
    stream: null,
    recorder: null,
    mimeType: '',
    seq: 0,
    uploadChain: Promise.resolve(),
    micEnabled: true,
    camEnabled: true,
    recording: true,
    facingMode: 'user',
    timerInterval: null,
    pollInterval: null,
    startedAt: 0
  };

  const liveWatch = {
    sessionId: null,
    session: null,
    isRecordingPlayback: false,
    viewerId: `v_${Math.random().toString(36).slice(2, 10)}`,
    pollInterval: null,
    chunkTimer: null,
    mediaSource: null,
    objectUrl: null,
    sourceBuffer: null,
    appendQueue: [],
    appending: false,
    lastSeq: -1,
    aborted: false
  };

  function base64ToUint8Array(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function pickSupportedRecorderMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9,opus',
      'video/webm',
      'video/mp4'
    ];
    for (const m of candidates) {
      if (MediaRecorder.isTypeSupported(m)) return m;
    }
    return '';
  }

  function formatDurationMMSS(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function isPhoneCallActive() {
    try {
      return Boolean(
        window.StudyVoletUpdater &&
        typeof window.StudyVoletUpdater.isCallActive === 'function' &&
        window.StudyVoletUpdater.isCallActive()
      );
    } catch {
      return false;
    }
  }

  function acquireLiveAudioFocus() {
    if (isPhoneCallActive()) return false;
    try {
      if (
        window.StudyVoletUpdater &&
        typeof window.StudyVoletUpdater.requestLiveAudioFocus === 'function'
      ) {
        return Boolean(window.StudyVoletUpdater.requestLiveAudioFocus());
      }
    } catch {
      // ignore bridge error
    }
    return true;
  }

  function releaseLiveAudioFocus() {
    if (liveBroadcast.active || liveWatch.sessionId) return;
    try {
      if (
        window.StudyVoletUpdater &&
        typeof window.StudyVoletUpdater.abandonLiveAudioFocus === 'function'
      ) {
        window.StudyVoletUpdater.abandonLiveAudioFocus();
      }
    } catch {
      // ignore bridge error
    }
  }

  function getActiveServerBroadcastSession() {
    if (!canBroadcastLive() || !Array.isArray(state.liveSessions)) return null;
    return state.liveSessions.find((s) => s && s.is_broadcasting) || null;
  }

  function syncLiveStudioHub() {
    const pill = $('liveStudioStatusPill');
    const studentStrip = $('liveHubStudentStrip');
    const isTeacher = canBroadcastLive();
    const activeServer = getActiveServerBroadcastSession();
    const isLiveNow = Boolean(liveBroadcast.active || activeServer);
    const liveList = (state.liveSessions || []).filter((s) => s && (s.is_broadcasting || s.status === 'live'));

    if ($('hubGoLiveBtn')) $('hubGoLiveBtn').classList.toggle('hidden', !isTeacher);
    if ($('hubCancelLiveBtn')) $('hubCancelLiveBtn').classList.toggle('hidden', !isTeacher);
    if ($('goLiveDirectBtn')) $('goLiveDirectBtn').classList.toggle('hidden', !isTeacher);
    if ($('saveAndGoLiveBtn')) $('saveAndGoLiveBtn').classList.toggle('hidden', !isTeacher);

    if (pill) {
      if (isLiveNow || liveList.length > 0) {
        pill.innerHTML = '<span class="live-dot"></span> LIVE ACTIVE';
        pill.className = 'live-pill live';
      } else {
        pill.textContent = isTeacher ? 'Teacher Studio Ready' : (state.isAdmin ? 'Admin Watch-Only' : 'Live Classes');
        pill.className = 'live-pill upcoming';
      }
    }

    if (studentStrip) {
      if (isTeacher) {
        studentStrip.classList.add('hidden');
        studentStrip.innerHTML = '';
      } else {
        studentStrip.classList.remove('hidden');
        if (liveList.length > 0) {
          const top = liveList[0];
          const extUrl = safeUrl(top.stream_url || '');
          const btnHtml = top.is_broadcasting
            ? `<button type="button" id="hubStudentWatchBtn" class="btn btn-primary btn-sm">▶ Watch Live Now</button>`
            : (extUrl
                ? `<a href="${escapeHtml(extUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">🔴 Join Live Link ↗</a>`
                : `<button type="button" id="hubStudentWatchBtn" class="btn btn-primary btn-sm">🔴 View Live</button>`);
          studentStrip.innerHTML = `
            <div><strong>🔴 ${escapeHtml(top.title)}</strong> <span class="muted-text">${top.is_broadcasting ? `(${Number(top.viewer_count || 0)} watching)` : '(External Live Link)'}</span></div>
            ${btnHtml}
          `;
          if ($('hubStudentWatchBtn')) {
            $('hubStudentWatchBtn').addEventListener('click', () => {
              if (top.is_broadcasting) openInAppLivePlayer(top);
              else showToast('Teacher is connecting live...');
            });
          }
        } else {
          const recCount = (state.liveSessions || []).filter((s) => s && s.recording_url).length;
          const prefix = state.isAdmin ? 'Admin Watch-Only Mode: ' : '';
          studentStrip.innerHTML = `<span class="muted-text">${prefix}Abhi koi live class nahi chal rahi. Neeche ${recCount} saved live video(s) dekh sakte hain.</span>`;
        }
      }
    }
  }

  function syncFloatingLiveBar() {
    const bar = $('floatingLiveBar');
    if (!bar) return;
    const modeEl = $('floatingLiveMode');
    const titleEl = $('floatingLiveTitle');
    const timerEl = $('floatingLiveTimer');
    const btnEl = $('floatingLiveActionBtn');
    const retEl = $('floatingLiveReturnBtn');
    const serverBroadcast = !liveBroadcast.active ? getActiveServerBroadcastSession() : null;

    if (liveBroadcast.active) {
      if (modeEl) modeEl.textContent = 'BROADCASTING';
      if (titleEl) titleEl.textContent = ($('liveBroadcastTitle') && $('liveBroadcastTitle').textContent) || 'Live Class';
      if (timerEl) timerEl.textContent = formatDurationMMSS(Date.now() - liveBroadcast.startedAt);
      if (btnEl) btnEl.textContent = '⏹ End Live';
      if (retEl) retEl.textContent = '🎥 Studio';
      bar.classList.remove('hidden');
    } else if (serverBroadcast) {
      if (modeEl) modeEl.textContent = 'LIVE ON SERVER';
      if (titleEl) titleEl.textContent = serverBroadcast.title || 'Live Class';
      if (timerEl) timerEl.textContent = '';
      if (btnEl) btnEl.textContent = '⏹ End Live';
      if (retEl) retEl.textContent = '🎥 Open';
      bar.classList.remove('hidden');
    } else if (liveWatch.sessionId) {
      if (modeEl) modeEl.textContent = liveWatch.isRecordingPlayback ? 'RECORDING' : 'WATCHING LIVE';
      if (titleEl) titleEl.textContent = (liveWatch.session && liveWatch.session.title) || 'Live Class';
      if (timerEl) timerEl.textContent = '';
      if (btnEl) btnEl.textContent = '✕ Leave Live';
      if (retEl) retEl.textContent = '📺 Player';
      bar.classList.remove('hidden');
    } else {
      bar.classList.add('hidden');
    }
  }

  window.__onStudyVoletCallState = (inCall, _reason) => {
    if (!inCall) return;
    if (liveBroadcast.active) {
      stopInAppBroadcast(true);
      showToast('Phone call aane par Live automatically end kar diya gaya.');
    }
    if (liveWatch.sessionId) {
      closeInAppLivePlayer();
      showToast('Phone call ke dauran Live band kar diya gaya.');
    }
    if (f2fState.teacherActive) {
      endTeacherF2fCall(true);
    }
  };

  function startBroadcastCompositor(rawStream) {
    stopBroadcastCompositor();
    const canvas = document.createElement('canvas');
    canvas.width = 854;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');

    const srcVideo = document.createElement('video');
    srcVideo.muted = true;
    srcVideo.playsInline = true;
    srcVideo.autoplay = true;
    if (rawStream && rawStream.getVideoTracks().length > 0) {
      srcVideo.srcObject = new MediaStream(rawStream.getVideoTracks());
      srcVideo.play().catch(() => {});
    }

    liveBroadcast.compositorCanvas = canvas;
    liveBroadcast.compositorSrcVideo = srcVideo;
    liveBroadcast.compositorMode = (rawStream && rawStream.getVideoTracks().length > 0) ? 'video' : 'paused';

    const drawFrame = () => {
      if (!liveBroadcast.active || !liveBroadcast.compositorCanvas) return;
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (liveBroadcast.compositorMode === 'whiteboard' && $('liveWhiteboardCanvas')) {
        ctx.drawImage($('liveWhiteboardCanvas'), 0, 0, canvas.width, canvas.height);
      } else if (liveBroadcast.camEnabled && srcVideo.readyState >= 2 && srcVideo.videoWidth > 0) {
        const vw = srcVideo.videoWidth;
        const vh = srcVideo.videoHeight;
        const scale = Math.min(canvas.width / vw, canvas.height / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        ctx.drawImage(srcVideo, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 26px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(liveBroadcast.camEnabled ? 'Connecting Video...' : '📷 Camera Paused (Audio Live)', canvas.width / 2, canvas.height / 2);
      }
      liveBroadcast.compositorRaf = requestAnimationFrame(drawFrame);
    };
    liveBroadcast.compositorRaf = requestAnimationFrame(drawFrame);

    const outStream = typeof canvas.captureStream === 'function'
      ? canvas.captureStream(24)
      : new MediaStream();
    if (rawStream) {
      rawStream.getAudioTracks().forEach((t) => outStream.addTrack(t));
    }
    liveBroadcast.rawStream = rawStream;
    liveBroadcast.compositorStream = outStream;
    return outStream;
  }

  function stopBroadcastCompositor() {
    if (liveBroadcast.compositorRaf) {
      cancelAnimationFrame(liveBroadcast.compositorRaf);
      liveBroadcast.compositorRaf = null;
    }
    if (liveBroadcast.compositorSrcVideo) {
      try { liveBroadcast.compositorSrcVideo.srcObject = null; } catch {}
      liveBroadcast.compositorSrcVideo = null;
    }
    if (liveBroadcast.rawStream) {
      liveBroadcast.rawStream.getTracks().forEach((t) => t.stop());
      liveBroadcast.rawStream = null;
    }
    if (liveBroadcast.compositorStream) {
      liveBroadcast.compositorStream.getTracks().forEach((t) => t.stop());
      liveBroadcast.compositorStream = null;
    }
    liveBroadcast.compositorCanvas = null;
    liveBroadcast.compositorMode = 'video';
  }

  function attachBroadcastRecorder(sessionId, mediaStream, mimeType) {
    if (!liveBroadcast.active || !mediaStream) return;
    if (liveBroadcast.recorder && liveBroadcast.recorder.state !== 'inactive') {
      try {
        liveBroadcast.recorder.stop();
      } catch {
        // ignore
      }
    }
    const recorder = new MediaRecorder(
      mediaStream,
      mimeType
        ? { mimeType, videoBitsPerSecond: 450000, audioBitsPerSecond: 64000 }
        : { videoBitsPerSecond: 450000, audioBitsPerSecond: 64000 }
    );
    liveBroadcast.recorder = recorder;
    liveBroadcast.mimeType = recorder.mimeType || liveBroadcast.mimeType;

    recorder.ondataavailable = (ev) => {
      if (!ev.data || ev.data.size === 0 || !liveBroadcast.active) return;
      const chunkSeq = liveBroadcast.seq++;
      const blob = ev.data;
      liveBroadcast.uploadChain = liveBroadcast.uploadChain
        .then(() =>
          fetch(`/api/live/${sessionId}/stream/chunk`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/octet-stream',
              'X-Stream-Mime': liveBroadcast.mimeType,
              'X-Stream-Seq': String(chunkSeq)
            },
            body: blob
          })
        )
        .catch(() => {});
    };

    recorder.start(750);
  }

  function restartBroadcastRecorder() {
    if (!liveBroadcast.active || !liveBroadcast.sessionId || !liveBroadcast.stream) return;
    attachBroadcastRecorder(liveBroadcast.sessionId, liveBroadcast.stream, liveBroadcast.mimeType);
  }

  async function startInAppBroadcast(session, options = {}) {
    if (!canBroadcastLive()) {
      showToast('Live broadcast karne ka access sirf Teacher ko hai. Admin sirf watch kar sakte hain.');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      showToast('Camera/Mic live streaming is not supported on this browser.');
      return;
    }

    if (!acquireLiveAudioFocus()) {
      showToast('Phone call chal rahi hai! Call khatam hone ke baad hi Live start karein.');
      return;
    }

    if (liveBroadcast.active) {
      await stopInAppBroadcast(false);
    }

    const shouldRecord = options.record !== undefined
      ? Boolean(options.record)
      : ($('liveAutoRecord') ? $('liveAutoRecord').checked : true);

    let mediaStream;
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: liveBroadcast.facingMode,
          width: { ideal: 854 },
          height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 }
        },
        audio: { echoCancellation: true, noiseSuppression: true }
      });
    } catch {
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        showToast('Camera unavailable — starting audio-only live class.');
      } catch (err) {
        showToast(`Camera/Mic permission denied: ${err.message}`);
        return;
      }
    }

    const mimeType = pickSupportedRecorderMime();
    try {
      await api(`/api/live/${session.id}/stream/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mimeType: mimeType || 'video/webm', record: shouldRecord })
      });
    } catch (err) {
      mediaStream.getTracks().forEach((t) => t.stop());
      showToast(err.message);
      return;
    }

    const composedStream = startBroadcastCompositor(mediaStream);

    liveBroadcast.active = true;
    liveBroadcast.sessionId = session.id;
    liveBroadcast.stream = composedStream;
    liveBroadcast.mimeType = mimeType || 'video/webm';
    liveBroadcast.seq = 0;
    liveBroadcast.uploadChain = Promise.resolve();
    liveBroadcast.micEnabled = true;
    liveBroadcast.camEnabled = mediaStream.getVideoTracks().length > 0;
    liveBroadcast.recording = shouldRecord;
    liveBroadcast.startedAt = Date.now();

    $('liveBroadcastTitle').textContent = session.title;
    $('liveBroadcastViewers').textContent = '👁 0 watching';
    $('liveBroadcastTimer').textContent = '00:00';
    $('liveToggleMicBtn').textContent = '🎤 Mic On';
    $('liveToggleCamBtn').textContent = liveBroadcast.camEnabled ? '📷 Cam On' : '📷 No Cam';
    if ($('liveToggleRecordBtn')) {
      $('liveToggleRecordBtn').textContent = shouldRecord ? '⏺ Rec: ON' : '⏺ Rec: OFF';
      $('liveToggleRecordBtn').className = `btn ${shouldRecord ? 'btn-danger' : 'btn-ghost'} btn-sm`;
    }
    if ($('liveRecordBadge')) {
      $('liveRecordBadge').classList.toggle('hidden', !shouldRecord);
    }
    $('liveBroadcasterPreview').srcObject = composedStream;
    $('liveBroadcasterPreview').play().catch(() => {});
    if ($('liveWhiteboardWrap')) $('liveWhiteboardWrap').classList.add('hidden');
    $('liveBroadcasterPanel').classList.remove('hidden');
    $('liveBroadcasterPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    syncFloatingLiveBar();

    mediaStream.getAudioTracks().forEach((track) => {
      track.addEventListener('ended', () => {
        if (liveBroadcast.active && isPhoneCallActive()) {
          stopInAppBroadcast(true);
          showToast('Phone call ke karan Live end ho gaya.');
        }
      });
    });

    attachBroadcastRecorder(session.id, composedStream, mimeType);

    liveBroadcast.timerInterval = setInterval(() => {
      const dur = formatDurationMMSS(Date.now() - liveBroadcast.startedAt);
      $('liveBroadcastTimer').textContent = dur;
      if ($('floatingLiveTimer') && liveBroadcast.active) {
        $('floatingLiveTimer').textContent = dur;
      }
    }, 1000);

    liveBroadcast.pollInterval = setInterval(async () => {
      if (!liveBroadcast.active) return;
      try {
        const st = await api(`/api/live/${session.id}/stream/status`);
        const countText = `👁 ${st.viewers || 0} Students`;
        $('liveBroadcastViewers').textContent = countText;
        if ($('liveBroadcastViewerBadge')) $('liveBroadcastViewerBadge').textContent = countText;
        renderLivePollOverlay($('teacherPollOverlay'), st.poll, session.id, true);
        renderLiveCommentsList($('teacherLiveCommentsList'), $('teacherLiveCommentCount'), st.comments || []);
      } catch {
        // ignore transient poll error
      }
    }, 3000);

    startTeacherF2fPoll(session.id);

    showToast('You are LIVE now! Subscribers can watch directly in-app.');
    await loadLiveSessions();
    if (state.view === 'live') renderLiveView();
    syncFloatingLiveBar();
    syncLiveStudioHub();
  }

  async function stopInAppBroadcast(markRecorded = true, fallbackSessionId = null) {
    const sid = liveBroadcast.sessionId || fallbackSessionId;
    liveBroadcast.active = false;
    endTeacherF2fCall(false);
    if (liveBroadcast.callPollTimer) {
      clearInterval(liveBroadcast.callPollTimer);
      liveBroadcast.callPollTimer = null;
    }
    if ($('teacherCallRequests')) {
      $('teacherCallRequests').innerHTML = '';
      $('teacherCallRequests').classList.add('hidden');
    }
    if (liveBroadcast.timerInterval) {
      clearInterval(liveBroadcast.timerInterval);
      liveBroadcast.timerInterval = null;
    }
    if (liveBroadcast.pollInterval) {
      clearInterval(liveBroadcast.pollInterval);
      liveBroadcast.pollInterval = null;
    }
    if (liveBroadcast.recorder && liveBroadcast.recorder.state !== 'inactive') {
      try {
        liveBroadcast.recorder.stop();
      } catch {
        // ignore
      }
    }
    liveBroadcast.recorder = null;
    stopBroadcastCompositor();
    if (liveBroadcast.stream) {
      liveBroadcast.stream.getTracks().forEach((t) => t.stop());
      liveBroadcast.stream = null;
    }
    $('liveBroadcasterPreview').srcObject = null;
    if ($('liveWhiteboardWrap')) $('liveWhiteboardWrap').classList.add('hidden');
    $('liveBroadcasterPanel').classList.add('hidden');
    liveBroadcast.sessionId = null;
    releaseLiveAudioFocus();
    syncFloatingLiveBar();

    await Promise.race([
      liveBroadcast.uploadChain.catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 1500))
    ]);

    let savedRecUrl = '';
    if (sid) {
      try {
        const stopRes = await api(`/api/live/${sid}/stream/stop`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: markRecorded ? 'recorded' : 'live' })
        });
        savedRecUrl = (stopRes && stopRes.recordingUrl) || '';
      } catch {
        // ignore
      }
    }
    showToast(savedRecUrl ? 'Live broadcast ended & recording saved!' : 'Live broadcast ended');
    await loadLiveSessions();
    if (state.view === 'live') renderLiveView();
    syncFloatingLiveBar();
    syncLiveStudioHub();
  }

  async function toggleBroadcastRecord() {
    if (!liveBroadcast.active || !liveBroadcast.sessionId) return;
    const nextState = !liveBroadcast.recording;
    try {
      const res = await api(`/api/live/${liveBroadcast.sessionId}/stream/record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextState })
      });
      liveBroadcast.recording = Boolean(res.recording);
      if ($('liveToggleRecordBtn')) {
        $('liveToggleRecordBtn').textContent = liveBroadcast.recording ? '⏺ Rec: ON' : '⏺ Rec: OFF';
        $('liveToggleRecordBtn').className = `btn ${liveBroadcast.recording ? 'btn-danger' : 'btn-ghost'} btn-sm`;
      }
      if ($('liveRecordBadge')) {
        $('liveRecordBadge').classList.toggle('hidden', !liveBroadcast.recording);
      }
      showToast(liveBroadcast.recording ? 'Live recording ON' : 'Live recording OFF (saved)');
    } catch (err) {
      showToast(err.message);
    }
  }

  function toggleBroadcastMic() {
    if (!liveBroadcast.stream) return;
    liveBroadcast.micEnabled = !liveBroadcast.micEnabled;
    liveBroadcast.stream.getAudioTracks().forEach((t) => {
      t.enabled = liveBroadcast.micEnabled;
    });
    $('liveToggleMicBtn').textContent = liveBroadcast.micEnabled ? '🎤 Mic On' : '🔇 Mic Muted';
  }

  function toggleBroadcastCam() {
    if (!liveBroadcast.stream) return;
    liveBroadcast.camEnabled = !liveBroadcast.camEnabled;
    liveBroadcast.stream.getVideoTracks().forEach((t) => {
      t.enabled = liveBroadcast.camEnabled;
    });
    $('liveToggleCamBtn').textContent = liveBroadcast.camEnabled ? '📷 Cam On' : '🚫 Cam Off';
  }

  /**
   * Acquires a new camera VideoTrack for the requested facingMode,
   * stopping the previous track if Android/WebView locks single-camera access.
   */
  async function acquireSwitchedCameraTrack(stream, nextFacingMode, videoConstraints = {}) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Camera switching is not supported on this browser.');
    }
    const oldTrack = stream ? stream.getVideoTracks()[0] : null;
    const oldDeviceId = oldTrack && oldTrack.getSettings ? oldTrack.getSettings().deviceId : '';
    const buildConstraints = (useDeviceId) => {
      if (useDeviceId) {
        return { video: { ...videoConstraints, deviceId: { exact: useDeviceId } } };
      }
      return { video: { ...videoConstraints, facingMode: { ideal: nextFacingMode } } };
    };

    let nextStream;
    let stoppedOld = false;
    try {
      nextStream = await navigator.mediaDevices.getUserMedia(buildConstraints(''));
    } catch (firstErr) {
      // On Android / mobile WebView, opening a second camera often fails until the active track is stopped.
      if (oldTrack) {
        oldTrack.stop();
        stoppedOld = true;
      }
      try {
        nextStream = await navigator.mediaDevices.getUserMedia(buildConstraints(''));
      } catch (secondErr) {
        if (navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          const alt = videoInputs.find((d) => d.deviceId && d.deviceId !== oldDeviceId);
          if (alt) {
            nextStream = await navigator.mediaDevices.getUserMedia(buildConstraints(alt.deviceId));
          } else {
            throw secondErr || firstErr;
          }
        } else {
          throw secondErr || firstErr;
        }
      }
    }

    const newTrack = nextStream && nextStream.getVideoTracks()[0];
    if (!newTrack) {
      throw new Error('No camera track available.');
    }
    if (stream) {
      if (oldTrack) {
        stream.removeTrack(oldTrack);
        if (!stoppedOld) oldTrack.stop();
      }
      stream.addTrack(newTrack);
    }
    return newTrack;
  }

  function replacePeerVideoTrack(pc, newTrack) {
    if (!pc || !newTrack || typeof pc.getSenders !== 'function') return;
    const videoSender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
    if (videoSender) {
      videoSender.replaceTrack(newTrack).catch(() => {});
    }
  }

  function replaceBroadcastVideoTrack(newTrack) {
    if (!newTrack) return;
    if (liveBroadcast.rawStream) {
      const oldRaw = liveBroadcast.rawStream.getVideoTracks()[0];
      if (oldRaw && oldRaw !== newTrack) {
        liveBroadcast.rawStream.removeTrack(oldRaw);
        oldRaw.stop();
      }
      if (!liveBroadcast.rawStream.getVideoTracks().includes(newTrack)) {
        liveBroadcast.rawStream.addTrack(newTrack);
      }
    }
    if (liveBroadcast.compositorSrcVideo) {
      liveBroadcast.compositorSrcVideo.srcObject = new MediaStream([newTrack]);
      liveBroadcast.compositorSrcVideo.play().catch(() => {});
    }
    liveBroadcast.compositorMode = 'video';
    replacePeerVideoTrack(f2fState.teacherPc, newTrack);
  }

  async function flipBroadcastCamera() {
    if (!liveBroadcast.active || !liveBroadcast.stream) return;
    if ($('liveWhiteboardWrap')) $('liveWhiteboardWrap').classList.add('hidden');
    const prevFacing = liveBroadcast.facingMode;
    const nextFacing = prevFacing === 'user' ? 'environment' : 'user';
    try {
      const newTrack = await acquireSwitchedCameraTrack(liveBroadcast.rawStream || liveBroadcast.stream, nextFacing, {
        width: { ideal: 854 },
        height: { ideal: 480 }
      });
      liveBroadcast.facingMode = nextFacing;
      liveBroadcast.camEnabled = true;
      newTrack.enabled = true;
      if ($('liveToggleCamBtn')) $('liveToggleCamBtn').textContent = '📷 Cam On';
      replaceBroadcastVideoTrack(newTrack);
      showToast(nextFacing === 'environment' ? 'Switched to Back Camera' : 'Switched to Front Camera');
    } catch (err) {
      liveBroadcast.facingMode = prevFacing;
      showToast(`Could not switch camera: ${err.message}`);
    }
  }

  async function switchBroadcastBackToCamera() {
    if (!liveBroadcast.active || !liveBroadcast.stream) return;
    if ($('liveWhiteboardWrap')) $('liveWhiteboardWrap').classList.add('hidden');
    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: liveBroadcast.facingMode, width: { ideal: 854 }, height: { ideal: 480 } }
      });
      const camTrack = camStream.getVideoTracks()[0];
      if (!camTrack) return;
      liveBroadcast.camEnabled = true;
      if ($('liveToggleCamBtn')) $('liveToggleCamBtn').textContent = '📷 Cam On';
      replaceBroadcastVideoTrack(camTrack);
      showToast('Switched back to Camera');
    } catch (err) {
      showToast(`Could not restore camera: ${err.message}`);
    }
  }

  let wbInitialized = false;
  let wbColor = '#ffffff';
  function initLiveWhiteboard() {
    if (wbInitialized) return;
    const canvas = $('liveWhiteboardCanvas');
    if (!canvas || !canvas.getContext) return;
    wbInitialized = true;
    const ctx = canvas.getContext('2d');
    const resetCanvas = () => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };
    resetCanvas();

    let drawing = false;
    let lastPt = null;
    const getPt = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const src = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      return {
        x: ((src.clientX - rect.left) / rect.width) * canvas.width,
        y: ((src.clientY - rect.top) / rect.height) * canvas.height
      };
    };
    const startDraw = (ev) => { drawing = true; lastPt = getPt(ev); };
    const moveDraw = (ev) => {
      if (!drawing || !lastPt) return;
      const pt = getPt(ev);
      ctx.strokeStyle = wbColor;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      lastPt = pt;
    };
    const endDraw = () => { drawing = false; lastPt = null; };
    canvas.addEventListener('pointerdown', startDraw);
    canvas.addEventListener('pointermove', moveDraw);
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);
    document.querySelectorAll('[data-wb-color]').forEach((b) => {
      b.addEventListener('click', () => { wbColor = b.dataset.wbColor || '#ffffff'; });
    });
    if ($('liveWbClearBtn')) {
      $('liveWbClearBtn').addEventListener('click', resetCanvas);
    }
  }

  function startBroadcastWhiteboard() {
    if (!liveBroadcast.active || !liveBroadcast.stream) return;
    const canvas = $('liveWhiteboardCanvas');
    const wrap = $('liveWhiteboardWrap');
    if (!canvas || !wrap) {
      showToast('Whiteboard is unavailable.');
      return;
    }
    initLiveWhiteboard();
    wrap.classList.remove('hidden');
    liveBroadcast.compositorMode = 'whiteboard';
    liveBroadcast.camEnabled = true;
    showToast('📝 Whiteboard is now LIVE for students!');
  }

  async function shareBroadcastScreen() {
    if (!liveBroadcast.active) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      startBroadcastWhiteboard();
      return;
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screenStream.getVideoTracks()[0];
      if (!screenTrack || !liveBroadcast.stream) return;
      if ($('liveWhiteboardWrap')) $('liveWhiteboardWrap').classList.add('hidden');
      screenTrack.addEventListener('ended', () => {
        if (liveBroadcast.active) switchBroadcastBackToCamera();
      });
      replaceBroadcastVideoTrack(screenTrack);
      showToast('🖥 Sharing screen live');
    } catch (err) {
      showToast(`Screen share cancelled: ${err.message}`);
    }
  }

  // Face-to-Face WebRTC Call (Teacher <-> Student)
  const F2F_ICE_CONFIG = {
    iceCandidatePoolSize: 4,
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' }
    ]
  };
  const f2fState = {
    teacherPc: null,
    teacherIceIdx: 0,
    teacherStudentKey: '',
    studentPc: null,
    studentStream: null,
    studentIceIdx: 0,
    studentPolling: null,
    studentActive: false,
    studentConnecting: false,
    studentFacingMode: 'user'
  };

  function renderTeacherCallRequests(sessionId, activeStudents) {
    const box = $('teacherCallRequests');
    if (!box) return;
    if (f2fState.teacherPc) {
      box.innerHTML = '';
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    if (!activeStudents || activeStudents.length === 0) {
      box.innerHTML = '<div class="f2f-request-item"><span class="muted-text">👥 Waiting for students to join live...</span></div>';
      return;
    }
    box.innerHTML = '';
    for (const s of activeStudents) {
      const row = document.createElement('div');
      row.className = 'f2f-request-item';
      const streamTag = s.stream ? ` <span class="muted-text">(${escapeHtml(s.stream.toUpperCase())})</span>` : '';
      row.innerHTML = `
        <span>👤 <strong>${escapeHtml(s.studentName || 'Student')}</strong>${streamTag} is watching live</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn btn-primary btn-xs" data-f2f-invite>📹 Call Face-to-Face</button>
        </div>
      `;
      row.querySelector('[data-f2f-invite]').addEventListener('click', () => acceptTeacherF2fCall(sessionId, s));
      box.appendChild(row);
    }
  }

  function startTeacherF2fPoll(sessionId) {
    if (liveBroadcast.callPollTimer) clearInterval(liveBroadcast.callPollTimer);
    liveBroadcast.callPollTimer = setInterval(async () => {
      if (!liveBroadcast.active || liveBroadcast.sessionId !== sessionId) return;
      try {
        const data = await api(`/api/live/${sessionId}/call/poll?role=teacher`);
        renderTeacherCallRequests(sessionId, data.activeStudents || []);
        if (f2fState.teacherPc) {
          if (!data.activeCall) {
            endTeacherF2fCall(false);
            showToast('Student ended the face-to-face call');
            return;
          }
          if (data.activeCall.answer && !f2fState.teacherPc.currentRemoteDescription) {
            await f2fState.teacherPc.setRemoteDescription(new RTCSessionDescription(data.activeCall.answer));
          }
          if (f2fState.teacherPc.remoteDescription) {
            const iceList = data.activeCall.studentIce || [];
            while (f2fState.teacherIceIdx < iceList.length) {
              const c = iceList[f2fState.teacherIceIdx++];
              await f2fState.teacherPc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
            }
          }
        }
      } catch {
        // ignore transient poll error
      }
    }, 1500);
  }

  async function acceptTeacherF2fCall(sessionId, reqInfo) {
    if (!liveBroadcast.stream) return;
    endTeacherF2fCall(false);
    try {
      await api(`/api/live/${sessionId}/call/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentKey: reqInfo.studentKey, studentName: reqInfo.studentName })
      });
      const pc = new RTCPeerConnection(F2F_ICE_CONFIG);
      f2fState.teacherPc = pc;
      f2fState.teacherIceIdx = 0;
      f2fState.teacherStudentKey = reqInfo.studentKey;

      liveBroadcast.stream.getTracks().forEach((t) => pc.addTrack(t, liveBroadcast.stream));
      let teacherRemoteStream = null;
      pc.ontrack = (ev) => {
        if (!teacherRemoteStream) {
          teacherRemoteStream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream();
        }
        if (!ev.streams || !ev.streams[0]) {
          teacherRemoteStream.addTrack(ev.track);
        }
        const vid = $('teacherF2fRemoteVideo');
        if (vid) {
          vid.srcObject = teacherRemoteStream;
          vid.play().catch(() => {});
        }
        if ($('teacherF2fName')) $('teacherF2fName').textContent = reqInfo.studentName || 'Student';
        if ($('teacherF2fBox')) $('teacherF2fBox').classList.remove('hidden');
      };
      pc.onconnectionstatechange = () => {
        if ($('teacherF2fName')) {
          const st = pc.connectionState;
          if (st === 'connected') $('teacherF2fName').textContent = reqInfo.studentName || 'Student';
          else if (st === 'failed') $('teacherF2fName').textContent = `${reqInfo.studentName || 'Student'} (Network failed)`;
        }
      };
      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          api(`/api/live/${sessionId}/call/signal`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'teacher', type: 'ice', candidate: ev.candidate })
          }).catch(() => {});
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await api(`/api/live/${sessionId}/call/signal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'teacher', type: 'offer', sdp: pc.localDescription })
      });

      if ($('teacherF2fName')) $('teacherF2fName').textContent = `${reqInfo.studentName || 'Student'} (Connecting...)`;
      if ($('teacherF2fBox')) $('teacherF2fBox').classList.remove('hidden');
      if ($('teacherCallRequests')) $('teacherCallRequests').classList.add('hidden');
    } catch (err) {
      endTeacherF2fCall(true);
      showToast(`Could not start face-to-face call: ${err.message}`);
    }
  }

  function endTeacherF2fCall(notifyServer = true) {
    const sid = liveBroadcast.sessionId;
    if (f2fState.teacherPc) {
      try { f2fState.teacherPc.close(); } catch {}
      f2fState.teacherPc = null;
    }
    f2fState.teacherIceIdx = 0;
    f2fState.teacherStudentKey = '';
    if ($('teacherF2fRemoteVideo')) $('teacherF2fRemoteVideo').srcObject = null;
    if ($('teacherF2fBox')) $('teacherF2fBox').classList.add('hidden');
    if (notifyServer && sid) {
      api(`/api/live/${sid}/call/end`, { method: 'POST' }).catch(() => {});
    }
  }

  function startStudentF2fListen(sid) {
    if (!sid || liveWatch.isRecordingPlayback) return;
    if (f2fState.studentPolling) clearInterval(f2fState.studentPolling);
    f2fState.studentPolling = setInterval(async () => {
      if (!liveWatch.sessionId || liveWatch.sessionId !== sid) {
        endStudentF2fCall(false);
        return;
      }
      try {
        const data = await api(`/api/live/${sid}/call/poll?role=student`);
        if (!data.active) {
          endStudentF2fCall(false);
          return;
        }
        const call = data.activeCall;
        if (!call && f2fState.studentActive) {
          endStudentF2fCall(false);
          showToast('Teacher ended the face-to-face call');
          return;
        }
        if (call && call.offer && !f2fState.studentPc && !f2fState.studentConnecting) {
          showToast('Teacher invited you for a face-to-face call!');
          await connectStudentF2fCall(sid, call);
        }
        if (call && f2fState.studentPc && f2fState.studentPc.remoteDescription) {
          const iceList = call.teacherIce || [];
          while (f2fState.studentIceIdx < iceList.length) {
            const c = iceList[f2fState.studentIceIdx++];
            await f2fState.studentPc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
          }
        }
      } catch {
        // ignore transient poll error
      }
    }, 1500);
  }

  async function connectStudentF2fCall(sid, call) {
    if (f2fState.studentConnecting || f2fState.studentPc) return;
    f2fState.studentConnecting = true;
    try {
      let localStream;
      f2fState.studentFacingMode = 'user';
      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: f2fState.studentFacingMode },
          audio: true
        });
      } catch {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      f2fState.studentStream = localStream;
      f2fState.studentActive = true;
      f2fState.studentIceIdx = 0;

      const pc = new RTCPeerConnection(F2F_ICE_CONFIG);
      f2fState.studentPc = pc;
      localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));

      if ($('studentF2fLocalVideo')) {
        $('studentF2fLocalVideo').srcObject = localStream;
        $('studentF2fLocalVideo').play().catch(() => {});
      }
      if ($('studentF2fBox')) $('studentF2fBox').classList.remove('hidden');
      if ($('studentF2fStatus')) $('studentF2fStatus').textContent = '📹 Connecting face-to-face...';
      if ($('liveWatchVideo')) $('liveWatchVideo').muted = true;

      let studentRemoteStream = null;
      pc.ontrack = (ev) => {
        if (!studentRemoteStream) {
          studentRemoteStream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream();
        }
        if (!ev.streams || !ev.streams[0]) {
          studentRemoteStream.addTrack(ev.track);
        }
        const vid = $('studentF2fRemoteVideo');
        if (vid) {
          vid.srcObject = studentRemoteStream;
          vid.play().catch(() => {});
        }
      };
      pc.onconnectionstatechange = () => {
        if ($('studentF2fStatus')) {
          const st = pc.connectionState;
          if (st === 'connected') $('studentF2fStatus').textContent = '📹 Connected face-to-face!';
          else if (st === 'failed') $('studentF2fStatus').textContent = '⚠️ Connection failed (network/NAT)';
        }
      };
      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          api(`/api/live/${sid}/call/signal`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'student', type: 'ice', candidate: ev.candidate })
          }).catch(() => {});
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(call.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await api(`/api/live/${sid}/call/signal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'student', type: 'answer', sdp: pc.localDescription })
      });
    } catch (err) {
      showToast(`Camera/Mic permission needed for face-to-face call: ${err.message}`);
      endStudentF2fCall(true);
    } finally {
      f2fState.studentConnecting = false;
    }
  }

  function endStudentF2fCall(notifyServer = true) {
    const sid = liveWatch.sessionId;
    if (f2fState.studentPolling) {
      clearInterval(f2fState.studentPolling);
      f2fState.studentPolling = null;
    }
    if (f2fState.studentPc) {
      try { f2fState.studentPc.close(); } catch {}
      f2fState.studentPc = null;
    }
    if (f2fState.studentStream) {
      f2fState.studentStream.getTracks().forEach((t) => t.stop());
      f2fState.studentStream = null;
    }
    f2fState.studentIceIdx = 0;
    f2fState.studentActive = false;
    f2fState.studentConnecting = false;
    f2fState.studentFacingMode = 'user';
    if ($('studentF2fLocalVideo')) $('studentF2fLocalVideo').srcObject = null;
    if ($('studentF2fRemoteVideo')) $('studentF2fRemoteVideo').srcObject = null;
    if ($('studentF2fBox')) $('studentF2fBox').classList.add('hidden');
    if ($('studentF2fStatus')) $('studentF2fStatus').textContent = '';
    if ($('liveWatchVideo')) $('liveWatchVideo').muted = false;
    if (notifyServer && sid) {
      api(`/api/live/${sid}/call/end`, { method: 'POST' }).catch(() => {});
    }
  }

  async function flipStudentF2fCamera() {
    if (!f2fState.studentActive || !f2fState.studentStream) return;
    const prevFacing = f2fState.studentFacingMode || 'user';
    const nextFacing = prevFacing === 'user' ? 'environment' : 'user';
    try {
      const newTrack = await acquireSwitchedCameraTrack(f2fState.studentStream, nextFacing);
      f2fState.studentFacingMode = nextFacing;
      if ($('studentF2fLocalVideo')) {
        $('studentF2fLocalVideo').srcObject = f2fState.studentStream;
      }
      replacePeerVideoTrack(f2fState.studentPc, newTrack);
      showToast(nextFacing === 'environment' ? 'Switched to Back Camera' : 'Switched to Front Camera');
    } catch (err) {
      f2fState.studentFacingMode = prevFacing;
      showToast(`Could not switch camera: ${err.message}`);
    }
  }

  // Global Live Class Notification Popup
  const notifiedLiveIds = new Set();
  let liveAlertSession = null;

  function playLiveChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      [660, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.08, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.26);
      });
    } catch {
      // ignore audio autoplay restriction
    }
  }

  function showLiveAlertPopup(session) {
    liveAlertSession = session;
    if ($('liveAlertTitle')) $('liveAlertTitle').textContent = session.title || 'Teacher is Live!';
    const metaParts = [session.teacher_name, session.subject_name].filter(Boolean);
    if ($('liveAlertMeta')) {
      $('liveAlertMeta').textContent = metaParts.length
        ? `${metaParts.join(' • ')} — Join live inside StudyVolet!`
        : 'Teacher just went live! Join inside StudyVolet.';
    }
    if ($('liveAlertPopup')) $('liveAlertPopup').classList.remove('hidden');
    playLiveChime();
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(`🔴 LIVE NOW: ${session.title}`, {
          body: metaParts.length ? metaParts.join(' • ') : 'Join live class in StudyVolet!'
        });
      } catch {}
    }
  }

  async function pollLiveAlerts() {
    if (!hasLiveAccess() || state.isAdmin) return;
    try {
      const { liveNow } = await api('/api/live/active-alert');
      if (!Array.isArray(liveNow) || liveNow.length === 0) return;
      const active = liveNow.find((s) => s.is_broadcasting) || liveNow[0];
      if (!active) return;
      if (!notifiedLiveIds.has(active.id) && liveWatch.sessionId !== active.id) {
        notifiedLiveIds.add(active.id);
        showLiveAlertPopup(active);
        loadLiveSessions().catch(() => {});
      }
    } catch {
      // ignore transient poll error
    }
  }

  function flushLiveAppendQueue() {
    const sb = liveWatch.sourceBuffer;
    if (!sb || liveWatch.appending || sb.updating || liveWatch.appendQueue.length === 0) return;
    const nextBuf = liveWatch.appendQueue.shift();
    liveWatch.appending = true;
    try {
      sb.appendBuffer(nextBuf);
    } catch {
      liveWatch.appending = false;
    }
  }

  function populateLiveWatchSwitcher(currentSessionId) {
    const sel = $('liveWatchSwitchSelect');
    if (!sel) return;
    const candidates = (Array.isArray(state.liveSessions) ? state.liveSessions : []).filter(
      (s) => s && (s.is_broadcasting || s.recording_url)
    );
    if (candidates.length <= 1) {
      sel.classList.add('hidden');
      sel.innerHTML = '';
      return;
    }
    sel.innerHTML = '';
    for (const s of candidates) {
      const opt = document.createElement('option');
      opt.value = String(s.id);
      opt.textContent = `${s.is_broadcasting ? '🔴 ' : '▶ '}${s.title}`;
      if (Number(s.id) === Number(currentSessionId)) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.classList.remove('hidden');
  }

  async function openInAppLivePlayer(session) {
    if (!hasLiveAccess()) {
      showToast('Active subscription required to watch live classes.');
      return;
    }
    awardStudyXp('class_join');
    closeInAppLivePlayer();
    if (!acquireLiveAudioFocus()) {
      showToast('Phone call chal rahi hai! Call ke dauran Live nahi chal sakta.');
      return;
    }
    liveWatch.sessionId = session.id;
    liveWatch.session = session;
    liveWatch.isRecordingPlayback = false;
    liveWatch.aborted = false;
    liveWatch.lastSeq = -1;
    liveWatch.appendQueue = [];
    liveWatch.appending = false;
    syncFloatingLiveBar();
    populateLiveWatchSwitcher(session.id);

    if ($('liveWatchBadge')) {
      $('liveWatchBadge').innerHTML = '<span class="live-dot"></span> LIVE IN-APP';
      $('liveWatchBadge').className = 'live-pill live';
    }
    if ($('studentF2fStatus')) $('studentF2fStatus').textContent = '';
    startStudentF2fListen(session.id);
    $('liveWatchTitle').textContent = session.title;
    $('liveWatchViewers').textContent = `👁 ${session.viewer_count || 0} watching`;
    $('liveWatchStatus').textContent = 'Connecting...';
    $('liveWatchPanel').classList.remove('hidden');
    $('liveWatchPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });

    const video = $('liveWatchVideo');
    video.muted = false;
    const safePlayVideo = () => {
      video.play().catch(() => {
        if (!video.muted) {
          video.muted = true;
          video.play().catch(() => {});
          showToast('🔇 Video par tap karke sound unmute karein');
        }
      });
    };
    const fallbackWatch = () => {
      if (liveWatch.aborted) return;
      video.src = `/api/live/${session.id}/stream/watch?t=${Date.now()}`;
      safePlayVideo();
    };

    video.onplaying = () => {
      $('liveWatchStatus').textContent = '● Playing Live';
    };
    video.onwaiting = () => {
      $('liveWatchStatus').textContent = 'Buffering...';
    };
    video.onerror = () => {
      if (!liveWatch.aborted) $('liveWatchStatus').textContent = 'Waiting for teacher stream...';
    };

    try {
      let firstData = await api(`/api/live/${session.id}/stream/chunks?afterSeq=-1&includeInit=1&vid=${encodeURIComponent(liveWatch.viewerId)}`);
      let waitTries = 0;
      while (!liveWatch.aborted && firstData && firstData.active && !firstData.hasInit && waitTries < 20) {
        $('liveWatchStatus').textContent = 'Waiting for teacher video...';
        await new Promise((r) => setTimeout(r, 600));
        if (liveWatch.aborted) return;
        firstData = await api(`/api/live/${session.id}/stream/chunks?afterSeq=-1&includeInit=1&vid=${encodeURIComponent(liveWatch.viewerId)}`);
        waitTries += 1;
      }
      if (liveWatch.aborted) return;
      $('liveWatchViewers').textContent = `👁 ${firstData.viewers || 0} watching`;
      const mime = firstData.mimeType || 'video/webm;codecs=vp8,opus';

      if (firstData.hasInit && firstData.initB64 && window.MediaSource && MediaSource.isTypeSupported(mime)) {
        const ms = new MediaSource();
        liveWatch.mediaSource = ms;
        liveWatch.objectUrl = URL.createObjectURL(ms);
        video.src = liveWatch.objectUrl;

        ms.addEventListener('sourceopen', () => {
          if (liveWatch.aborted || ms.readyState !== 'open') return;
          try {
            const sb = ms.addSourceBuffer(mime);
            liveWatch.sourceBuffer = sb;
            sb.addEventListener('updateend', () => {
              liveWatch.appending = false;
              if (video.buffered.length > 0) {
                const bStart = video.buffered.start(0);
                const bEnd = video.buffered.end(video.buffered.length - 1);
                if (video.currentTime < bStart || bEnd - video.currentTime > 5) {
                  video.currentTime = Math.max(bStart, bEnd - 1.5);
                }
                if (video.currentTime - bStart > 25 && !sb.updating) {
                  try { sb.remove(bStart, video.currentTime - 15); } catch {}
                }
                if (video.paused) safePlayVideo();
              }
              flushLiveAppendQueue();
            });

            liveWatch.appendQueue.push(base64ToUint8Array(firstData.initB64));
            for (const ch of (firstData.chunks || [])) {
              liveWatch.appendQueue.push(base64ToUint8Array(ch.b64));
              liveWatch.lastSeq = Math.max(liveWatch.lastSeq, ch.seq);
            }
            if (firstData.latestSeq > liveWatch.lastSeq) liveWatch.lastSeq = firstData.latestSeq;
            flushLiveAppendQueue();
          } catch {
            fallbackWatch();
          }
        }, { once: true });

        const scheduleNextChunkPoll = () => {
          if (liveWatch.aborted || !liveWatch.sessionId) return;
          liveWatch.chunkTimer = setTimeout(async () => {
            if (liveWatch.aborted || !liveWatch.sessionId) return;
            try {
              const next = await api(`/api/live/${session.id}/stream/chunks?afterSeq=${liveWatch.lastSeq}&vid=${encodeURIComponent(liveWatch.viewerId)}`);
              if (liveWatch.aborted) return;
              $('liveWatchViewers').textContent = `👁 ${next.viewers || 0} watching`;
              if (!next.active) {
                $('liveWatchStatus').textContent = 'Live class ended';
                liveWatch.chunkTimer = null;
                return;
              }
              for (const ch of (next.chunks || [])) {
                liveWatch.appendQueue.push(base64ToUint8Array(ch.b64));
                liveWatch.lastSeq = Math.max(liveWatch.lastSeq, ch.seq);
              }
              flushLiveAppendQueue();
            } catch {
              // ignore transient poll error
            }
            scheduleNextChunkPoll();
          }, 450);
        };
        scheduleNextChunkPoll();
      } else {
        fallbackWatch();
      }
    } catch {
      fallbackWatch();
    }

    liveWatch.pollInterval = setInterval(async () => {
      if (!liveWatch.sessionId || liveWatch.isRecordingPlayback) return;
      try {
        const st = await api(`/api/live/${session.id}/stream/status`);
        const countText = `👁 ${st.viewers || 0} Students`;
        $('liveWatchViewers').textContent = countText;
        if ($('liveWatchViewerBadge')) $('liveWatchViewerBadge').textContent = countText;
        renderLivePollOverlay($('studentPollOverlay'), st.poll, session.id, false);
        renderLiveCommentsList($('studentLiveCommentsList'), $('studentLiveCommentCount'), st.comments || []);
        if (!st.active) {
          $('liveWatchStatus').textContent = 'Live class ended';
        }
      } catch {
        // ignore
      }
    }, 3000);
  }

  function renderLivePollOverlay(container, poll, sessionId, isTeacher) {
    if (!container) return;
    if (!poll || !poll.active) {
      container.classList.add('hidden');
      container.innerHTML = '';
      if (isTeacher && $('livePollCloseActiveBtn')) $('livePollCloseActiveBtn').classList.add('hidden');
      return;
    }
    if (isTeacher && $('livePollCloseActiveBtn')) $('livePollCloseActiveBtn').classList.remove('hidden');

    const total = poll.totalVotes || 0;
    const hasVoted = poll.votedIndex !== null && poll.votedIndex !== undefined;
    container.innerHTML = `
      <div class="live-poll-q">
        <span>📊 ${escapeHtml(poll.question)}</span>
        <span class="muted-text" style="font-size:0.75rem">${total} votes</span>
      </div>
      <div class="live-poll-options">
        ${poll.options.map((opt, idx) => {
          const pct = total > 0 ? Math.round(((opt.votes || 0) / total) * 100) : 0;
          const isVoted = hasVoted && Number(poll.votedIndex) === idx;
          const isCorrect = (isTeacher || hasVoted) && poll.correctIndex === idx;
          const cls = `live-poll-opt-btn${isVoted ? ' voted' : ''}${isCorrect ? ' correct' : ''}`;
          const rightText = (isTeacher || hasVoted) ? `${pct}% (${opt.votes || 0})` : 'Tap';
          const textLabel = opt.text && opt.text !== opt.label ? `${opt.label}: ${opt.text}` : opt.label;
          return `<button type="button" class="${cls}" data-poll-opt="${idx}"><span>${escapeHtml(textLabel)}</span><span>${rightText}</span></button>`;
        }).join('')}
      </div>
    `;
    container.classList.remove('hidden');
    if (!isTeacher) {
      container.querySelectorAll('[data-poll-opt]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (hasVoted) return;
          try {
            const res = await api(`/api/live/${sessionId}/poll/vote`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ optionIndex: Number(btn.dataset.pollOpt) })
            });
            renderLivePollOverlay(container, res.poll, sessionId, false);
            showToast('Vote recorded!');
          } catch (err) {
            showToast(err.message);
          }
        });
      });
    }
  }

  function renderLiveCommentsList(listEl, countEl, comments) {
    if (!listEl) return;
    const arr = Array.isArray(comments) ? comments : [];
    if (countEl) countEl.textContent = `${arr.length} comment${arr.length === 1 ? '' : 's'}`;
    const wasNearBottom = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 40;
    listEl.innerHTML = arr.length === 0
      ? '<div class="muted-text" style="font-size:0.8rem">Abhi koi comment nahi hai. Apna doubt poochhein!</div>'
      : arr.map((c) => `
          <div class="live-comment-item ${c.role === 'teacher' ? 'teacher' : ''}">
            <strong>${escapeHtml(c.author || 'Student')}:</strong> ${escapeHtml(c.text || '')}
          </div>
        `).join('');
    if (wasNearBottom || arr.length <= 3) {
      listEl.scrollTop = listEl.scrollHeight;
    }
  }

  async function submitLiveComment(sessionId, inputEl, listEl, countEl) {
    if (!sessionId || !inputEl) return;
    const text = inputEl.value.trim();
    if (!text) return;
    inputEl.value = '';
    try {
      const res = await api(`/api/live/${sessionId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      renderLiveCommentsList(listEl, countEl, res.comments || []);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function inviteStudentsToLive() {
    const sid = liveBroadcast.sessionId || (getActiveServerBroadcastSession() && getActiveServerBroadcastSession().id);
    if (!sid) {
      showToast('Pehle Live class start karein.');
      return;
    }
    const url = `${window.location.origin}/?live=${sid}`;
    const title = ($('liveBroadcastTitle') && $('liveBroadcastTitle').textContent) || 'StudyVolet Live Class';
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `🔴 Join Live Class now: ${title}`, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url).catch(() => {});
    }
    showToast(`📨 Invite link copied: ${url}`);
  }

  async function enterLandscapeFullscreen(stageEl) {
    if (!stageEl) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        if (screen.orientation && screen.orientation.unlock) {
          try { screen.orientation.unlock(); } catch {}
        }
        return;
      }
      if (stageEl.requestFullscreen) {
        await stageEl.requestFullscreen();
      } else if (stageEl.webkitRequestFullscreen) {
        stageEl.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch {
      showToast('Fullscreen rotate is device browser par limited hai.');
    }
  }

  function openRecordedLivePlayer(session) {
    if (!hasLiveAccess()) {
      showToast('Active subscription required to watch recorded classes.');
      return;
    }
    if (!session.recording_url) {
      showToast('Recording is not available for this session.');
      return;
    }
    closeInAppLivePlayer();
    if (!acquireLiveAudioFocus()) {
      showToast('Phone call chal rahi hai! Call ke dauran class nahi chal sakti.');
      return;
    }
    liveWatch.sessionId = session.id;
    liveWatch.session = session;
    liveWatch.isRecordingPlayback = true;
    liveWatch.aborted = false;
    syncFloatingLiveBar();

    if ($('liveWatchBadge')) {
      $('liveWatchBadge').textContent = '📼 RECORDED';
      $('liveWatchBadge').className = 'live-pill recorded';
    }
    if ($('studentRequestF2fBtn')) $('studentRequestF2fBtn').classList.add('hidden');
    $('liveWatchTitle').textContent = session.title;
    $('liveWatchViewers').textContent = 'Recorded Class';
    $('liveWatchStatus').textContent = 'Playing Recording';
    $('liveWatchPanel').classList.remove('hidden');
    $('liveWatchPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });

    const video = $('liveWatchVideo');
    video.onplaying = () => {
      $('liveWatchStatus').textContent = '▶ Playing Recording';
    };
    video.onwaiting = () => {
      $('liveWatchStatus').textContent = 'Buffering...';
    };
    video.onerror = () => {
      $('liveWatchStatus').textContent = 'Could not load recording';
    };
    video.src = session.recording_url;
    video.play().catch(() => {});
  }

  function closeInAppLivePlayer() {
    endStudentF2fCall(true);
    liveWatch.aborted = true;
    if (liveWatch.pollInterval) {
      clearInterval(liveWatch.pollInterval);
      liveWatch.pollInterval = null;
    }
    if (liveWatch.chunkTimer) {
      clearInterval(liveWatch.chunkTimer);
      liveWatch.chunkTimer = null;
    }
    liveWatch.appendQueue = [];
    liveWatch.appending = false;
    liveWatch.sourceBuffer = null;
    liveWatch.mediaSource = null;
    if (liveWatch.objectUrl) {
      try { URL.revokeObjectURL(liveWatch.objectUrl); } catch {}
      liveWatch.objectUrl = null;
    }
    liveWatch.sessionId = null;
    liveWatch.session = null;
    liveWatch.isRecordingPlayback = false;
    const video = $('liveWatchVideo');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    $('liveWatchPanel').classList.add('hidden');
    releaseLiveAudioFocus();
    syncFloatingLiveBar();
  }

  function renderLiveView() {
    const container = $('liveContainer');
    const empty = $('emptyState');
    if (!hasLiveAccess()) {
      container.innerHTML = '';
      return;
    }
    const q = state.searchQuery.trim().toLowerCase();
    const list = state.liveSessions.filter((l) => {
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        (l.description || '').toLowerCase().includes(q) ||
        (l.teacher_name || '').toLowerCase().includes(q) ||
        (l.subject_name || '').toLowerCase().includes(q)
      );
    });

    $('resultCount').textContent = `${list.length} session${list.length === 1 ? '' : 's'}`;
    container.innerHTML = '';

    const liveBanner = $('liveNowBanner');
    liveBanner.classList.add('hidden');

    if (list.length === 0) {
      empty.classList.remove('hidden');
      $('emptyStateTitle').textContent = 'No live sessions scheduled yet';
      $('emptyStateText').textContent = state.isAdmin
        ? 'Click "🎥 Go Live Directly" to start streaming from this app right now!'
        : 'Check back soon for upcoming live classes!';
      return;
    }
    empty.classList.add('hidden');

    for (const l of list) {
      const card = document.createElement('article');
      card.className = `live-card${l.status === 'live' ? ' is-live' : ''}`;

      const badgeText = l.status === 'live'
        ? '<span class="live-dot"></span> LIVE NOW'
        : (l.status === 'upcoming' ? '🕒 Upcoming' : '📼 Recorded');

      const cleanUrl = safeUrl(l.stream_url || '');
      const ytId = cleanUrl ? extractYouTubeId(cleanUrl) : null;
      const embedUrl = cleanUrl ? extractYouTubeEmbed(cleanUrl) : null;
      const isThisBroadcasting = Boolean(l.is_broadcasting || (liveBroadcast.active && liveBroadcast.sessionId === l.id));
      const liveThumbHtml = buildCardThumbnail({
        kind: 'live',
        title: l.title,
        hint: `${l.subject_name || ''} ${l.category || ''} ${l.title || ''}`,
        imageUrl: ytId ? `https://img.youtube.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg` : '',
        badge: l.status === 'live' ? 'LIVE NOW' : (l.status === 'upcoming' ? 'UPCOMING' : 'RECORDED'),
        subtitle: l.subject_name || l.teacher_name || 'Live Studio',
        compact: Boolean(embedUrl || isDirectVideo)
      });

      const metaBadges = [
        l.subject_name ? `<span class="subject-pill">${escapeHtml(l.subject_icon || '📚')} ${escapeHtml(l.subject_name)}</span>` : '',
        l.teacher_name ? `<span class="type-badge">${escapeHtml(l.teacher_avatar || '👩‍🏫')} ${escapeHtml(l.teacher_name)}</span>` : '',
        isThisBroadcasting ? `<span class="type-badge">👁 ${Number(l.viewer_count || 0)} watching</span>` : ''
      ].filter(Boolean).join('');

      let primaryActionHtml = '';
      if (isThisBroadcasting) {
        primaryActionHtml = `<button type="button" class="btn btn-primary btn-sm" data-lwatch>🔴 Watch Live In-App</button>`;
        if (canBroadcastLive()) {
          primaryActionHtml += ` <button type="button" class="btn btn-danger btn-sm" data-lstop-live-main>⏹ End Live</button>`;
        }
      } else if (l.recording_url) {
        primaryActionHtml = `<button type="button" class="btn btn-primary btn-sm" data-lwatch-rec>▶ Watch Recording</button>`;
        if (state.isAdmin) {
          primaryActionHtml += ` <a class="btn btn-ghost btn-sm" href="${escapeHtml(l.recording_url)}?download=1" download>⬇ Save Video</a>`;
        }
        if (canBroadcastLive()) {
          primaryActionHtml += ` <button type="button" class="btn btn-danger btn-sm" data-ldel-rec>🗑 Delete Recording</button>`;
        }
      } else if (cleanUrl) {
        primaryActionHtml = `<a class="btn btn-primary btn-sm" href="${escapeHtml(cleanUrl)}" target="_blank" rel="noopener noreferrer">${l.status === 'live' ? '🔴 Join Live Class ↗' : 'Open Class Link ↗'}</a>`;
      } else if (l.status === 'live') {
        primaryActionHtml = canBroadcastLive()
          ? `<button type="button" class="btn btn-primary btn-sm" data-lgo-live>🎥 Start Camera/Mic Live</button>`
          : `<span class="muted-text">Teacher is connecting live...</span>`;
      } else {
        primaryActionHtml = canBroadcastLive()
          ? `<button type="button" class="btn btn-ghost btn-sm" data-lgo-live>🎥 Go Live Now</button>`
          : '<span class="muted-text">Starting soon</span>';
      }

      card.innerHTML = `
        ${liveThumbHtml}
        <div class="card-top">
          <span class="live-pill ${escapeHtml(l.status)}">${badgeText}</span>
          <span class="muted-text">${escapeHtml(l.scheduled_at || '')}</span>
        </div>
        <h3 class="card-title">${escapeHtml(l.title)}</h3>
        ${metaBadges ? `<div class="card-badges">${metaBadges}</div>` : ''}
        <p class="card-snippet">${escapeHtml(l.description || '')}</p>
        ${embedUrl ? `<iframe class="live-embed" src="${escapeHtml(embedUrl)}" allowfullscreen></iframe>` : ''}
      ${isDirectVideo ? `<video class="live-embed" controls playsinline preload="metadata" src="${escapeHtml(cleanUrl)}"></video>` : ''}
        <div class="card-footer">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            ${primaryActionHtml}
          </div>
          ${state.isAdmin ? `
            <div class="card-actions">
              ${canBroadcastLive() ? (isThisBroadcasting
                ? `<button class="mini-btn" data-lstop-live title="Stop Broadcast">⏹</button>`
                : `<button class="mini-btn" data-lgo-live title="Go Live Directly">🎥</button>`) : ''}
              <button class="mini-btn" data-ledit title="Edit">✎</button>
              <button class="mini-btn" data-ldel title="Delete">🗑</button>
            </div>
          ` : ''}
        </div>
      `;

      const watchBtn = card.querySelector('[data-lwatch]');
      if (watchBtn) {
        watchBtn.addEventListener('click', () => openInAppLivePlayer(l));
      }
      const watchRecBtn = card.querySelector('[data-lwatch-rec]');
      if (watchRecBtn) {
        watchRecBtn.addEventListener('click', () => openRecordedLivePlayer(l));
      }
      const delRecBtn = card.querySelector('[data-ldel-rec]');
      if (delRecBtn && state.isAdmin) {
        delRecBtn.addEventListener('click', async () => {
          if (!confirm(`Delete recorded video for "${l.title}"?`)) return;
          try {
            await api(`/api/live/${l.id}/recording/delete`, { method: 'POST' });
            showToast('Recorded live video deleted');
            await loadLiveSessions();
            renderLiveView();
          } catch (err) {
            showToast(err.message);
          }
        });
      }

      if (state.isAdmin) {
        card.querySelectorAll('[data-lgo-live]').forEach((btn) => {
          btn.addEventListener('click', () => startInAppBroadcast(l));
        });
        const stopBtn = card.querySelector('[data-lstop-live]');
        if (stopBtn) {
          stopBtn.addEventListener('click', () => stopInAppBroadcast(true, l.id));
        }
        const stopMainBtn = card.querySelector('[data-lstop-live-main]');
        if (stopMainBtn) {
          stopMainBtn.addEventListener('click', () => stopInAppBroadcast(true, l.id));
        }
        card.querySelector('[data-ledit]').addEventListener('click', () => openLiveModal(l));
        card.querySelector('[data-ldel]').addEventListener('click', async () => {
          if (!confirm(`Delete live session "${l.title}"?`)) return;
          if (liveBroadcast.active && liveBroadcast.sessionId === l.id) {
            await stopInAppBroadcast(false);
          }
          await api(`/api/live/${l.id}`, { method: 'DELETE' });
          showToast('Live session deleted');
          await loadLiveSessions();
          renderLiveView();
        });
      }

      container.appendChild(card);
    }
  }

  function renderMaterials() {
    const container = $('materialsContainer');
    const empty = $('emptyState');
    const items = getFilteredMaterials();
    container.className = `materials-grid${state.listView ? ' list-view' : ''}`;
    $('resultCount').textContent = `${items.length} item${items.length === 1 ? '' : 's'}`;

    if (items.length === 0) {
      container.innerHTML = '';
      $('emptyStateTitle').textContent = 'No study material found here yet';
      $('emptyStateText').textContent = state.isAdmin
        ? 'Add lecture notes, upload PDFs/images, or save helpful links.'
        : 'Try clearing your search or choosing another subject.';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    container.innerHTML = '';

    for (const mat of items) {
      const card = document.createElement('article');
      card.className = 'material-card';

      const effStatus = getEffectiveStatus(mat);
      const snippetSource = mat.content
        ? mat.content.replace(/[#>*`[\]]/g, '')
        : (mat.type === 'file' ? `${mat.file_name} (${formatBytes(mat.file_size)})` : mat.url);

      const tagsHtml = mat.tags
        ? mat.tags.split(',').map((t) => t.trim()).filter(Boolean)
            .slice(0, 6)
            .map((t) => `<button type="button" class="tag-chip" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`)
            .join('')
        : '';

      const subjectHtml = mat.subject_name
        ? `<span class="subject-pill" style="border-left: 3px solid ${escapeHtml(mat.subject_color || '#4f46e5')}">${escapeHtml(mat.subject_icon || '📚')} ${escapeHtml(mat.subject_name)}</span>`
        : '';

      const teacherHtml = mat.teacher_name
        ? `<span class="type-badge">${escapeHtml(mat.teacher_avatar || '👩‍🏫')} ${escapeHtml(mat.teacher_name)}</span>`
        : '';

      const privateBadge = !mat.is_public
        ? `<span class="type-badge" title="Only visible to Admin">🔒 Private</span>`
        : '';

      const adminActionsHtml = state.isAdmin
        ? `
          <button class="mini-btn ${mat.pinned ? 'pinned' : ''}" data-action="pin" title="Pin / Unpin">📌</button>
          <button class="mini-btn" data-action="edit" title="Edit">✎</button>
          <button class="mini-btn" data-action="delete" title="Delete">🗑</button>
        `
        : `<span class="muted-text">Read →</span>`;

      const isImageFile = mat.type === 'file' && mat.file_path && /\.(png|jpe?g|webp|gif)$/i.test(mat.file_name || mat.file_path);
      const isPdfFile = mat.type === 'file' && /\.pdf$/i.test(mat.file_name || mat.title || '');
      const matThumbHtml = buildCardThumbnail({
        kind: isPdfFile ? 'pdf' : (mat.type || 'note'),
        title: mat.title,
        hint: `${mat.subject_name || ''} ${mat.tags || ''} ${mat.file_name || ''} ${mat.title || ''}`,
        imageUrl: isImageFile ? `/uploads/${encodeURIComponent(mat.file_path)}` : '',
        icon: mat.subject_icon || '',
        badge: isPdfFile ? 'PDF' : (mat.type === 'link' ? 'LINK' : (mat.type === 'file' ? 'FILE' : 'NOTE')),
        subtitle: mat.subject_name || 'Study Material',
        compact: true
      });

      card.innerHTML = `
        ${matThumbHtml}
        <div class="card-top">
          <div class="card-badges">
            <span class="type-badge">${typeLabel(mat)}</span>
            ${privateBadge}
            ${subjectHtml}
            ${teacherHtml}
          </div>
          <span class="status-pill status-${escapeHtml(effStatus)}">${statusLabel(effStatus)}</span>
        </div>
        <h3 class="card-title">${escapeHtml(mat.title)}</h3>
        <p class="card-snippet">${escapeHtml(snippetSource || 'No description')}</p>
        ${tagsHtml ? `<div class="tags-row">${tagsHtml}</div>` : ''}
        <div class="card-footer">
          <span>${mat.read_count > 0 ? `Read ${mat.read_count}×` : 'New'}</span>
          <div class="card-actions">${adminActionsHtml}</div>
        </div>
      `;

      card.addEventListener('click', (e) => {
        const tagBtn = e.target.closest('[data-tag]');
        if (tagBtn) {
          e.stopPropagation();
          filterByHashtag(tagBtn.dataset.tag);
          return;
        }
        const actionBtn = e.target.closest('[data-action]');
        if (actionBtn && state.isAdmin) {
          e.stopPropagation();
          const action = actionBtn.dataset.action;
          if (action === 'pin') togglePin(mat);
          if (action === 'edit') openMaterialModal(mat);
          if (action === 'delete') confirmDeleteMaterial(mat);
          return;
        }
        openReader(mat.id);
      });

      container.appendChild(card);
    }
  }

  async function togglePin(mat) {
    try {
      const { material } = await api(`/api/materials/${mat.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned: !mat.pinned })
      });
      if (state.activeMaterial && state.activeMaterial.id === mat.id) {
        state.activeMaterial = material;
        updateReaderPinBtn();
      }
      showToast(material.pinned ? 'Pinned for quick revision' : 'Unpinned');
      await loadMaterials();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function confirmDeleteMaterial(mat) {
    if (!confirm(`Delete "${mat.title}"? This cannot be undone.`)) return;
    try {
      await api(`/api/materials/${mat.id}`, { method: 'DELETE' });
      if (state.activeMaterial && state.activeMaterial.id === mat.id) closeReader();
      showToast('Material deleted');
      await Promise.all([loadSubjects(), loadTeachers(), loadMaterials()]);
      if (!$('adminPanelModal').classList.contains('hidden')) await loadAdminOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  // Reader Mode
  function applyReaderPreferences() {
    const overlay = $('readerOverlay');
    const article = $('readerArticle');
    overlay.dataset.readerTheme = state.readerTheme;
    article.className = `reader-article font-${state.readerFont}`;
    article.style.setProperty('--reader-font-size', `${state.readerFontSize}px`);

    document.querySelectorAll('[data-rtheme]').forEach((b) => {
      b.classList.toggle('active', b.dataset.rtheme === state.readerTheme);
    });
    document.querySelectorAll('[data-rfont]').forEach((b) => {
      b.classList.toggle('active', b.dataset.rfont === state.readerFont);
    });
  }

  function updateReaderPinBtn() {
    const mat = state.activeMaterial;
    if (!mat) return;
    const btn = $('readerPinBtn');
    btn.style.opacity = mat.pinned ? '1' : '0.5';
  }

  async function openReader(id) {
    try {
      const { material } = await api(`/api/materials/${id}/view`, { method: 'POST' });
      state.activeMaterial = material;
      const url = new URL(window.location.href);
      url.searchParams.set('material', String(material.id));
      history.replaceState(null, '', url.toString());

      renderReader(material);
      $('readerOverlay').classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      loadMaterials();
    } catch (err) {
      showToast(err.message);
    }
  }

  function closeReader() {
    $('readerOverlay').classList.add('hidden');
    $('readerMediaContainer').innerHTML = '';
    state.activeMaterial = null;
    document.body.style.overflow = '';
    const url = new URL(window.location.href);
    if (url.searchParams.has('material')) {
      url.searchParams.delete('material');
      history.replaceState(null, '', url.toString());
    }
  }

  async function renderReader(mat) {
    applyReaderPreferences();
    $('readerTitle').textContent = mat.title;
    $('readerTypeBadge').textContent = typeLabel(mat);
    $('readerStatusSelect').value = getEffectiveStatus(mat);

    const pill = $('readerSubjectPill');
    if (mat.subject_name) {
      pill.textContent = `${mat.subject_icon || '📚'} ${mat.subject_name}`;
      pill.classList.remove('hidden');
    } else {
      pill.classList.add('hidden');
    }

    const rTime = readingTimeText(mat.content);
    const teacherPart = mat.teacher_name ? `By ${mat.teacher_name}` : '';
    $('readerReadInfo').textContent = [teacherPart, rTime, `Opened ${mat.read_count}×`].filter(Boolean).join(' • ');

    const tagsEl = $('readerTags');
    tagsEl.innerHTML = mat.tags
      ? mat.tags.split(',').map((t) => t.trim()).filter(Boolean)
          .map((t) => `<button type="button" class="tag-chip" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join('')
      : '';
    tagsEl.querySelectorAll('[data-tag]').forEach((btn) => {
      btn.addEventListener('click', () => filterByHashtag(btn.dataset.tag));
    });

    updateReaderPinBtn();

    const media = $('readerMediaContainer');
    media.innerHTML = '';

    if (mat.type === 'file' && mat.file_path) {
      const fileUrl = `/uploads/${encodeURIComponent(mat.file_path)}`;
      const dlUrl = `${fileUrl}?download=1&name=${encodeURIComponent(mat.file_name || 'file')}`;
      const mime = (mat.file_mime || '').toLowerCase();
      const lowerName = (mat.file_name || '').toLowerCase();
      const canDownload = state.isAdmin || state.settings.allow_downloads;

      const banner = document.createElement('div');
      banner.className = 'file-banner';
      banner.innerHTML = `
        <div>
          <strong>${escapeHtml(mat.file_name)}</strong>
          <div class="muted-text">${formatBytes(mat.file_size)} • ${escapeHtml(mat.file_mime || 'File')}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn-ghost btn-sm" href="${fileUrl}" target="_blank" rel="noopener">Open in New Tab ↗</a>
          ${canDownload ? `<a class="btn btn-primary btn-sm" href="${dlUrl}">⬇ Download</a>` : ''}
        </div>
      `;
      media.appendChild(banner);

      if (mime === 'application/pdf' || lowerName.endsWith('.pdf')) {
        const frame = document.createElement('iframe');
        frame.className = 'pdf-frame';
        frame.src = fileUrl;
        frame.title = mat.title;
        media.appendChild(frame);
      } else if (mime.startsWith('image/')) {
        const img = document.createElement('img');
        img.className = 'reader-image lazy-img';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = mat.title;
        img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
        img.addEventListener('error', () => img.classList.add('is-loaded'), { once: true });
        img.src = fileUrl;
        media.appendChild(img);
      } else if (
        mime.startsWith('text/') ||
        /\.(txt|md|csv|json|py|js|c|cpp|java|html|css)$/i.test(lowerName)
      ) {
        try {
          const resp = await fetch(fileUrl);
          const fileText = await resp.text();
          const box = document.createElement('div');
          box.className = 'markdown-body';
          box.innerHTML = lowerName.endsWith('.md')
            ? renderMarkdown(fileText)
            : `<pre><code>${escapeHtml(fileText)}</code></pre>`;
          media.appendChild(box);
        } catch {
          // ignore
        }
      }
    } else if (mat.type === 'link' && mat.url) {
      const clean = safeUrl(mat.url);
      if (clean) {
        const banner = document.createElement('div');
        banner.className = 'link-banner';
        banner.innerHTML = `
          <div style="min-width:0;flex:1">
            <strong>Saved Resource Link</strong>
            <div class="muted-text" style="word-break:break-all">${escapeHtml(clean)}</div>
          </div>
          <a class="btn btn-primary btn-sm" href="${escapeHtml(clean)}" target="_blank" rel="noopener noreferrer">Open Resource ↗</a>
        `;
        media.appendChild(banner);

        const embedUrl = extractYouTubeEmbed(clean);
        if (embedUrl) {
          const iframe = document.createElement('iframe');
          iframe.className = 'video-embed';
          iframe.src = embedUrl;
          iframe.allowFullscreen = true;
          media.appendChild(iframe);
        }
      }
    }

    const bodyEl = $('readerBody');
    if (mat.content && mat.content.trim()) {
      const heading = mat.type !== 'note' ? '<h3>Study Notes</h3>' : '';
      bodyEl.innerHTML = heading + renderMarkdown(mat.content);
    } else if (mat.type === 'note') {
      bodyEl.innerHTML = '<p class="muted-text">This note has no text content yet.</p>';
    } else {
      bodyEl.innerHTML = '<p class="muted-text">No additional study notes attached.</p>';
    }
  }

  // Material Modal
  function switchMaterialTab(type) {
    $('materialType').value = type;
    document.querySelectorAll('#materialTypeTabs .tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === type);
    });
    $('fileSection').classList.toggle('hidden', type !== 'file');
    $('linkSection').classList.toggle('hidden', type !== 'link');
    $('contentLabel').textContent =
      type === 'note'
        ? 'Study Notes (Markdown supported)'
        : 'Personal Summary / Key Takeaways (optional)';
  }

  function openMaterialModal(existing = null) {
    if (!state.isAdmin) return;
    $('formError').classList.add('hidden');
    $('noteLivePreview').classList.add('hidden');
    $('matContent').classList.remove('hidden');
    $('togglePreviewBtn').textContent = 'Preview';
    $('matFile').value = '';
    $('selectedFileName').textContent = 'Tap to choose a PDF, image, slides, or text file';
    populateSelects();

    if (existing) {
      $('materialModalTitle').textContent = 'Edit Study Material';
      $('editMaterialId').value = String(existing.id);
      $('materialTypeTabs').classList.add('hidden');
      switchMaterialTab(existing.type);
      if (existing.type === 'file') $('fileSection').classList.add('hidden');
      $('matTitle').value = existing.title;
      $('matSubject').value = existing.subject_id ? String(existing.subject_id) : '';
      $('matTeacher').value = existing.teacher_id ? String(existing.teacher_id) : '';
      $('matUrl').value = existing.url || '';
      $('matContent').value = existing.content || '';
      $('matTags').value = existing.tags || '';
      $('matStatus').value = existing.status || 'to_read';
      $('matPinned').checked = Boolean(existing.pinned);
      $('matPublic').checked = existing.is_public !== 0;
    } else {
      $('materialModalTitle').textContent = 'Add Study Material';
      $('editMaterialId').value = '';
      $('materialTypeTabs').classList.remove('hidden');
      switchMaterialTab('note');
      $('matTitle').value = '';
      $('matSubject').value = state.view.startsWith('subject:') && state.view !== 'subject:uncategorized'
        ? state.view.split(':')[1] : '';
      $('matTeacher').value = state.view.startsWith('teacher:') ? state.view.split(':')[1] : '';
      $('matUrl').value = '';
      $('matContent').value = '';
      $('matTags').value = '';
      $('matStatus').value = 'to_read';
      $('matPinned').checked = false;
      $('matPublic').checked = true;
    }

    $('materialModal').classList.remove('hidden');
    $('matTitle').focus();
  }

  function sendUploadXhr(url, body, headers, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.withCredentials = true;
      xhr.timeout = 120000;
      for (const [k, v] of Object.entries(headers)) {
        if (v !== undefined && v !== null) xhr.setRequestHeader(k, String(v));
      }
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && typeof onProgress === 'function') {
          onProgress(ev.loaded, ev.total);
        }
      };
      xhr.onload = () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText || '{}'); } catch {}
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data.error || `Upload failed (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error('Network error during upload.'));
      xhr.ontimeout = () => reject(new Error('Upload timed out.'));
      xhr.send(body);
    });
  }

  async function fastRawUpload(file, { extraHeaders = {}, onProgress = null } = {}) {
    const startedAt = Date.now();
    const baseHeaders = {
      'Content-Type': 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name || 'upload.bin')
    };
    if (file.type) baseHeaders['X-File-Mime'] = file.type;
    for (const [k, v] of Object.entries(extraHeaders)) {
      if (v !== undefined && v !== null) {
        baseHeaders[k] = encodeURIComponent(String(v));
      }
    }

    const reportProgress = (loadedBytes) => {
      if (typeof onProgress !== 'function') return;
      const total = Math.max(1, file.size || 1);
      const pct = Math.min(100, Math.round((loadedBytes / total) * 100));
      const elapsedSec = Math.max(0.1, (Date.now() - startedAt) / 1000);
      const mbps = (loadedBytes / (1024 * 1024) / elapsedSec).toFixed(1);
      onProgress(pct, mbps, loadedBytes, total);
    };

    const CHUNK_SIZE = 4 * 1024 * 1024;
    if (file.size <= CHUNK_SIZE) {
      return sendUploadXhr('/api/upload/raw', file, baseHeaders, (loaded) => reportProgress(loaded));
    }

    const uploadId = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    let uploadedSoFar = 0;
    let lastResult = null;

    for (let idx = 0; idx < totalChunks; idx += 1) {
      const start = idx * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const slice = file.slice(start, end);
      const isLast = idx === totalChunks - 1;
      const chunkHeaders = {
        ...baseHeaders,
        'X-Upload-Id': uploadId,
        'X-Chunk-Index': String(idx),
        'X-Total-Chunks': String(totalChunks),
        'X-Is-Last': isLast ? '1' : '0'
      };

      let attempt = 0;
      while (true) {
        try {
          lastResult = await sendUploadXhr('/api/upload/chunk', slice, chunkHeaders, (loaded) => {
            reportProgress(uploadedSoFar + loaded);
          });
          break;
        } catch (err) {
          attempt += 1;
          if (attempt >= 3) throw err;
          await new Promise((r) => setTimeout(r, 800 * attempt));
        }
      }
      uploadedSoFar = end;
      reportProgress(uploadedSoFar);
    }
    return lastResult;
  }

  async function handleMaterialSubmit(e) {
    e.preventDefault();
    const errEl = $('formError');
    errEl.classList.add('hidden');

    const editId = $('editMaterialId').value;
    const type = $('materialType').value;
    const title = $('matTitle').value.trim();
    const subjectId = $('matSubject').value;
    const teacherId = $('matTeacher').value;
    const content = $('matContent').value;
    const url = $('matUrl').value.trim();
    const tags = $('matTags').value.trim();
    const status = $('matStatus').value;
    const pinned = $('matPinned').checked;
    const isPublic = $('matPublic').checked;

    const btn = $('saveMaterialBtn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      let saved;
      if (editId) {
        const res = await api(`/api/materials/${editId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            subject_id: subjectId || null,
            teacher_id: teacherId || null,
            content,
            url: type === 'link' ? url : undefined,
            tags,
            status,
            pinned,
            is_public: isPublic
          })
        });
        saved = res.material;
      } else if (type === 'file') {
        const file = $('matFile').files[0];
        if (!file) throw new Error('Please choose a file to upload.');
        const progWrap = $('matUploadProgressWrap');
        const progBar = $('matUploadProgressBar');
        const progText = $('matUploadProgressText');
        if (progWrap) progWrap.classList.remove('hidden');
        if (progBar) progBar.style.width = '0%';
        const res = await fastRawUpload(file, {
          extraHeaders: {
            'X-Create-Material': '1',
            'X-Title': title || file.name,
            'X-Subject-Id': subjectId,
            'X-Teacher-Id': teacherId,
            'X-Content': content,
            'X-Tags': tags,
            'X-Status': status,
            'X-Pinned': String(pinned),
            'X-Is-Public': String(isPublic)
          },
          onProgress: (pct, mbps) => {
            if (progBar) progBar.style.width = `${pct}%`;
            if (progText) progText.textContent = `Uploading... ${pct}% (${mbps} MB/s)`;
          }
        });
        if (progWrap) progWrap.classList.add('hidden');
        saved = res.material;
      } else {
        const res = await api('/api/materials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type,
            title,
            subject_id: subjectId || null,
            teacher_id: teacherId || null,
            content,
            url,
            tags,
            status,
            pinned,
            is_public: isPublic
          })
        });
        saved = res.material;
      }

      $('materialModal').classList.add('hidden');
      showToast(editId ? 'Material updated' : 'Saved to StudyVolet!');
      await Promise.all([loadSubjects(), loadTeachers(), loadMaterials()]);

      if (state.activeMaterial && saved && state.activeMaterial.id === saved.id) {
        state.activeMaterial = saved;
        renderReader(saved);
      }
      if (!$('adminPanelModal').classList.contains('hidden')) await loadAdminOverview();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Material';
    }
  }

  // Subject Modal
  function openSubjectModal(existing = null) {
    if (!state.isAdmin) return;
    $('subjectError').classList.add('hidden');
    if (existing) {
      $('subjectModalTitle').textContent = 'Edit Subject';
      $('editSubjectId').value = String(existing.id);
      $('subName').value = existing.name;
      $('subIcon').value = existing.icon || '📚';
      $('subColor').value = existing.color || '#4f46e5';
      $('deleteSubjectBtn').classList.remove('hidden');
    } else {
      $('subjectModalTitle').textContent = 'New Subject';
      $('editSubjectId').value = '';
      $('subName').value = '';
      $('subIcon').value = '📚';
      $('subColor').value = '#4f46e5';
      $('deleteSubjectBtn').classList.add('hidden');
    }
    $('subjectModal').classList.remove('hidden');
    $('subName').focus();
  }

  async function handleSubjectSubmit(e) {
    e.preventDefault();
    const errEl = $('subjectError');
    errEl.classList.add('hidden');
    const editId = $('editSubjectId').value;
    const payload = {
      name: $('subName').value.trim(),
      icon: $('subIcon').value.trim() || '📚',
      color: $('subColor').value
    };
    try {
      if (editId) {
        await api(`/api/subjects/${editId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        showToast('Subject updated');
      } else {
        await api('/api/subjects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        showToast('Subject created');
      }
      $('subjectModal').classList.add('hidden');
      await Promise.all([loadSubjects(), loadMaterials()]);
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  async function handleDeleteSubject() {
    const id = $('editSubjectId').value;
    if (!id) return;
    if (!confirm('Delete this subject? Materials will move to Uncategorized.')) return;
    try {
      await api(`/api/subjects/${id}`, { method: 'DELETE' });
      $('subjectModal').classList.add('hidden');
      if (state.view === `subject:${id}`) state.view = 'all';
      showToast('Subject removed');
      await Promise.all([loadSubjects(), loadMaterials()]);
    } catch (err) {
      $('subjectError').textContent = err.message;
      $('subjectError').classList.remove('hidden');
    }
  }

  // Teacher Modal
  function openTeacherModal(existing = null) {
    if (!state.isAdmin) return;
    $('teacherError').classList.add('hidden');
    if (existing) {
      $('teacherModalTitle').textContent = 'Edit Teacher';
      $('editTeacherId').value = String(existing.id);
      $('teachName').value = existing.name;
      $('teachAvatar').value = existing.avatar || '👨‍🏫';
      $('teachSubject').value = existing.subject || '';
      $('teachSection').value = existing.section || 'general';
      $('teachLanguage').value = existing.language || 'English';
      $('teachQual').value = existing.qualification || '';
      $('teachBio').value = existing.bio || '';
      $('teachUrl').value = existing.contact_url || '';
      $('teachTelegram').value = existing.telegram_url || '';
      $('teachTwitter').value = existing.twitter_url || '';
      $('deleteTeacherBtn').classList.remove('hidden');
    } else {
      $('teacherModalTitle').textContent = 'Add Teacher';
      $('editTeacherId').value = '';
      $('teachName').value = '';
      $('teachAvatar').value = '👨‍🏫';
      $('teachSubject').value = '';
      $('teachSection').value = state.teacherSectionFilter !== 'all' ? state.teacherSectionFilter : 'general';
      $('teachLanguage').value = 'Hindi';
      $('teachQual').value = '';
      $('teachBio').value = '';
      $('teachUrl').value = '';
      $('teachTelegram').value = '';
      $('teachTwitter').value = '';
      $('deleteTeacherBtn').classList.add('hidden');
    }
    $('teacherModal').classList.remove('hidden');
    $('teachName').focus();
  }

  async function handleTeacherSubmit(e) {
    e.preventDefault();
    const errEl = $('teacherError');
    errEl.classList.add('hidden');
    const editId = $('editTeacherId').value;
    const payload = {
      name: $('teachName').value.trim(),
      avatar: $('teachAvatar').value.trim() || '👩‍🏫',
      subject: $('teachSubject').value.trim(),
      section: $('teachSection').value,
      language: $('teachLanguage').value,
      qualification: $('teachQual').value.trim(),
      bio: $('teachBio').value.trim(),
      contact_url: $('teachUrl').value.trim(),
      telegram_url: $('teachTelegram').value.trim(),
      twitter_url: $('teachTwitter').value.trim()
    };
    try {
      if (editId) {
        await api(`/api/teachers/${editId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        showToast('Teacher updated');
      } else {
        await api('/api/teachers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        showToast('Teacher added!');
      }
      $('teacherModal').classList.add('hidden');
      await Promise.all([loadTeachers(), loadMaterials()]);
      if (!$('adminPanelModal').classList.contains('hidden')) await loadAdminOverview();
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  async function handleDeleteTeacher() {
    const id = $('editTeacherId').value;
    if (!id) return;
    if (!confirm('Delete this teacher profile? Their materials will still stay in the library.')) return;
    try {
      await api(`/api/teachers/${id}`, { method: 'DELETE' });
      $('teacherModal').classList.add('hidden');
      if (state.view === `teacher:${id}`) selectView('teachers');
      showToast('Teacher removed');
      await Promise.all([loadTeachers(), loadMaterials()]);
    } catch (err) {
      $('teacherError').textContent = err.message;
      $('teacherError').classList.remove('hidden');
    }
  }

  // Live Session Modal
  function openLiveModal(existing = null) {
    if (!state.isAdmin) return;
    $('liveError').classList.add('hidden');
    populateSelects();
    if (existing) {
      $('liveModalTitle').textContent = 'Edit Live Class / Session';
      $('editLiveId').value = String(existing.id);
      $('liveTitle').value = existing.title;
      $('liveSubject').value = existing.subject_id ? String(existing.subject_id) : '';
      $('liveTeacher').value = existing.teacher_id ? String(existing.teacher_id) : '';
      $('liveStatus').value = existing.status || 'upcoming';
      $('liveSchedule').value = existing.scheduled_at || '';
      $('liveUrl').value = existing.stream_url || '';
      $('liveDesc').value = existing.description || '';
      $('deleteLiveBtn').classList.remove('hidden');
    } else {
      $('liveModalTitle').textContent = 'Add Live Class / Session';
      $('editLiveId').value = '';
      $('liveTitle').value = '';
      $('liveSubject').value = '';
      $('liveTeacher').value = '';
      $('liveStatus').value = 'live';
      $('liveSchedule').value = 'Live Now';
      $('liveUrl').value = '';
      $('liveDesc').value = '';
      $('deleteLiveBtn').classList.add('hidden');
    }
    $('liveModal').classList.remove('hidden');
    $('liveTitle').focus();
  }

  async function saveLiveSessionFromModal(goLiveImmediately = false) {
    const errEl = $('liveError');
    errEl.classList.add('hidden');
    const editId = $('editLiveId').value;
    const payload = {
      title: $('liveTitle').value.trim(),
      subject_id: $('liveSubject').value || null,
      teacher_id: $('liveTeacher').value || null,
      status: goLiveImmediately ? 'live' : $('liveStatus').value,
      scheduled_at: $('liveSchedule').value.trim(),
      stream_url: $('liveUrl').value.trim(),
      description: $('liveDesc').value.trim()
    };
    if (!payload.title) {
      errEl.textContent = 'Session title is required.';
      errEl.classList.remove('hidden');
      return;
    }
    try {
      let savedSession;
      if (editId) {
        const res = await api(`/api/live/${editId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        savedSession = res.session;
        showToast('Live session updated');
      } else {
        const res = await api('/api/live', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        savedSession = res.session;
        showToast('Live session saved!');
      }
      $('liveModal').classList.add('hidden');
      await loadLiveSessions();
      if (state.view === 'live') renderLiveView();
      if (!$('adminPanelModal').classList.contains('hidden')) await loadAdminOverview();
      if (goLiveImmediately && savedSession) {
        if (state.view !== 'live') selectView('live');
        const autoRecord = $('liveAutoRecord') ? $('liveAutoRecord').checked : true;
        await startInAppBroadcast(savedSession, { record: autoRecord });
      }
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  async function handleLiveSubmit(e) {
    e.preventDefault();
    await saveLiveSessionFromModal(false);
  }

  async function handleDeleteLive() {
    const id = $('editLiveId').value;
    if (!id) return;
    if (!confirm('Delete this live session?')) return;
    try {
      await api(`/api/live/${id}`, { method: 'DELETE' });
      $('liveModal').classList.add('hidden');
      showToast('Live session deleted');
      await loadLiveSessions();
      if (state.view === 'live') renderLiveView();
    } catch (err) {
      $('liveError').textContent = err.message;
      $('liveError').classList.remove('hidden');
    }
  }

  // Video / Marathon Modal
  function openVideoModal(existing = null) {
    if (!state.isAdmin) return;
    $('videoError').classList.add('hidden');
    populateSelects();
    if (existing) {
      $('videoModalTitle').textContent = 'Edit Long Video / Marathon';
      $('editVideoId').value = String(existing.id);
      $('vidTitle').value = existing.title;
      $('vidCategory').value = existing.category || 'medical';
      $('vidBranch').value = existing.branch || '';
      $('vidLanguage').value = existing.language || 'English';
      $('vidTeacher').value = existing.teacher_id ? String(existing.teacher_id) : '';
      $('vidDurationType').value = existing.duration_type || 'marathon';
      $('vidDurationLabel').value = existing.duration_label || '';
      $('vidSubject').value = existing.subject_id ? String(existing.subject_id) : '';
      $('vidTags').value = existing.tags || '';
      $('vidUrl').value = existing.video_url || '';
      $('vidDesc').value = existing.description || '';
      $('deleteVideoBtn').classList.remove('hidden');
    } else {
      $('videoModalTitle').textContent = 'Add Long Video / Marathon';
      $('editVideoId').value = '';
      $('vidTitle').value = '';
      $('vidCategory').value = state.videoCatFilter !== 'all' ? state.videoCatFilter : 'medical';
      $('vidBranch').value = '';
      $('vidLanguage').value = state.videoLangFilter !== 'all' ? state.videoLangFilter : 'English';
      $('vidTeacher').value = '';
      $('vidDurationType').value = 'marathon';
      $('vidDurationLabel').value = '';
      $('vidSubject').value = '';
      $('vidTags').value = '';
      $('vidUrl').value = '';
      $('vidDesc').value = '';
      $('deleteVideoBtn').classList.add('hidden');
    }
    if ($('vidFile')) $('vidFile').value = '';
    if ($('selectedVideoFileName')) $('selectedVideoFileName').textContent = 'Tap to upload Video directly (MP4 / WebM / MOV)';
    if ($('vidUploadProgressWrap')) $('vidUploadProgressWrap').classList.add('hidden');
    $('videoModal').classList.remove('hidden');
    $('vidTitle').focus();
  }

  async function handleVideoSubmit(e) {
    e.preventDefault();
    const errEl = $('videoError');
    errEl.classList.add('hidden');
    const editId = $('editVideoId').value;
    const vidFile = $('vidFile') && $('vidFile').files ? $('vidFile').files[0] : null;
    let videoUrl = $('vidUrl').value.trim();

    try {
      if (vidFile) {
        const progWrap = $('vidUploadProgressWrap');
        const progBar = $('vidUploadProgressBar');
        const progText = $('vidUploadProgressText');
        if (progWrap) progWrap.classList.remove('hidden');
        if (progBar) progBar.style.width = '0%';
        const up = await fastRawUpload(vidFile, {
          onProgress: (pct, mbps) => {
            if (progBar) progBar.style.width = `${pct}%`;
            if (progText) progText.textContent = `Uploading video... ${pct}% (${mbps} MB/s)`;
          }
        });
        videoUrl = up.url;
        $('vidUrl').value = videoUrl;
        if (progWrap) progWrap.classList.add('hidden');
      }
      if (!videoUrl) {
        throw new Error('Please upload a video file or enter a video URL.');
      }
      const payload = {
        title: $('vidTitle').value.trim(),
        category: $('vidCategory').value,
        branch: $('vidBranch').value.trim(),
        language: $('vidLanguage').value,
        teacher_id: $('vidTeacher').value || null,
        duration_type: $('vidDurationType').value,
        duration_label: $('vidDurationLabel').value.trim(),
        subject_id: $('vidSubject').value || null,
        tags: $('vidTags').value.trim(),
        video_url: videoUrl,
        description: $('vidDesc').value.trim()
      };
      if (editId) {
        await api(`/api/videos/${editId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        showToast('Video updated');
      } else {
        await api('/api/videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        showToast('Marathon / Video added!');
      }
      $('videoModal').classList.add('hidden');
      await Promise.all([loadTeachers(), loadVideos()]);
      if (!$('adminPanelModal').classList.contains('hidden')) await loadAdminOverview();
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  async function handleDeleteVideo() {
    const id = $('editVideoId').value;
    if (!id) return;
    if (!confirm('Delete this marathon / video?')) return;
    try {
      await api(`/api/videos/${id}`, { method: 'DELETE' });
      $('videoModal').classList.add('hidden');
      showToast('Video deleted');
      await Promise.all([loadTeachers(), loadVideos()]);
    } catch (err) {
      $('videoError').textContent = err.message;
      $('videoError').classList.remove('hidden');
    }
  }

  // Auth + Forgot Password
  function switchStaffLoginTab(tabName) {
    document.querySelectorAll('#staffAuthTabs .tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.stafftab === tabName);
    });
    const isTeacher = tabName === 'teacher';
    $('loginForm').classList.toggle('hidden', isTeacher);
    $('recoverForm').classList.add('hidden');
    if ($('teacherAuthPanel')) $('teacherAuthPanel').classList.toggle('hidden', !isTeacher);
    $('loginError').classList.add('hidden');
    if ($('teacherLoginError')) $('teacherLoginError').classList.add('hidden');
    if ($('teacherReqError')) $('teacherReqError').classList.add('hidden');
    $('loginModalTitle').textContent = isTeacher ? '👩‍🏫 Teacher ID Portal' : '🔐 Admin Login';
  }

  function showLoginView(showRecover = false) {
    switchStaffLoginTab('admin');
    $('loginError').classList.add('hidden');
    $('recoverError').classList.add('hidden');
    $('loginForm').classList.toggle('hidden', showRecover);
    $('recoverForm').classList.toggle('hidden', !showRecover);
    $('loginModalTitle').textContent = showRecover ? '🛟 Reset Admin Password' : '🔐 Admin & Teacher Portal';
    if (showRecover) $('recoverKeyInput').focus();
    else $('loginPassword').focus();
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const errEl = $('loginError');
    errEl.classList.add('hidden');
    try {
      const loginData = await api('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: $('loginPassword').value })
      });
      $('loginPassword').value = '';
      $('loginModal').classList.add('hidden');
      state.isAdmin = true;
      state.staffRole = (loginData && loginData.role) || 'admin';
      updateAuthUI();
      updateStudentUI();
      showToast('Signed in as Admin');
      await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadVideos(), loadMaterials()]);
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  async function handleRecoverSubmit(e) {
    e.preventDefault();
    const errEl = $('recoverError');
    errEl.classList.add('hidden');
    try {
      await api('/api/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recoveryKey: $('recoverKeyInput').value.trim(),
          newPassword: $('recoverNewPassInput').value
        })
      });
      $('recoverKeyInput').value = '';
      $('recoverNewPassInput').value = '';
      $('loginModal').classList.add('hidden');
      state.isAdmin = true;
      updateAuthUI();
      updateStudentUI();
      showToast('Password reset! Signed in as Admin.');
      await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadVideos(), loadMaterials()]);
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  const ADMIN_IDLE_TIMEOUT_MS = 3 * 60 * 1000;
  const ADMIN_BG_LOCK_MS = 15 * 1000;
  let adminIdleTimer = null;
  let adminBgTimer = null;
  let lastAdminActivityTs = 0;

  function clearAdminAutoLockTimers() {
    if (adminIdleTimer) {
      clearTimeout(adminIdleTimer);
      adminIdleTimer = null;
    }
    if (adminBgTimer) {
      clearTimeout(adminBgTimer);
      adminBgTimer = null;
    }
  }

  function hideAllAdminModals() {
    ['adminPanelModal', 'materialModal', 'subjectModal', 'teacherModal', 'liveModal', 'videoModal', 'passwordModal'].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
  }

  async function lockAndLogoutAdmin(message = 'Admin Panel auto-hidden, locked & logged out') {
    clearAdminAutoLockTimers();
    hideAllAdminModals();
    const wasAdmin = state.isAdmin;
    state.isAdmin = false;
    state.staffRole = '';
    updateAuthUI();
    updateStudentUI();
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch (_) {
      // Ignore network errors during auto-lock logout; local state is already locked
    }
    if (wasAdmin) {
      showToast(message);
      await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadVideos(), loadMaterials()]);
    }
  }

  function resetAdminAutoLockTimer() {
    if (!state.isAdmin) return;
    const now = Date.now();
    if (adminIdleTimer && now - lastAdminActivityTs < 5000) return;
    lastAdminActivityTs = now;
    if (adminIdleTimer) clearTimeout(adminIdleTimer);
    adminIdleTimer = setTimeout(() => {
      if (liveBroadcast.active) {
        resetAdminAutoLockTimer();
        return;
      }
      lockAndLogoutAdmin('Admin Panel auto-hidden & locked due to inactivity');
    }, ADMIN_IDLE_TIMEOUT_MS);
  }

  async function handleLogout() {
    await lockAndLogoutAdmin('Switched to Student Public View');
  }

  // Full Admin Panel
  function switchAdminTab(tabName) {
    document.querySelectorAll('#adminPanelTabs .tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.atab === tabName);
    });
    document.querySelectorAll('.atab-pane').forEach((p) => {
      p.classList.toggle('hidden', p.id !== `atab-${tabName}`);
    });
  }

  async function openAdminPanel(defaultTab = 'overview') {
    if (!state.isAdmin) {
      showToast('Admin access required');
      return;
    }
    switchAdminTab(defaultTab);
    $('adminPanelModal').classList.remove('hidden');
    try {
      await loadAdminOverview();
    } catch (err) {
      showToast(err.message || 'Failed to load Admin Panel');
    }
  }

  async function loadAdminOverview() {
    const [data, subData, botData, smsData, fbData, teacherReqData] = await Promise.all([
      api('/api/admin/overview'),
      api('/api/admin/subscriptions').catch(() => ({ subscriptions: [], activationKeys: [] })),
      api('/api/admin/bot').catch(() => ({ botSettings: {}, confirmations: [] })),
      api('/api/admin/sms-key').catch(() => null),
      api('/api/admin/firebase-config').catch(() => null),
      api('/api/admin/teacher-requests').catch(() => ({ requests: [], teachers: [] }))
    ]);
    state.adminOverview = data;
    state.adminSubscriptions = subData.subscriptions || [];
    state.adminActivationKeys = subData.activationKeys || [];
    state.adminBotSettings = botData.botSettings || {};
    state.adminBotConfirmations = botData.confirmations || [];
    state.adminTeacherRequests = (teacherReqData && teacherReqData.requests) || [];
    state.adminActiveTeachers = (teacherReqData && teacherReqData.teachers) || [];
    if (smsData && $('smsGatewayStatus')) {
      $('smsGatewayStatus').textContent = smsData.configured
        ? `✅ Active (${smsData.provider.toUpperCase()})`
        : '⚠️ Not configured (Demo OTP mode)';
      if ($('smsProviderSelect')) $('smsProviderSelect').value = smsData.provider || 'fast2sms';
      if ($('smsWebhookUrlInput')) $('smsWebhookUrlInput').value = smsData.webhookUrl || '';
    }
    if (fbData && $('firebaseGatewayStatus')) {
      $('firebaseGatewayStatus').textContent = fbData.enabled
        ? `✅ Active (${fbData.config.projectId})`
        : '⚠️ Not configured';
      if (fbData.config) {
        if ($('firebaseApiKeyInput')) $('firebaseApiKeyInput').value = fbData.config.apiKey || '';
        if ($('firebaseAuthDomainInput')) $('firebaseAuthDomainInput').value = fbData.config.authDomain || '';
        if ($('firebaseProjectIdInput')) $('firebaseProjectIdInput').value = fbData.config.projectId || '';
        if ($('firebaseAppIdInput')) $('firebaseAppIdInput').value = fbData.config.appId || '';
      }
    }
    renderAdminOverview();
    renderAdminTable();
    renderAdminSubscriptions();
    renderAdminBot();
    renderAdminTeacherRequests();
  }

  function renderAdminTeacherRequests() {
    const reqBody = $('adminTeacherReqBody');
    const activeBody = $('adminActiveTeachersBody');
    if (reqBody) {
      reqBody.innerHTML = '';
      const rows = state.adminTeacherRequests || [];
      if (rows.length === 0) {
        reqBody.innerHTML = '<tr><td colspan="6" class="muted-text">No teacher requests yet.</td></tr>';
      }
      for (const r of rows) {
        const tr = document.createElement('tr');
        const verifyLabel = r.verify_method === 'email'
          ? (r.email_verified ? '📧 Email Verified' : '📧 Email Pending')
          : (r.bot_verified ? '🤖 Bot Verified' : '🤖 Bot Pending');
        const statusCls = r.status === 'approved' ? 'status-revised' : (r.status === 'pending' ? 'status-reading' : 'status-to_read');
        tr.innerHTML = `
          <td><strong>${escapeHtml(r.name)}</strong><div class="muted-text"><code>${escapeHtml(r.username)}</code></div></td>
          <td>${escapeHtml(r.email || '-')}<div class="muted-text">${escapeHtml(r.mobile || '-')}</div></td>
          <td>${escapeHtml(r.aadhaar || '-')}<div class="muted-text">${escapeHtml(r.qualification || '-')}</div></td>
          <td>${escapeHtml(r.subject || '-')}</td>
          <td>${verifyLabel}<div style="margin-top:3px"><span class="status-pill ${statusCls}">${escapeHtml(r.status)}</span></div></td>
          <td>
            <div style="display:flex;gap:6px">
              ${r.status === 'pending'
                ? `<button type="button" class="btn btn-primary btn-xs" data-treq="approve">✅ Approve</button>
                   <button type="button" class="btn btn-danger btn-xs" data-treq="reject">❌ Reject</button>`
                : '<span class="muted-text">—</span>'}
            </div>
          </td>
        `;
        tr.querySelectorAll('[data-treq]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await api(`/api/admin/teacher-requests/${r.id}/${btn.dataset.treq}`, { method: 'POST' });
              showToast(btn.dataset.treq === 'approve' ? `✅ Teacher "${r.name}" approved!` : 'Request rejected');
              await loadAdminOverview();
            } catch (err) {
              showToast(err.message);
            }
          });
        });
        reqBody.appendChild(tr);
      }
    }

    if (activeBody) {
      activeBody.innerHTML = '';
      const list = state.adminActiveTeachers || [];
      if (list.length === 0) {
        activeBody.innerHTML = '<tr><td colspan="4" class="muted-text">No active teacher accounts yet.</td></tr>';
      }
      for (const t of list) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><code>${escapeHtml(t.username)}</code></td>
          <td>👩‍🏫 ${escapeHtml(t.role)}</td>
          <td>${escapeHtml(t.last_login_at || 'Never')}</td>
          <td><button type="button" class="mini-btn" data-tdel title="Remove Teacher">🗑</button></td>
        `;
        tr.querySelector('[data-tdel]').addEventListener('click', async () => {
          if (!confirm(`Remove teacher access for "${t.username}"?`)) return;
          try {
            await api(`/api/admin/roles/users/${t.id}`, { method: 'DELETE' });
            showToast('Teacher removed');
            await loadAdminOverview();
          } catch (err) {
            showToast(err.message);
          }
        });
        activeBody.appendChild(tr);
      }
    }
  }

  function renderAdminBot() {
    const cfg = state.adminBotSettings || {};
    if ($('botEnabledInput')) $('botEnabledInput').checked = cfg.bot_enabled !== false;
    if ($('botModeSelect')) $('botModeSelect').value = cfg.bot_mode === 'approval' ? 'approval' : 'auto';
    if ($('botAutoSubInput')) $('botAutoSubInput').checked = cfg.bot_auto_approve_sub !== false;
    if ($('botAutoDaysInput')) $('botAutoDaysInput').value = cfg.bot_auto_approve_days ?? 365;
    if ($('botTgTokenInput')) {
      $('botTgTokenInput').value = '';
      $('botTgTokenInput').placeholder = cfg.has_telegram_bot_token
        ? `Saved (${cfg.telegram_bot_token_masked || '••••••••'}) — leave blank to keep`
        : '123456:ABC-DEF...';
    }
    if ($('botTgChatIdInput')) $('botTgChatIdInput').value = cfg.telegram_admin_chat_id || '';

    const tbody = $('apBotConfirmationsBody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const rows = state.adminBotConfirmations || [];
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="muted-text">No bot confirmation requests yet.</td></tr>';
      return;
    }
    for (const r of rows) {
      const tr = document.createElement('tr');
      const statusCls = r.status === 'confirmed' ? 'status-revised' : (r.status === 'pending' ? 'status-reading' : 'status-to_read');
      tr.innerHTML = `
        <td><strong>${escapeHtml(r.mobile)}</strong><div class="muted-text">${escapeHtml(r.name || 'Student')}</div></td>
        <td>${escapeHtml(r.stream)}</td>
        <td><span class="status-pill ${statusCls}">${escapeHtml(r.status)}</span></td>
        <td>${escapeHtml(r.confirmed_by || '—')}</td>
        <td style="display:flex;gap:6px;flex-wrap:wrap">
          ${r.status === 'pending'
            ? `<button type="button" class="btn btn-primary btn-sm" data-botact="confirm">✅ Confirm</button>
               <button type="button" class="btn btn-ghost btn-sm" data-botact="reject">❌ Reject</button>`
            : '<span class="muted-text">Done</span>'}
        </td>
      `;
      tr.querySelectorAll('[data-botact]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const act = btn.dataset.botact;
          try {
            await api(`/api/admin/bot/confirmations/${r.id}/${act}`, { method: 'POST' });
            showToast(act === 'confirm' ? 'User login confirmed! ✅' : 'Login request rejected');
            await loadAdminOverview();
          } catch (err) {
            showToast(err.message);
          }
        });
      });
      tbody.appendChild(tr);
    }
  }

  function renderAdminSubscriptions() {
    const subBody = $('apSubscriptionsBody');
    const keyBody = $('apKeysBody');
    if (!subBody || !keyBody) return;

    subBody.innerHTML = '';
    const subs = state.adminSubscriptions || [];
    if (subs.length === 0) {
      subBody.innerHTML = '<tr><td colspan="5" class="muted-text">No student subscriptions or requests yet.</td></tr>';
    }
    for (const s of subs) {
      const tr = document.createElement('tr');
      const expText = s.expires_at ? new Date(s.expires_at).toLocaleDateString() : 'Lifetime';
      const statusCls = s.status === 'active' ? 'status-revised' : (s.status === 'pending' ? 'status-reading' : 'status-to_read');
      tr.innerHTML = `
        <td><strong>${escapeHtml(s.mobile)}</strong><div class="muted-text">${escapeHtml(s.student_name || 'Pre-approved / Not logged in')}</div></td>
        <td>${escapeHtml(s.stream)}</td>
        <td>${escapeHtml(s.plan)} • ${escapeHtml(expText)}<div class="muted-text">${escapeHtml(s.payment_ref || '')}</div></td>
        <td><span class="status-pill ${statusCls}">${escapeHtml(s.status)}</span></td>
        <td style="display:flex;gap:6px;flex-wrap:wrap">
          ${s.status !== 'active' ? `<button type="button" class="btn btn-primary btn-sm" data-subact="approve">Approve</button>` : `<button type="button" class="btn btn-ghost btn-sm" data-subact="revoke">Revoke</button>`}
          <button type="button" class="mini-btn" data-subact="delete" title="Delete">🗑</button>
        </td>
      `;
      tr.querySelector('[data-subact]') && tr.querySelectorAll('[data-subact]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const act = btn.dataset.subact;
          if (act === 'approve') {
            await api(`/api/admin/subscriptions/${s.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'active', days: s.plan === 'monthly' ? 30 : (s.plan === 'lifetime' ? 0 : 365) })
            });
            showToast('Subscription approved & activated!');
          } else if (act === 'revoke') {
            await api(`/api/admin/subscriptions/${s.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'revoked' })
            });
            showToast('Subscription revoked');
          } else if (act === 'delete') {
            if (!confirm('Delete this subscription record?')) return;
            await api(`/api/admin/subscriptions/${s.id}`, { method: 'DELETE' });
          }
          await loadAdminOverview();
        });
      });
      subBody.appendChild(tr);
    }

    keyBody.innerHTML = '';
    const keys = state.adminActivationKeys || [];
    if (keys.length === 0) {
      keyBody.innerHTML = '<tr><td colspan="5" class="muted-text">No activation keys created yet.</td></tr>';
    }
    for (const k of keys) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><code>${escapeHtml(k.code)}</code></td>
        <td>${escapeHtml(k.stream)}</td>
        <td>${escapeHtml(k.days)}d</td>
        <td>${k.used_count} / ${k.max_uses}</td>
        <td><button type="button" class="mini-btn" data-delkey title="Delete key">🗑</button></td>
      `;
      tr.querySelector('[data-delkey]').addEventListener('click', async () => {
        await api(`/api/admin/activation-keys/${k.id}`, { method: 'DELETE' });
        await loadAdminOverview();
      });
      keyBody.appendChild(tr);
    }
  }

  function renderAdminOverview() {
    const d = state.adminOverview;
    if (!d) return;
    const st = d.stats || {};
    const cards = [
      { label: 'Total Materials', value: st.total || 0 },
      { label: 'Long Videos & Marathons', value: st.video_count || 0 },
      { label: 'Public Materials', value: st.public_count || 0 },
      { label: 'Teachers', value: st.teacher_count || 0 },
      { label: 'Live Now', value: st.live_now_count || 0 },
      { label: 'Total Views', value: st.total_views || 0 }
    ];
    $('adminStatsGrid').innerHTML = cards
      .map((c) => `
        <div class="stat-card">
          <span class="stat-val">${escapeHtml(c.value)}</span>
          <span class="stat-lbl">${escapeHtml(c.label)}</span>
        </div>
      `)
      .join('');

    $('setSiteTitle').value = d.settings.site_title || 'StudyVolet';
    $('setSiteTagline').value = d.settings.site_tagline || '';
    $('setAnnouncement').value = d.settings.announcement || '';
    $('setAllowDownloads').checked = Boolean(d.settings.allow_downloads);
    $('apRecoveryKey').textContent = d.recoveryKey || '';
  }

  function renderAdminTable() {
    const d = state.adminOverview;
    if (!d) return;
    const q = ($('apSearchInput').value || '').trim().toLowerCase();
    const rows = (d.materials || []).filter((m) => {
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.subject_name || '').toLowerCase().includes(q) ||
        (m.teacher_name || '').toLowerCase().includes(q) ||
        (m.tags || '').toLowerCase().includes(q)
      );
    });

    const tbody = $('apMaterialsBody');
    $('apSelectAll').checked = false;
    tbody.innerHTML = '';

    for (const m of rows) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="checkbox" class="ap-row-check" value="${m.id}"></td>
        <td>
          <strong>${escapeHtml(m.title)}</strong>
          <div class="muted-text">${typeLabel(m)} ${m.pinned ? '• 📌 Pinned' : ''}</div>
        </td>
        <td>
          ${m.subject_name ? `${escapeHtml(m.subject_icon || '')} ${escapeHtml(m.subject_name)}` : 'Uncategorized'}
          ${m.teacher_name ? `<div class="muted-text">${escapeHtml(m.teacher_avatar || '')} ${escapeHtml(m.teacher_name)}</div>` : ''}
        </td>
        <td>
          <button type="button" class="btn btn-ghost btn-sm" data-ap="toggle-vis">
            ${m.is_public ? '🌍 Public' : '🔒 Private'}
          </button>
        </td>
        <td>${m.read_count || 0}</td>
        <td>
          <div style="display:flex;gap:4px">
            <button type="button" class="mini-btn" data-ap="edit" title="Edit">✎</button>
            <button type="button" class="mini-btn" data-ap="delete" title="Delete">🗑</button>
          </div>
        </td>
      `;

      tr.querySelector('[data-ap="toggle-vis"]').addEventListener('click', async () => {
        try {
          await api(`/api/materials/${m.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_public: !m.is_public })
          });
          showToast(m.is_public ? 'Set to Private' : 'Set to Public');
          await Promise.all([loadAdminOverview(), loadSubjects(), loadTeachers(), loadMaterials()]);
        } catch (err) {
          showToast(err.message);
        }
      });

      tr.querySelector('[data-ap="edit"]').addEventListener('click', () => openMaterialModal(m));
      tr.querySelector('[data-ap="delete"]').addEventListener('click', () => confirmDeleteMaterial(m));
      tbody.appendChild(tr);
    }
  }

  async function handleBulkApply() {
    const action = $('apBulkAction').value;
    const ids = Array.from(document.querySelectorAll('.ap-row-check:checked')).map((el) => Number(el.value));
    if (!action) { showToast('Choose a bulk action first'); return; }
    if (ids.length === 0) { showToast('Select at least one material'); return; }
    if (action === 'delete' && !confirm(`Delete ${ids.length} selected material(s)?`)) return;

    try {
      const { affected } = await api('/api/admin/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, action })
      });
      $('apBulkAction').value = '';
      showToast(`Updated ${affected} item(s)`);
      await Promise.all([loadAdminOverview(), loadSubjects(), loadTeachers(), loadMaterials()]);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSiteSettingsSubmit(e) {
    e.preventDefault();
    try {
      const { settings } = await api('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site_title: $('setSiteTitle').value.trim(),
          site_tagline: $('setSiteTagline').value.trim(),
          announcement: $('setAnnouncement').value.trim(),
          allow_downloads: $('setAllowDownloads').checked
        })
      });
      state.settings = settings;
      applySettingsUI();
      showToast('Site settings saved!');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleImportBackup(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed)
      });
      showToast(`Restored ${res.addedSubjects} subjects, ${res.addedTeachers} teachers & ${res.addedMaterials} materials`);
      await Promise.all([loadSettings(), loadAdminOverview(), loadSubjects(), loadTeachers(), loadLiveSessions(), loadMaterials()]);
    } catch (err) {
      showToast(`Import failed: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    const errEl = $('passError');
    errEl.classList.add('hidden');
    try {
      await api('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: $('currentPassInput').value,
          newPassword: $('newPassInput').value
        })
      });
      $('currentPassInput').value = '';
      $('newPassInput').value = '';
      showToast('Admin password updated!');
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  function openSidebarMobile() {
    $('sidebar').classList.add('open');
    $('sidebarBackdrop').classList.remove('hidden');
  }

  function closeSidebarMobile() {
    $('sidebar').classList.remove('open');
    $('sidebarBackdrop').classList.add('hidden');
  }

  // Student Branch Login & Stream-Isolated Chat
  async function loadStudentAuth() {
    try {
      const { student } = await api('/api/student/me');
      state.student = student || null;
      if (state.student) {
        state.chatRoom = state.student.stream;
      }
      updateStudentUI();
    } catch {
      state.student = null;
      updateStudentUI();
    }
  }

  function renderSubscriptionView() {
    if (!state.student) return;
    const meta = STREAM_LIST.find((s) => s.id === state.student.stream);
    const label = meta ? `${meta.icon} ${meta.name}` : state.student.stream;
    const sub = state.student.subscription;
    $('subLockTitle').textContent = `🔒 ${label} — Subscription Required`;
    $('resultCount').textContent = 'Subscription locked';

    const pill = $('subStatusPill');
    pill.className = 'status-pill';
    if (sub && sub.status === 'pending') {
      pill.classList.add('status-reading');
      pill.textContent = '🟡 Pending Admin Approval';
      $('subLockDesc').textContent = `Aapki ${label} subscription request pending hai (${sub.payment_ref || 'No Ref'}). Admin approve karte hi "Check Status" dabayein.`;
    } else if (sub && sub.status === 'expired') {
      pill.classList.add('status-to_read');
      pill.textContent = '🔴 Subscription Expired';
      $('subLockDesc').textContent = `Aapka ${label} subscription expire ho chuka hai. Naya Activation Code dalein ya renew request bhejein.`;
    } else if (sub && sub.status === 'revoked') {
      pill.classList.add('status-to_read');
      pill.textContent = '⛔ Subscription Revoked';
      $('subLockDesc').textContent = `Is mobile number ka ${label} subscription revoked hai. Support ya Admin se sampark karein.`;
    } else {
      pill.classList.add('status-to_read');
      pill.textContent = '🔒 Not Subscribed';
      $('subLockDesc').textContent = `Sirf ${label} ka subscription lene wale students ko hi is branch ke classes, marathons, notes, DPPs aur chat milte hain.`;
    }
  }

  async function refreshStudentSubscription() {
    await loadStudentAuth();
    if (state.student && state.student.hasActiveSubscription) {
      await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadVideos(), loadMaterials()]);
      showToast('Subscription Active! Branch unlocked 🎉');
      selectView(`videos:${state.student.stream}`);
    } else {
      renderSubscriptionView();
      showToast('Still waiting for active subscription');
    }
  }

  function updateStudentUI() {
    const loggedIn = Boolean(state.student);
    const activeSub = Boolean(state.student && state.student.hasActiveSubscription);
    $('openStudentLoginViewBtn').classList.toggle('hidden', loggedIn);
    $('studentLoggedInInfo').classList.toggle('hidden', !loggedIn);

    if (loggedIn) {
      const meta = STREAM_LIST.find((s) => s.id === state.student.stream);
      const label = meta ? `${meta.icon} ${meta.name}` : state.student.stream;
      const subBadge = activeSub ? '✅ Subscribed' : '🔒 Unsubscribed';
      $('studentSidebarBadge').textContent = `🎓 ${state.student.name} • ${label} (${subBadge})`;
      $('studentTopBtn').textContent = `${meta ? meta.icon : '🎓'} ${state.student.name} ${activeSub ? '✅' : '🔒'}`;
      $('studentStreamBannerText').textContent = `🎓 ${state.student.name} (${state.student.mobile_masked}) • ${label} • ${subBadge}`;
      $('studentStreamBanner').classList.remove('hidden');

      if (!state.isAdmin) {
        state.goal = state.student.stream;
        if ($('goalSelect')) $('goalSelect').value = state.goal;
        state.teacherSectionFilter = state.student.stream;
        document.querySelectorAll('#teacherSectionChips .chip').forEach((c) => {
          c.classList.toggle('active', c.dataset.tsec === state.teacherSectionFilter);
        });
      }
    } else {
      $('studentSidebarBadge').textContent = '';
      $('studentTopBtn').textContent = '📱 Branch Login';
      $('studentStreamBanner').classList.add('hidden');
    }
    if ($('goalSelect')) {
      $('goalSelect').disabled = Boolean(loggedIn && !state.isAdmin);
    }

    // Highlight or strictly isolate stream UI when student is logged in
    document.querySelectorAll('.sidebar .nav-item[data-view^="videos:"]').forEach((btn) => {
      const sec = btn.dataset.view.slice('videos:'.length);
      if (loggedIn && !state.isAdmin) {
        btn.classList.toggle('hidden', sec !== state.student.stream);
      } else {
        btn.classList.remove('hidden');
      }
    });

    document.querySelectorAll('#videoCategoryChips .chip').forEach((chip) => {
      const cat = chip.dataset.vcat;
      if (loggedIn && !state.isAdmin) {
        chip.classList.toggle('hidden', cat !== state.student.stream);
      } else {
        chip.classList.remove('hidden');
      }
    });
    if (loggedIn && !state.isAdmin) {
      state.videoCatFilter = state.student.stream;
    }

    document.querySelectorAll('#teacherSectionChips .chip').forEach((chip) => {
      const sec = chip.dataset.tsec;
      if (loggedIn && !state.isAdmin) {
        chip.classList.toggle('hidden', sec !== state.student.stream);
      } else {
        chip.classList.remove('hidden');
      }
    });

    if (state.view === 'stream-login') {
      renderStreamLoginGrid('streamLoginGrid');
    }
  }

  function renderStreamLoginGrid(containerId) {
    const grid = $(containerId);
    if (!grid) return;
    grid.innerHTML = '';
    for (const s of STREAM_LIST) {
      const isActive = state.student && state.student.stream === s.id;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `stream-card ${isActive ? 'is-active' : ''}`;
      card.innerHTML = `
        <div class="stream-card-head">
          <span class="stream-card-icon">${s.icon}</span>
          <span>${escapeHtml(s.name)}</span>
        </div>
        <div class="muted-text">${escapeHtml(s.desc)}</div>
        <div style="margin-top:auto;font-size:0.8rem;font-weight:600;color:var(--primary)">
          ${isActive ? '✅ Logged In • Open Chat →' : '📱 Login with Mobile No →'}
        </div>
      `;
      card.addEventListener('click', () => {
        if (isActive) {
          selectView('chat');
        } else {
          openStudentBranchLogin(s.id);
        }
      });
      grid.appendChild(card);
    }
  }

  let botPollTimer = null;

  function stopBotPoll() {
    if (botPollTimer) {
      clearInterval(botPollTimer);
      botPollTimer = null;
    }
  }

  const OTP_CAPTCHA_TTL_SEC = 45;
  const otpCaptchaState = {
    code: '',
    secondsLeft: OTP_CAPTCHA_TTL_SEC,
    timerId: null
  };

  function generateOtpCaptchaCode(length = 5) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < length; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function updateOtpCaptchaTimerLabel() {
    const timerEl = $('otpCaptchaTimer');
    if (timerEl) {
      timerEl.textContent = `Auto: ${otpCaptchaState.secondsLeft}s`;
    }
  }

  function renderOtpCaptcha() {
    const canvas = $('otpCaptchaCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4; i += 1) {
      ctx.strokeStyle = `rgba(148, 163, 184, ${0.25 + Math.random() * 0.25})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, Math.random() * h);
      ctx.lineTo(Math.random() * w, Math.random() * h);
      ctx.stroke();
    }

    const chars = otpCaptchaState.code.split('');
    const palette = ['#f8fafc', '#93c5fd', '#fcd34d', '#86efac', '#f9a8d4'];
    const step = (w - 20) / Math.max(chars.length, 1);
    chars.forEach((ch, idx) => {
      ctx.save();
      const x = 14 + idx * step + (Math.random() * 4 - 2);
      const y = h / 2 + (Math.random() * 6 - 3);
      ctx.translate(x, y);
      ctx.rotate((Math.random() - 0.5) * 0.42);
      ctx.font = 'bold 21px monospace';
      ctx.fillStyle = palette[idx % palette.length];
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });

    for (let i = 0; i < 18; i += 1) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
    updateOtpCaptchaTimerLabel();
  }

  function refreshOtpCaptcha(clearInput = true) {
    otpCaptchaState.code = generateOtpCaptchaCode(5);
    otpCaptchaState.secondsLeft = OTP_CAPTCHA_TTL_SEC;
    renderOtpCaptcha();
    if (clearInput && $('stuOtpCaptchaInput')) {
      $('stuOtpCaptchaInput').value = '';
    }
  }

  function stopOtpCaptchaAutoRefresh() {
    if (otpCaptchaState.timerId) {
      clearInterval(otpCaptchaState.timerId);
      otpCaptchaState.timerId = null;
    }
  }

  function startOtpCaptchaAutoRefresh() {
    stopOtpCaptchaAutoRefresh();
    if (!otpCaptchaState.code) {
      refreshOtpCaptcha(false);
    } else {
      renderOtpCaptcha();
    }
    otpCaptchaState.timerId = setInterval(() => {
      const modal = $('studentLoginModal');
      const form = $('studentOtpForm');
      if (!modal || modal.classList.contains('hidden') || !form || form.classList.contains('hidden')) {
        stopOtpCaptchaAutoRefresh();
        return;
      }
      otpCaptchaState.secondsLeft -= 1;
      if (otpCaptchaState.secondsLeft <= 0) {
        refreshOtpCaptcha(true);
      } else {
        updateOtpCaptchaTimerLabel();
      }
    }, 1000);
  }

  function switchStudentAuthTab(tabName) {
    stopBotPoll();
    document.querySelectorAll('#studentAuthTabs .tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.sauth === tabName);
    });
    $('studentBotForm').classList.toggle('hidden', tabName !== 'bot');
    $('studentOtpForm').classList.toggle('hidden', tabName !== 'otp');
    if ($('studentEmailForm')) $('studentEmailForm').classList.toggle('hidden', tabName !== 'email');
    $('studentLoginForm').classList.toggle('hidden', tabName !== 'password');
    $('studentBotError').classList.add('hidden');
    $('studentOtpError').classList.add('hidden');
    if ($('studentEmailError')) $('studentEmailError').classList.add('hidden');
    $('studentLoginError').classList.add('hidden');
    if (tabName === 'otp') {
      refreshOtpCaptcha(true);
      startOtpCaptchaAutoRefresh();
    } else {
      stopOtpCaptchaAutoRefresh();
    }
  }

  function openStudentBranchLogin(streamId) {
    stopBotPoll();
    const meta = STREAM_LIST.find((s) => s.id === streamId) || STREAM_LIST[0];
    $('studentBotError').classList.add('hidden');
    $('studentOtpError').classList.add('hidden');
    if ($('studentEmailError')) $('studentEmailError').classList.add('hidden');
    $('studentLoginError').classList.add('hidden');
    $('botConfirmStatusBox').classList.add('hidden');
    $('otpStatusBox').classList.add('hidden');
    $('stuStreamInput').value = meta.id;
    $('studentModalTitle').textContent = `${meta.icon} ${meta.name} — Mobile Login`;
    const bannerTxt = `Branch: ${meta.icon} ${meta.name} — Sirf is branch ke videos, marathons & chat access`;
    $('stuBotStreamBanner').textContent = bannerTxt;
    $('stuStreamBanner').textContent = bannerTxt;
    if ($('stuEmailStreamBanner')) $('stuEmailStreamBanner').textContent = bannerTxt;
    $('stuPassStreamBanner').textContent = bannerTxt;

    const rawSavedMob = localStorage.getItem('sv_student_mobile') || '';
    const savedMob = /^\d{10,13}$/.test(rawSavedMob.replace(/\D/g, '')) && !rawSavedMob.includes('@') ? rawSavedMob : '';
    const savedName = (state.student && state.student.name) || localStorage.getItem('sv_student_name') || '';
    $('stuBotMobileInput').value = savedMob;
    $('stuOtpMobileInput').value = savedMob;
    $('stuMobileInput').value = savedMob;
    $('stuBotNameInput').value = savedName;
    $('stuOtpNameInput').value = savedName;
    $('stuNameInput').value = savedName;
    $('stuBotPassInput').value = '';
    $('stuOtpCodeInput').value = '';
    $('stuOtpSetPassInput').value = '';
    if ($('stuOtpCaptchaInput')) $('stuOtpCaptchaInput').value = '';
    $('stuPinInput').value = '';

    const botDefault = !(state.settings && state.settings.bot_enabled === false);
    $('studentLoginModal').classList.remove('hidden');
    switchStudentAuthTab(botDefault ? 'bot' : 'otp');
    if (botDefault) {
      if (!savedMob) $('stuBotMobileInput').focus();
      else $('stuBotNameInput').focus();
    } else {
      if (!savedMob) $('stuOtpMobileInput').focus();
      else $('stuOtpCodeInput').focus();
    }
  }

  async function handleStudentBotSubmit(e) {
    e.preventDefault();
    stopBotPoll();
    const errEl = $('studentBotError');
    const statusBox = $('botConfirmStatusBox');
    const btn = $('botConfirmBtn');
    errEl.classList.add('hidden');
    statusBox.classList.add('hidden');

    const mobile = $('stuBotMobileInput').value.trim();
    const name = $('stuBotNameInput').value.trim();
    const password = $('stuBotPassInput').value;
    const stream = $('stuStreamInput').value;

    btn.disabled = true;
    btn.textContent = '🤖 Confirming...';
    try {
      const res = await api('/api/student/bot-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, stream, name, password })
      });
      if (res.status === 'confirmed' && res.student) {
        await finishStudentLogin(res.student, res.isNew, mobile);
        return;
      }
      statusBox.textContent = '⏳ Bot confirmation request bhej di gayi hai. Admin / Telegram Bot approve karte hi automatic login ho jayega...';
      statusBox.classList.remove('hidden');
      const reqToken = res.requestToken;
      botPollTimer = setInterval(async () => {
        if ($('studentLoginModal').classList.contains('hidden')) {
          stopBotPoll();
          return;
        }
        try {
          const st = await api(`/api/student/bot-confirm/status?token=${encodeURIComponent(reqToken)}`);
          if (st.status === 'confirmed' && st.student) {
            stopBotPoll();
            await finishStudentLogin(st.student, false, mobile);
          } else if (st.status === 'rejected' || st.status === 'expired') {
            stopBotPoll();
            statusBox.classList.add('hidden');
            errEl.textContent = st.status === 'rejected'
              ? 'Login confirmation rejected by Bot/Admin.'
              : 'Confirmation request expired. Please try again.';
            errEl.classList.remove('hidden');
          }
        } catch {
          // ignore transient poll error
        }
      }, 2500);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = '🤖 Confirm Login via Bot →';
    }
  }

  let firebaseAuthState = {
    enabled: false,
    config: null,
    app: null,
    recaptchaVerifier: null,
    confirmationResult: null
  };

  async function loadFirebaseConfig() {
    try {
      const data = await api('/api/firebase-config');
      firebaseAuthState.enabled = Boolean(data && data.enabled && data.config && data.config.apiKey);
      firebaseAuthState.config = (data && data.config) || null;
    } catch {
      firebaseAuthState.enabled = false;
      firebaseAuthState.config = null;
    }
  }

  function ensureFirebaseAuth() {
    if (!firebaseAuthState.enabled || !firebaseAuthState.config || !window.firebase) return null;
    try {
      if (!firebaseAuthState.app) {
        firebaseAuthState.app = window.firebase.apps && window.firebase.apps.length
          ? window.firebase.app()
          : window.firebase.initializeApp(firebaseAuthState.config);
      }
      return window.firebase.auth();
    } catch {
      return null;
    }
  }

  function formatFirebaseAuthError(err, context = 'auth') {
    const code = err && err.code ? String(err.code) : '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      if (context === 'email') {
        return 'Email ya Password galat hai, ya is email se account abhi nahi bana hai. Naye user pehle "Create Account" par click karein ya "Forgot Password?" use karein.';
      }
      if (context === 'google') {
        return 'Google login credential expire ya invalid ho gaya. Dobara "Continue with Google" par click karein.';
      }
      return 'OTP galat hai ya expire ho gaya hai. Naya OTP mangwane ke liye "Resend OTP" par click karein.';
    }
    if (code === 'auth/invalid-verification-code' || code === 'auth/code-expired') {
      return 'OTP galat hai ya expire ho gaya hai. "Resend OTP" par click karke naya OTP lein.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'Ye email pehle se registered hai. "Sign In →" par click karein.';
    }
    if (code === 'auth/weak-password') {
      return 'Password kam se kam 6 characters ka hona chahiye.';
    }
    if (code === 'auth/invalid-email') {
      return 'Sahi Email address dalein.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'Ye domain Firebase Authorized Domains mein add nahi hai. Firebase Console → Auth → Settings → Authorized domains check karein.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Bahut zyada attempts ho gaye hain. Kuch der baad dobara try karein.';
    }
    return (err && err.message) || 'Authentication failed. Please try again.';
  }

  function formatE164Phone(rawMobile) {
    const raw = String(rawMobile || '').trim();
    if (raw.startsWith('+')) return `+${raw.replace(/\D/g, '')}`;
    const digits = raw.replace(/\D/g, '').replace(/^0(?=\d{10}$)/, '');
    if (digits.length === 10) return `+91${digits}`;
    return `+${digits}`;
  }

  async function handleSendOtp() {
    const errEl = $('studentOtpError');
    const statusBox = $('otpStatusBox');
    errEl.classList.add('hidden');
    statusBox.classList.add('hidden');
    const mobile = $('stuOtpMobileInput').value.trim();
    const stream = $('stuStreamInput').value;
    const captchaInput = $('stuOtpCaptchaInput');
    const enteredCaptcha = captchaInput ? captchaInput.value.trim().toUpperCase() : '';
    if (!otpCaptchaState.code || enteredCaptcha !== otpCaptchaState.code) {
      errEl.textContent = '❌ Captcha galat hai ya expire ho gaya. Naya captcha dalein.';
      errEl.classList.remove('hidden');
      refreshOtpCaptcha(true);
      if (captchaInput) captchaInput.focus();
      return;
    }

    const btn = $('sendOtpBtn');
    btn.disabled = true;
    btn.textContent = 'Sending...';
    firebaseAuthState.confirmationResult = null;
    try {
      const fbAuth = ensureFirebaseAuth();
      if (fbAuth && window.firebase.auth.RecaptchaVerifier) {
        try {
          if (!firebaseAuthState.recaptchaVerifier) {
            firebaseAuthState.recaptchaVerifier = new window.firebase.auth.RecaptchaVerifier(
              'firebaseRecaptchaContainer',
              { size: 'invisible' }
            );
          }
          const e164 = formatE164Phone(mobile);
          firebaseAuthState.confirmationResult = await fbAuth.signInWithPhoneNumber(
            e164,
            firebaseAuthState.recaptchaVerifier
          );
          statusBox.textContent = `📲 Real OTP aapke mobile (${e164}) par Firebase SMS se bhej diya gaya hai.`;
          statusBox.classList.remove('hidden');
          refreshOtpCaptcha(true);
          $('stuOtpCodeInput').focus();
          return;
        } catch (fbErr) {
          firebaseAuthState.confirmationResult = null;
          if (firebaseAuthState.recaptchaVerifier) {
            try { firebaseAuthState.recaptchaVerifier.clear(); } catch {}
            firebaseAuthState.recaptchaVerifier = null;
          }
          const fbCode = fbErr && fbErr.code ? String(fbErr.code) : '';
          const shouldFallback = [
            'auth/billing-not-enabled',
            'auth/operation-not-allowed',
            'auth/quota-exceeded',
            'auth/captcha-check-failed',
            'auth/invalid-app-credential',
            'auth/unauthorized-domain'
          ].includes(fbCode);
          if (!shouldFallback) {
            throw fbErr;
          }
        }
      }

      await api('/api/student/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, stream })
      });
      statusBox.textContent = '📲 OTP SMS se bhej diya gaya hai (5 min valid).';
      statusBox.classList.remove('hidden');
      refreshOtpCaptcha(true);
      $('stuOtpCodeInput').focus();
    } catch (err) {
      if (firebaseAuthState.recaptchaVerifier) {
        try { firebaseAuthState.recaptchaVerifier.clear(); } catch {}
        firebaseAuthState.recaptchaVerifier = null;
      }
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Resend OTP';
    }
  }

  async function finishStudentLogin(student, isNew, mobileUsed) {
    const cleanContact = String(mobileUsed || '').trim();
    if (/^\d{10,13}$/.test(cleanContact.replace(/\D/g, '')) && !cleanContact.includes('@') && !cleanContact.startsWith('em:')) {
      localStorage.setItem('sv_student_mobile', cleanContact);
    }
    localStorage.setItem('sv_student_name', student.name);
    state.student = student;
    state.chatRoom = student.stream;
    state.videoCatFilter = student.stream;
    state.videoBranchFilter = 'all';
    state.teacherSectionFilter = student.stream;
    $('studentLoginModal').classList.add('hidden');
    stopOtpCaptchaAutoRefresh();
    updateStudentUI();

    await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadVideos(), loadMaterials()]);

    const meta = STREAM_LIST.find((s) => s.id === student.stream);
    showToast(`${isNew ? 'Account created & logged in' : 'Logged in'} (${meta ? meta.name : student.stream})!`);
    selectView(`videos:${student.stream}`);
  }

  async function finishFirebaseAccountLogin(user, stream, nameOverride = '') {
    const idToken = await user.getIdToken();
    const { student, isNew } = await api('/api/student/firebase-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken,
        stream,
        name: nameOverride || user.displayName || ''
      })
    });
    await finishStudentLogin(student, isNew, '');
  }

  async function handleGoogleSignIn() {
    const errEl = $('studentEmailError');
    if (errEl) errEl.classList.add('hidden');
    const stream = $('stuStreamInput').value || 'neet';
    const fbAuth = ensureFirebaseAuth();
    if (!fbAuth || !window.firebase.auth.GoogleAuthProvider) {
      if (errEl) {
        errEl.textContent = 'Firebase Google Sign-In abhi ready nahi hai. Page refresh karein.';
        errEl.classList.remove('hidden');
      }
      return;
    }
    const provider = new window.firebase.auth.GoogleAuthProvider();
    const isAndroidApp = Boolean(window.StudyVoletUpdater) || /; wv\b/i.test(navigator.userAgent || '');
    if (isAndroidApp) {
      try {
        sessionStorage.setItem('sv_pending_google_stream', stream);
        localStorage.setItem('sv_pending_google_stream', stream);
        await fbAuth.signInWithRedirect(provider);
      } catch (err) {
        if (errEl) {
          errEl.textContent = formatFirebaseAuthError(err, 'google');
          errEl.classList.remove('hidden');
        }
      }
      return;
    }
    try {
      const cred = await fbAuth.signInWithPopup(provider);
      await finishFirebaseAccountLogin(cred.user, stream);
    } catch (err) {
      if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')) {
        sessionStorage.setItem('sv_pending_google_stream', stream);
        localStorage.setItem('sv_pending_google_stream', stream);
        await fbAuth.signInWithRedirect(provider);
        return;
      }
      if (errEl) {
        errEl.textContent = formatFirebaseAuthError(err, 'google');
        errEl.classList.remove('hidden');
      }
    }
  }

  async function handleEmailAuth(isSignUp) {
    const errEl = $('studentEmailError');
    if (errEl) errEl.classList.add('hidden');
    const email = $('stuEmailInput').value.trim();
    const name = $('stuEmailNameInput').value.trim();
    const password = $('stuEmailPassInput').value;
    const stream = $('stuStreamInput').value || 'neet';
    const fbAuth = ensureFirebaseAuth();
    if (!fbAuth) {
      if (errEl) {
        errEl.textContent = 'Firebase Email Auth abhi ready nahi hai. Page refresh karein.';
        errEl.classList.remove('hidden');
      }
      return;
    }
    try {
      const cred = isSignUp
        ? await fbAuth.createUserWithEmailAndPassword(email, password)
        : await fbAuth.signInWithEmailAndPassword(email, password);
      if (isSignUp && name && cred.user && cred.user.updateProfile) {
        await cred.user.updateProfile({ displayName: name }).catch(() => {});
      }
      await finishFirebaseAccountLogin(cred.user, stream, name);
    } catch (err) {
      if (errEl) {
        errEl.textContent = formatFirebaseAuthError(err, 'email');
        errEl.classList.remove('hidden');
      }
    }
  }

  async function handleEmailPasswordReset() {
    const errEl = $('studentEmailError');
    if (errEl) errEl.classList.add('hidden');
    const email = $('stuEmailInput').value.trim();
    const fbAuth = ensureFirebaseAuth();
    if (!fbAuth) return;
    if (!email) {
      if (errEl) {
        errEl.textContent = 'Password reset ke liye pehle apna Email address dalein.';
        errEl.classList.remove('hidden');
      }
      return;
    }
    try {
      await fbAuth.sendPasswordResetEmail(email);
      showToast(`Password reset link ${email} par bhej diya gaya hai!`);
    } catch (err) {
      if (errEl) {
        errEl.textContent = formatFirebaseAuthError(err, 'email');
        errEl.classList.remove('hidden');
      }
    }
  }

  async function checkFirebaseRedirectResult() {
    const fbAuth = ensureFirebaseAuth();
    if (!fbAuth) return;
    try {
      const res = await fbAuth.getRedirectResult();
      if (res && res.user) {
        const stream = sessionStorage.getItem('sv_pending_google_stream')
          || localStorage.getItem('sv_pending_google_stream')
          || 'neet';
        sessionStorage.removeItem('sv_pending_google_stream');
        localStorage.removeItem('sv_pending_google_stream');
        await finishFirebaseAccountLogin(res.user, stream);
      }
    } catch (err) {
      sessionStorage.removeItem('sv_pending_google_stream');
      localStorage.removeItem('sv_pending_google_stream');
      showToast(formatFirebaseAuthError(err, 'google'));
    }
  }

  async function handleStudentOtpSubmit(e) {
    e.preventDefault();
    const errEl = $('studentOtpError');
    errEl.classList.add('hidden');
    const mobile = $('stuOtpMobileInput').value.trim();
    const name = $('stuOtpNameInput').value.trim();
    const otp = $('stuOtpCodeInput').value.trim();
    const password = $('stuOtpSetPassInput').value;
    const stream = $('stuStreamInput').value;

    try {
      if (firebaseAuthState.confirmationResult) {
        const cred = await firebaseAuthState.confirmationResult.confirm(otp);
        const idToken = await cred.user.getIdToken();
        const { student, isNew } = await api('/api/student/firebase-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken, mobile, stream, name, password })
        });
        firebaseAuthState.confirmationResult = null;
        await finishStudentLogin(student, isNew, mobile);
        return;
      }

      const { student, isNew } = await api('/api/student/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, stream, otp, name, password })
      });
      await finishStudentLogin(student, isNew, mobile);
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  async function handleStudentLoginSubmit(e) {
    e.preventDefault();
    const errEl = $('studentLoginError');
    errEl.classList.add('hidden');
    const mobile = $('stuMobileInput').value.trim();
    const name = $('stuNameInput').value.trim();
    const pin = $('stuPinInput').value;
    const stream = $('stuStreamInput').value;

    try {
      const res = await api('/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, stream, name, pin })
      });
      if (res.ownerMode) {
        $('studentLoginModal').classList.add('hidden');
        sessionStorage.setItem('sv_owner_unlocked', '1');
        showToast('👑 Owner Mode Activated!');
        window.location.href = res.redirectUrl || '/owner';
        return;
      }
      await finishStudentLogin(res.student, res.isNew, mobile);
    } catch (err) {
      errEl.textContent = formatFirebaseAuthError(err, 'otp');
      errEl.classList.remove('hidden');
    }
  }

  async function handleStudentLogout() {
    await api('/api/student/logout', { method: 'POST' });
    state.student = null;
    state.videoCatFilter = 'all';
    state.teacherSectionFilter = 'all';
    updateStudentUI();
    await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadVideos(), loadMaterials()]);
    showToast('Student logged out');
    selectView('stream-login');
  }

  async function loadChatMessages(silent = false) {
    if (!state.student && !state.isAdmin) {
      $('chatLockedCard').classList.remove('hidden');
      $('chatActiveWrap').classList.add('hidden');
      $('resultCount').textContent = 'Login required';
      renderStreamLoginGrid('chatQuickLoginGrid');
      return;
    }

    $('chatLockedCard').classList.add('hidden');
    $('chatActiveWrap').classList.remove('hidden');

    const activeRoom = state.isAdmin && !state.student
      ? state.chatRoom
      : (state.isAdmin ? state.chatRoom : state.student.stream);

    try {
      const data = await api(`/api/chat?room=${encodeURIComponent(activeRoom)}`);
      const room = data.room || activeRoom;
      state.chatRoom = room;
      const meta = STREAM_LIST.find((s) => s.id === room);
      const streamLabel = meta ? `${meta.icon} ${meta.name}` : room;

      $('chatStreamTitle').textContent = `💬 ${streamLabel} — Student Chat`;
      $('chatStreamSub').textContent = `Sirf ${meta ? meta.name : room} stream ke verified students yahan jud sakte hain.`;
      $('resultCount').textContent = streamLabel;

      document.querySelectorAll('#chatRoomChips .chip').forEach((c) => {
        c.classList.toggle('active', c.dataset.room === room);
      });

      const members = data.members || [];
      $('chatMemberCountBadge').textContent = `${members.length} classmate${members.length === 1 ? '' : 's'}`;
      const membersBar = $('chatMembersBar');
      membersBar.innerHTML = members.length
        ? members.slice(0, 12).map((mb) => `<span class="tag-chip" title="Mobile: ${escapeHtml(mb.mobile_masked)}">🎓 ${escapeHtml(mb.name)} (${escapeHtml(mb.mobile_masked)})</span>`).join('')
        : '<span class="muted-text">First student in this branch!</span>';

      const list = $('chatMessagesList');
      const messages = data.messages || [];
      list.innerHTML = '';
      if (messages.length === 0) {
        list.innerHTML = `<div class="muted-text" style="margin:auto;text-align:center">No messages in ${escapeHtml(streamLabel)} yet. Say hello to your batchmates!</div>`;
        return;
      }
      for (const m of messages) {
        const isSelf = state.student && m.student_id && Number(m.student_id) === Number(state.student.id);
        const bubble = document.createElement('div');
        bubble.className = `chat-bubble ${m.role === 'admin' ? 'is-admin' : (isSelf ? 'is-user' : '')}`;
        bubble.innerHTML = `
          <div class="chat-meta">
            <span class="chat-sender">${m.role === 'admin' ? '🛡️ ' : '🎓 '}${escapeHtml(m.sender_name)}</span>
            ${m.role === 'admin' ? '<span class="type-badge">Admin</span>' : ''}
            <span>${escapeHtml((m.created_at || '').slice(11, 16))}</span>
            ${state.isAdmin ? `<button class="mini-btn" data-delchat style="margin-left:auto" title="Delete message">🗑</button>` : ''}
          </div>
          <div class="chat-text">${escapeHtml(m.message)}</div>
        `;
        if (state.isAdmin) {
          bubble.querySelector('[data-delchat]').addEventListener('click', async () => {
            await api(`/api/chat/${m.id}`, { method: 'DELETE' });
            loadChatMessages();
          });
        }
        list.appendChild(bubble);
      }
      if (!silent) list.scrollTop = list.scrollHeight;
    } catch (err) {
      if (!silent) showToast(err.message);
    }
  }

  async function handleChatSubmit(e) {
    e.preventDefault();
    const message = $('chatMessageInput').value.trim();
    if (!message) return;
    try {
      await api('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: state.chatRoom, message })
      });
      $('chatMessageInput').value = '';
      await loadChatMessages();
    } catch (err) {
      showToast(err.message);
    }
  }

  function setAiMode(mode) {
    state.aiMode = mode || 'auto';
    document.querySelectorAll('#aiModeBar .ai-mode-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.aimode === state.aiMode);
    });
    const placeholders = {
      auto: 'Kuchh bhi study-related poochhein — doubt, math, plan, stress, backlog, quiz...',
      'eco-teacher': '🌿 Eco Teacher Mode (No Personal Data): Koi bhi subject doubt ya concept poochhein...',
      tutor: 'Koi bhi concept, formula ya numerical poochhein (e.g., Ohm law, 2x+5=15)...',
      mentor: 'Apni problem batao — low marks, backlog, phone distraction, exam dar...',
      plan: 'Apna exam ya daily hours batao (e.g., 7-day sprint plan, 6 hr timetable)...',
      quiz: 'Topic likho ya seedhe Enter dabao for an instant MCQ quiz...',
      suggestions: 'Kaunse subject/exam ke liye best teachers, videos ya tips chahiye?'
    };
    if ($('aiQuestionInput')) {
      $('aiQuestionInput').placeholder = placeholders[state.aiMode] || placeholders.auto;
    }
  }

  function updateAiStatusBadge(aiStatus) {
    const pill = $('aiStatusPill');
    if (!pill || !aiStatus) return;
    if (aiStatus.liveAiEnabled) {
      const label = aiStatus.provider === 'gemini-live'
        ? '🟢 Live Gemini AI'
        : (aiStatus.provider === 'eco-teacher' ? '🟢 Eco Teacher AI' : '🟢 Live Custom LLM');
      pill.textContent = label;
      pill.classList.add('is-live');
      pill.title = `Connected model: ${aiStatus.model || 'live'}`;
    } else {
      pill.textContent = '🧠 Smart Mentor Mode';
      pill.classList.remove('is-live');
      pill.title = 'Built-in AI Guru, Math Solver, Study Plans, Quizzes & Mentoring';
    }
  }

  function updateAiProgressPill(ctx) {
    const pill = $('aiProgressPill');
    if (!pill || !ctx) return;
    if (ctx.dppStats && ctx.dppStats.totalAttempts > 0) {
      pill.textContent = `📊 DPP: ${ctx.dppStats.avgAccuracy}% (${ctx.dppStats.totalSolved} Qs)`;
      pill.classList.remove('hidden');
    } else if (ctx.counts) {
      pill.textContent = `📚 ${ctx.counts.videos} Lectures · ${ctx.counts.dpp} DPPs`;
      pill.classList.remove('hidden');
    } else {
      pill.classList.add('hidden');
    }
  }

  async function loadAiSuggestions() {
    const section = $('aiSectionSelect') ? $('aiSectionSelect').value : 'general';
    try {
      const data = await api(`/api/ai/suggestions?section=${encodeURIComponent(section)}`);
      if ($('aiDailyTipText') && data.dailyTip) {
        $('aiDailyTipText').innerHTML = renderMarkdown(data.dailyTip).replace(/^<p>|<\/p>$/g, '');
      }
      updateAiStatusBadge(data.aiStatus);
      updateAiProgressPill(data.mentorContext);
      if (Array.isArray(data.quickPrompts) && data.quickPrompts.length && $('aiQuickChips')) {
        $('aiQuickChips').innerHTML = '';
        for (const qp of data.quickPrompts) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip';
          btn.textContent = qp.label;
          btn.addEventListener('click', () => {
            if (qp.mode) setAiMode(qp.mode);
            askAiQuestion(qp.prompt, qp.mode || 'auto');
          });
          $('aiQuickChips').appendChild(btn);
        }
      }
    } catch {
      // Non-blocking
    }
  }

  function getAiBadgeLabel(metaMode) {
    if (metaMode === 'gemini-live') return 'Live Gemini';
    if (metaMode === 'eco-teacher') return 'Eco Teacher';
    if (metaMode === 'web-teacher') return 'AI Teacher';
    if (metaMode === 'custom-llm') return 'Live LLM';
    if (metaMode === 'built-in-quiz') return 'Quiz Check';
    return 'Smart Mentor';
  }

  function renderAiMessages() {
    const list = $('aiMessagesList');
    if (state.aiHistory.length === 0) {
      state.aiHistory.push({
        role: 'ai',
        provider: 'built-in',
        text: `### 👋 Namaste! Main hoon **StudyVolet AI Guru & Mentor**
Aap mujhse study-related **kuchh bhi** poochh sakte hain:
- **🧑‍🏫 Doubts & Concepts:** Science, Medical, B.Pharm, Merchant Navy, NEET, JEE, Boards, Arts, Hindi, English, Reasoning, Class 1–8
- **🧮 Step-by-Step Math:** \`x^2-5x+6=0\`, \`2x+5=15\`, \`SI/CI\`, \`Profit-Loss\`, \`LCM/HCF\`, \`Prime\`, \`Average\`, \`km/h to m/s\`
- **🧭 Personal Mentoring:** Stress, low marks, backlog clearance, phone distraction, focus & consistency
- **📅 Custom Study Plans & 💡 Suggestions:** Timetable, roadmaps, teachers & lectures recommendation
- **🧪 Interactive Quizzes:** Upar **Quiz Me** dabao aur yahin MCQ solve karo!`,
        suggestions: ['Make my daily study timetable', 'Quiz me with 1 MCQ', 'Give me personalized suggestions', 'Focus & backlog help']
      });
    }
    list.innerHTML = '';
    const lastIdx = state.aiHistory.length - 1;
    state.aiHistory.forEach((msg, idx) => {
      const bubble = document.createElement('div');
      const isAi = msg.role === 'ai';
      bubble.className = `chat-bubble ${isAi ? 'is-ai' : 'is-user'}`;

      const meta = document.createElement('div');
      meta.className = 'chat-meta';
      const sender = document.createElement('span');
      sender.className = 'chat-sender';
      sender.textContent = isAi ? '🤖 StudyVolet AI Guru' : '🎓 You';
      meta.appendChild(sender);

      if (isAi && msg.provider) {
        const tag = document.createElement('span');
        tag.className = 'ai-msg-tag';
        tag.textContent = getAiBadgeLabel(msg.provider);
        meta.appendChild(tag);
      }

      if (isAi) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'ai-copy-btn';
        copyBtn.textContent = '📋 Copy';
        copyBtn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(msg.text || '');
            showToast('Answer copied!');
          } catch {
            showToast('Copy not supported');
          }
        });
        meta.appendChild(copyBtn);
      }

      const body = document.createElement('div');
      body.className = `chat-text ${isAi ? 'markdown-body' : ''}`;
      body.innerHTML = isAi ? renderMarkdown(msg.text) : escapeHtml(msg.text);

      bubble.appendChild(meta);
      bubble.appendChild(body);

      // Interactive quiz option buttons for latest active quiz message
      if (isAi && idx === lastIdx && msg.quiz && Array.isArray(msg.quiz.options) && msg.quiz.options.length) {
        const optWrap = document.createElement('div');
        optWrap.className = 'ai-quiz-options';
        const labels = ['A', 'B', 'C', 'D'];
        msg.quiz.options.forEach((optText, oIdx) => {
          const obtn = document.createElement('button');
          obtn.type = 'button';
          obtn.className = 'ai-quiz-opt-btn';
          obtn.textContent = `${labels[oIdx] || oIdx + 1}. ${optText}`;
          obtn.addEventListener('click', () => askAiQuestion(labels[oIdx] || String(oIdx + 1), 'auto'));
          optWrap.appendChild(obtn);
        });
        const revealBtn = document.createElement('button');
        revealBtn.type = 'button';
        revealBtn.className = 'ai-quiz-opt-btn';
        revealBtn.textContent = '📖 Show Answer';
        revealBtn.addEventListener('click', () => askAiQuestion('answer', 'auto'));
        optWrap.appendChild(revealBtn);
        bubble.appendChild(optWrap);
      }

      // Clickable follow-up suggestion chips on the latest AI bubble
      if (isAi && idx === lastIdx && Array.isArray(msg.suggestions) && msg.suggestions.length) {
        const followRow = document.createElement('div');
        followRow.className = 'ai-followup-row';
        for (const sText of msg.suggestions.slice(0, 4)) {
          const fBtn = document.createElement('button');
          fBtn.type = 'button';
          fBtn.className = 'ai-followup-chip';
          fBtn.textContent = `↗ ${sText}`;
          fBtn.addEventListener('click', () => askAiQuestion(sText, 'auto'));
          followRow.appendChild(fBtn);
        }
        bubble.appendChild(followRow);
      }

      list.appendChild(bubble);
    });
    list.scrollTop = list.scrollHeight;
  }

  const ecoAiPendingCallbacks = new Map();
  let ecoAiSeq = 0;

  window.__svEcoAiResolve = (requestId, payload) => {
    const entry = ecoAiPendingCallbacks.get(requestId);
    if (!entry) return;
    ecoAiPendingCallbacks.delete(requestId);
    clearTimeout(entry.timer);
    entry.resolve(payload);
  };

  function askLocalEcoTeacherBridge(streamLabel, question, history) {
    if (!window.StudyVoletEcoAi || typeof window.StudyVoletEcoAi.ask !== 'function') {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      ecoAiSeq += 1;
      const reqId = `eco_${Date.now()}_${ecoAiSeq}`;
      const timer = setTimeout(() => {
        ecoAiPendingCallbacks.delete(reqId);
        resolve(null);
      }, 26000);
      ecoAiPendingCallbacks.set(reqId, { resolve, timer });
      try {
        window.StudyVoletEcoAi.ask(
          reqId,
          String(streamLabel || 'General Studies'),
          String(question || ''),
          JSON.stringify(Array.isArray(history) ? history.slice(-6) : [])
        );
      } catch {
        clearTimeout(timer);
        ecoAiPendingCallbacks.delete(reqId);
        resolve(null);
      }
    });
  }

  async function askAiQuestion(questionText, overrideMode = null) {
    const q = String(questionText || '').trim();
    if (!q) return;
    const modeToUse = overrideMode || state.aiMode || 'auto';
    const historyToSend = state.aiHistory.slice(-12).map((m) => ({ role: m.role, text: m.text }));
    const activeQuiz = state.aiQuizContext;

    state.aiHistory.push({ role: 'user', text: q });
    if (state.aiHistory.length > 40) state.aiHistory = state.aiHistory.slice(-40);
    saveAiHistory();
    renderAiMessages();

    const btn = $('aiAskBtn');
    btn.disabled = true;
    btn.textContent = 'Thinking...';
    try {
      if ((modeToUse === 'eco-teacher' || !navigator.onLine) && window.StudyVoletEcoAi) {
        const secEl = $('aiSectionSelect');
        const streamLabel = (secEl && secEl.options && secEl.selectedIndex >= 0)
          ? secEl.options[secEl.selectedIndex].text
          : (secEl ? secEl.value : 'General Studies');
        const localEco = await askLocalEcoTeacherBridge(streamLabel, q, historyToSend);
        if (localEco && localEco.ok && localEco.text) {
          state.aiQuizContext = null;
          updateAiStatusBadge({
            liveAiEnabled: true,
            provider: 'eco-teacher',
            model: localEco.model || 'qwen2.5-coder:1.5b'
          });
          state.aiHistory.push({
            role: 'ai',
            provider: 'eco-teacher',
            text: localEco.text,
            suggestions: [],
            quiz: null
          });
          if (state.aiHistory.length > 40) state.aiHistory = state.aiHistory.slice(-40);
          saveAiHistory();
          renderAiMessages();
          return;
        }
      }

      const res = await api('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          section: $('aiSectionSelect').value,
          mode: modeToUse,
          history: historyToSend,
          quizContext: activeQuiz
        })
      });
      state.aiQuizContext = res.quiz || null;
      if (res.mentorContext) updateAiProgressPill(res.mentorContext);
      if (res.provider) {
        updateAiStatusBadge({
          liveAiEnabled: res.provider === 'gemini-live' || res.provider === 'custom-llm' || res.provider === 'eco-teacher',
          provider: res.provider,
          model: res.model
        });
      }
      state.aiHistory.push({
        role: 'ai',
        provider: res.provider || res.mode || 'built-in',
        text: res.answer || 'Unable to generate answer.',
        suggestions: Array.isArray(res.suggestions) ? res.suggestions : [],
        quiz: res.quiz || null
      });
      if (state.aiHistory.length > 40) state.aiHistory = state.aiHistory.slice(-40);
      saveAiHistory();
      renderAiMessages();
    } catch (err) {
      state.aiHistory.push({ role: 'ai', provider: 'built-in', text: `Error: ${err.message}` });
      renderAiMessages();
    } finally {
      btn.disabled = false;
      btn.textContent = 'Ask Guru ✨';
    }
  }

  async function openAiSettingsModal() {
    try {
      const st = await api('/api/admin/ai-key');
      const note = $('aiCurrentProviderNote');
      if (note) {
        note.textContent = st.liveAiEnabled
          ? `Active: ${st.provider === 'gemini-live' ? 'Google Gemini' : 'Custom LLM'} (${st.model})`
          : 'Active: Built-in Smart Mentor Mode (no external API key set)';
      }
      $('aiGeminiKeyInput').value = '';
      $('aiGeminiModelInput').value = st.geminiModel || 'gemini-2.5-flash';
      $('aiCustomUrlInput').value = st.customBaseUrl || '';
      $('aiCustomModelInput').value = st.customModel || '';
      $('aiCustomKeyInput').value = '';
      $('aiSettingsModal').classList.remove('hidden');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function loadFeedback() {
    try {
      const { items, summary } = await api('/api/feedback');
      const avg = summary && summary.count ? Number(summary.avg_rating).toFixed(1) : '5.0';
      $('fbSummaryBadge').textContent = `⭐ ${avg} / 5 (${summary ? summary.count : 0})`;
      $('resultCount').textContent = `${items.length} review${items.length === 1 ? '' : 's'}`;
      const list = $('feedbackList');
      list.innerHTML = '';
      if (items.length === 0) {
        list.innerHTML = '<div class="muted-text">No feedback yet. Be the first student to leave a review!</div>';
        return;
      }
      for (const f of items) {
        const card = document.createElement('div');
        card.className = 'review-card';
        const stars = '⭐'.repeat(Math.min(5, Math.max(1, f.rating || 5)));
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong>🎓 ${escapeHtml(f.student_name)}</strong>
            <span class="type-badge">${stars} • ${escapeHtml(f.category || 'General')}</span>
          </div>
          <div style="font-size:0.9rem">${escapeHtml(f.message)}</div>
          ${f.admin_reply ? `<div class="admin-reply-box"><strong>Admin Reply:</strong> ${escapeHtml(f.admin_reply)}</div>` : ''}
          ${state.isAdmin ? `
            <div style="display:flex;gap:6px;margin-top:4px">
              <button class="btn btn-ghost btn-sm" data-fbreply>💬 Reply</button>
              <button class="btn btn-ghost btn-sm" data-fbdel>🗑 Delete</button>
            </div>
          ` : ''}
        `;
        if (state.isAdmin) {
          card.querySelector('[data-fbreply]').addEventListener('click', async () => {
            const reply = prompt('Enter Admin Reply:', f.admin_reply || '');
            if (reply === null) return;
            await api(`/api/feedback/${f.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ admin_reply: reply })
            });
            showToast('Reply saved');
            loadFeedback();
          });
          card.querySelector('[data-fbdel]').addEventListener('click', async () => {
            if (!confirm('Delete this feedback?')) return;
            await api(`/api/feedback/${f.id}`, { method: 'DELETE' });
            loadFeedback();
          });
        }
        list.appendChild(card);
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    const student_name = $('fbName').value.trim();
    const message = $('fbMessage').value.trim();
    if (!student_name || !message) return;
    localStorage.setItem('sv_student_name', student_name);
    try {
      await api('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_name,
          rating: Number($('fbRating').value),
          section: $('fbSection').value,
          category: $('fbCategory').value,
          message
        })
      });
      $('fbMessage').value = '';
      showToast('Thank you for your feedback! ⭐');
      await loadFeedback();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function loadSupportTickets(searchCode = '') {
    try {
      let tickets = [];
      if (state.isAdmin || searchCode) {
        const res = await api(`/api/support${searchCode ? `?code=${encodeURIComponent(searchCode)}` : ''}`);
        tickets = res.tickets || [];
      } else if (state.myTicketCodes.length > 0) {
        const all = await Promise.all(
          state.myTicketCodes.slice(-5).map((c) => api(`/api/support?code=${encodeURIComponent(c)}`).then((r) => r.tickets || []).catch(() => []))
        );
        tickets = all.flat();
      }
      $('resultCount').textContent = `${tickets.length} ticket${tickets.length === 1 ? '' : 's'}`;
      const list = $('supportTicketsList');
      list.innerHTML = '';
      if (tickets.length === 0) {
        list.innerHTML = '<div class="muted-text">Submit a ticket on the left or enter your Ticket Code (e.g. SV-1234) above to check status.</div>';
        return;
      }
      const badgeMap = {
        open: ['🟢 Open', 'status-to_read'],
        in_progress: ['🟡 In Progress', 'status-reading'],
        resolved: ['✅ Resolved', 'status-revised']
      };
      for (const t of tickets) {
        const card = document.createElement('div');
        card.className = 'review-card';
        const [stLabel, stClass] = badgeMap[t.status] || badgeMap.open;
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong>🎫 ${escapeHtml(t.ticket_code)} — ${escapeHtml(t.subject)}</strong>
            <span class="status-pill ${stClass}">${stLabel}</span>
          </div>
          <div class="muted-text">${escapeHtml(t.student_name)} • ${escapeHtml(t.category)}${t.contact ? ` • ${escapeHtml(t.contact)}` : ''}</div>
          <div style="font-size:0.9rem">${escapeHtml(t.message)}</div>
          ${t.admin_reply ? `<div class="admin-reply-box"><strong>Support Reply:</strong> ${escapeHtml(t.admin_reply)}</div>` : ''}
          ${state.isAdmin ? `
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
              <button class="btn btn-ghost btn-sm" data-supreply>💬 Reply / Update</button>
              <button class="btn btn-ghost btn-sm" data-supresolve>✅ Mark Resolved</button>
              <button class="btn btn-ghost btn-sm" data-supdel>🗑</button>
            </div>
          ` : ''}
        `;
        if (state.isAdmin) {
          card.querySelector('[data-supreply]').addEventListener('click', async () => {
            const reply = prompt('Support Reply to student:', t.admin_reply || '');
            if (reply === null) return;
            await api(`/api/support/${t.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'in_progress', admin_reply: reply })
            });
            showToast('Ticket updated');
            loadSupportTickets(searchCode);
          });
          card.querySelector('[data-supresolve]').addEventListener('click', async () => {
            await api(`/api/support/${t.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'resolved' })
            });
            showToast('Ticket marked resolved');
            loadSupportTickets(searchCode);
          });
          card.querySelector('[data-supdel]').addEventListener('click', async () => {
            if (!confirm('Delete this ticket?')) return;
            await api(`/api/support/${t.id}`, { method: 'DELETE' });
            loadSupportTickets(searchCode);
          });
        }
        list.appendChild(card);
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSupportSubmit(e) {
    e.preventDefault();
    const student_name = $('supName').value.trim();
    const subject = $('supSubject').value.trim();
    const message = $('supMessage').value.trim();
    if (!student_name || !subject || !message) return;
    localStorage.setItem('sv_student_name', student_name);
    try {
      const { ticket } = await api('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_name,
          contact: $('supContact').value.trim(),
          category: $('supCategory').value,
          subject,
          message
        })
      });
      state.myTicketCodes.push(ticket.ticket_code);
      localStorage.setItem('sv_my_tickets', JSON.stringify(state.myTicketCodes.slice(-20)));
      $('supSubject').value = '';
      $('supMessage').value = '';
      showToast(`Ticket created! Code: ${ticket.ticket_code}`);
      await loadSupportTickets();
    } catch (err) {
      showToast(err.message);
    }
  }

  function filterByHashtag(tag) {
    const clean = String(tag || '').replace(/^#/, '').trim();
    state.searchQuery = clean;
    $('searchInput').value = clean;
    $('clearSearchBtn').classList.toggle('hidden', !clean);
    if (!$('readerOverlay').classList.contains('hidden')) closeReader();
    if (state.view !== 'syllabus' && state.view !== 'all' && !state.view.startsWith('subject:')) {
      selectView('all');
    } else {
      loadMaterials();
    }
  }

  function bindEvents() {
    if (state.darkMode) document.body.classList.add('dark');
    $('themeToggleBtn').textContent = state.darkMode ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode';
    $('viewToggleBtn').textContent = state.listView ? '▤' : '▦';

    $('themeToggleBtn').addEventListener('click', () => {
      state.darkMode = !state.darkMode;
      document.body.classList.toggle('dark', state.darkMode);
      localStorage.setItem('sv_dark_mode', state.darkMode ? '1' : '0');
      $('themeToggleBtn').textContent = state.darkMode ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode';
    });

    $('viewToggleBtn').addEventListener('click', () => {
      state.listView = !state.listView;
      localStorage.setItem('sv_list_view', state.listView ? '1' : '0');
      $('viewToggleBtn').textContent = state.listView ? '▤' : '▦';
      renderMaterials();
    });

    $('openSidebarBtn').addEventListener('click', openSidebarMobile);
    $('closeSidebarBtn').addEventListener('click', closeSidebarMobile);
    $('sidebarBackdrop').addEventListener('click', closeSidebarMobile);

    document.querySelectorAll('.sidebar .nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => selectView(btn.dataset.view));
    });

    document.querySelectorAll('#mobileBottomNav .mb-nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => selectView(btn.dataset.view));
    });

    if ($('goalSelect')) {
      $('goalSelect').value = state.goal;
      $('goalSelect').addEventListener('change', (e) => setGoal(e.target.value));
    }

    document.querySelectorAll('#doubtsSubNav [data-doubt-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.doubtsTab = btn.dataset.doubtTab;
        selectView('doubts');
      });
    });

    $('jumpToLiveBtn').addEventListener('click', () => selectView('live'));

    document.querySelectorAll('#syllabusTagBar .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#syllabusTagBar .chip').forEach((c) => c.classList.toggle('active', c === chip));
        filterByHashtag(chip.dataset.stag || '');
      });
    });

    document.querySelectorAll('#typeFilters .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.typeFilter = chip.dataset.type;
        document.querySelectorAll('#typeFilters .chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        loadMaterials();
      });
    });

    $('statusFilter').addEventListener('change', (e) => {
      state.statusFilter = e.target.value;
      if (state.isAdmin) loadMaterials();
      else renderMaterials();
    });

    const debounce = (fn, delay = 250) => {
      let timer = null;
      const debounced = (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = null;
          fn(...args);
        }, delay);
      };
      debounced.cancel = () => {
        clearTimeout(timer);
        timer = null;
      };
      return debounced;
    };

    const runSearch = () => {
      if (state.view === 'home') renderHomeView();
      else if (state.view === 'batches') renderBatchesView();
      else if (state.view === 'teachers' || (state.view === 'doubts' && state.doubtsTab === 'teachers')) renderTeachersView();
      else if (state.view === 'live') renderLiveView();
      else if (state.view.startsWith('videos')) renderVideosView();
      else loadMaterials();
    };

    const debouncedSearch = debounce(runSearch, 250);

    $('searchInput').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      $('clearSearchBtn').classList.toggle('hidden', !state.searchQuery);
      debouncedSearch();
    });

    $('searchInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        debouncedSearch.cancel();
        runSearch();
      }
    });

    $('clearSearchBtn').addEventListener('click', () => {
      debouncedSearch.cancel();
      $('searchInput').value = '';
      state.searchQuery = '';
      $('clearSearchBtn').classList.add('hidden');
      runSearch();
    });

    document.querySelectorAll('#videoCategoryChips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.videoCatFilter = chip.dataset.vcat;
        document.querySelectorAll('#videoCategoryChips .chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        populateVideoBranchOptions();
        renderVideosView();
      });
    });

    $('videoBranchSelect').addEventListener('change', (e) => {
      state.videoBranchFilter = e.target.value;
      renderVideosView();
    });

    $('videoDurationSelect').addEventListener('change', (e) => {
      state.videoDurationFilter = e.target.value;
      renderVideosView();
    });

    $('videoLangSelect').addEventListener('change', (e) => {
      state.videoLangFilter = e.target.value;
      renderVideosView();
    });

    document.querySelectorAll('#teacherSectionChips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.teacherSectionFilter = chip.dataset.tsec;
        document.querySelectorAll('#teacherSectionChips .chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        renderTeachersView();
      });
    });

    document.querySelectorAll('#teacherLangChips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.teacherLangFilter = chip.dataset.tlang;
        document.querySelectorAll('#teacherLangChips .chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        renderTeachersView();
      });
    });

    $('openAddModalBtn').addEventListener('click', () => openMaterialModal());
    if ($('quickUploadFileBtn')) {
      $('quickUploadFileBtn').addEventListener('click', () => {
        openMaterialModal();
        switchMaterialTab('file');
        $('matFile').accept = 'image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.csv,.zip';
        $('matFile').click();
      });
    }
    if ($('quickUploadImageBtn')) {
      $('quickUploadImageBtn').addEventListener('click', () => {
        openMaterialModal();
        switchMaterialTab('file');
        $('matFile').accept = 'image/*';
        $('matFile').click();
      });
    }
    if ($('quickUploadVideoBtn')) {
      $('quickUploadVideoBtn').addEventListener('click', () => {
        openVideoModal();
        if ($('vidFile')) $('vidFile').click();
      });
    }
    if ($('vidFile')) {
      $('vidFile').addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        if ($('selectedVideoFileName')) $('selectedVideoFileName').textContent = `${f.name} (${formatBytes(f.size)})`;
        if (!$('vidTitle').value.trim()) $('vidTitle').value = f.name.replace(/\.[^.]+$/, '');
      });
    }
    $('emptyAddBtn').addEventListener('click', () => openMaterialModal());
    $('openSubjectModalBtn').addEventListener('click', () => openSubjectModal());
    $('addTeacherBtn').addEventListener('click', () => openTeacherModal());
    $('addLiveBtn').addEventListener('click', () => openLiveModal());
    $('goLiveDirectBtn').addEventListener('click', () => openLiveModal());
    if ($('hubGoLiveBtn')) {
      $('hubGoLiveBtn').addEventListener('click', () => openLiveModal());
    }
    if ($('hubUploadVideoBtn')) {
      $('hubUploadVideoBtn').addEventListener('click', () => openVideoModal());
    }
    if ($('hubDoPostBtn')) {
      $('hubDoPostBtn').addEventListener('click', () => openMaterialModal());
    }
    if ($('hubScheduleLiveBtn')) {
      $('hubScheduleLiveBtn').addEventListener('click', () => openLiveModal());
    }
    if ($('hubCancelLiveBtn')) {
      $('hubCancelLiveBtn').addEventListener('click', () => {
        const srv = getActiveServerBroadcastSession();
        if (liveBroadcast.active) {
          stopInAppBroadcast(true);
        } else if (srv) {
          stopInAppBroadcast(true, srv.id);
        } else {
          showToast('Abhi koi active live stream nahi chal rahi hai.');
        }
      });
    }
    if ($('hubSavedLiveBtn')) {
      $('hubSavedLiveBtn').addEventListener('click', () => {
        const firstRec = document.querySelector('#liveContainer [data-lwatch-rec], #liveContainer .live-card');
        if (firstRec) firstRec.scrollIntoView({ behavior: 'smooth', block: 'center' });
        else showToast('Abhi koi saved live video nahi hai.');
      });
    }
    $('saveAndGoLiveBtn').addEventListener('click', () => saveLiveSessionFromModal(true));
    $('liveToggleMicBtn').addEventListener('click', toggleBroadcastMic);
    $('liveToggleCamBtn').addEventListener('click', toggleBroadcastCam);
    $('liveFlipCamBtn').addEventListener('click', flipBroadcastCamera);
    $('liveShareScreenBtn').addEventListener('click', shareBroadcastScreen);
    if ($('liveWhiteboardBtn')) {
      $('liveWhiteboardBtn').addEventListener('click', startBroadcastWhiteboard);
    }
    if ($('liveBackToCamBtn')) {
      $('liveBackToCamBtn').addEventListener('click', switchBroadcastBackToCamera);
    }
    if ($('liveToggleRecordBtn')) {
      $('liveToggleRecordBtn').addEventListener('click', toggleBroadcastRecord);
    }
    if ($('teacherEndF2fBtn')) {
      $('teacherEndF2fBtn').addEventListener('click', () => endTeacherF2fCall(true));
    }
    if ($('studentEndF2fBtn')) {
      $('studentEndF2fBtn').addEventListener('click', () => endStudentF2fCall(true));
    }
    if ($('studentFlipCamBtn')) {
      $('studentFlipCamBtn').addEventListener('click', flipStudentF2fCamera);
    }
    if ($('liveAlertCloseBtn')) {
      $('liveAlertCloseBtn').addEventListener('click', () => $('liveAlertPopup').classList.add('hidden'));
    }
    if ($('liveAlertLaterBtn')) {
      $('liveAlertLaterBtn').addEventListener('click', () => $('liveAlertPopup').classList.add('hidden'));
    }
    if ($('liveAlertJoinBtn')) {
      $('liveAlertJoinBtn').addEventListener('click', () => {
        $('liveAlertPopup').classList.add('hidden');
        selectView('live');
        if (liveAlertSession && liveAlertSession.is_broadcasting) {
          openInAppLivePlayer(liveAlertSession);
        } else if (liveAlertSession && liveAlertSession.stream_url) {
          const ext = safeUrl(liveAlertSession.stream_url);
          if (ext) window.open(ext, '_blank', 'noopener,noreferrer');
        }
      });
    }
    $('liveStopBroadcastBtn').addEventListener('click', () => stopInAppBroadcast(true));
    if ($('liveStopBroadcastTopBtn')) {
      $('liveStopBroadcastTopBtn').addEventListener('click', () => stopInAppBroadcast(true));
    }
    $('liveReconnectBtn').addEventListener('click', () => {
      if (liveWatch.session) {
        if (liveWatch.isRecordingPlayback) openRecordedLivePlayer(liveWatch.session);
        else openInAppLivePlayer(liveWatch.session);
      }
    });
    $('liveCloseWatchBtn').addEventListener('click', closeInAppLivePlayer);
    if ($('liveCloseWatchTopBtn')) {
      $('liveCloseWatchTopBtn').addEventListener('click', closeInAppLivePlayer);
    }
    if ($('liveWatchSpeedSelect')) {
      $('liveWatchSpeedSelect').addEventListener('change', (e) => {
        const v = $('liveWatchVideo');
        const rate = Number(e.target.value) || 1;
        if (v) v.playbackRate = rate;
        showToast(`Playback speed: ${rate}x`);
      });
    }
    document.querySelectorAll('#liveRoomTabs [data-lroomtab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.lroomtab;
        document.querySelectorAll('#liveRoomTabs [data-lroomtab]').forEach((t) => {
          t.classList.toggle('active', t.dataset.lroomtab === target);
        });
        ['chat', 'notes', 'doubt', 'polls'].forEach((k) => {
          const pane = $(`liveRoomTab-${k}`);
          if (pane) pane.classList.toggle('hidden', k !== target);
        });
      });
    });
    if ($('liveRoomOpenLibBtn')) {
      $('liveRoomOpenLibBtn').addEventListener('click', () => selectView('all'));
    }
    if ($('liveRoomOpenAiBtn')) {
      $('liveRoomOpenAiBtn').addEventListener('click', () => selectView('doubts'));
    }
    document.querySelectorAll('#libraryCategoryChips [data-libcat]').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.libraryCategory = chip.dataset.libcat || 'all';
        document.querySelectorAll('#libraryCategoryChips [data-libcat]').forEach((c) => {
          c.classList.toggle('active', c.dataset.libcat === state.libraryCategory);
        });
        renderMaterials();
      });
    });
    if ($('liveWatchFullscreenBtn')) {
      $('liveWatchFullscreenBtn').addEventListener('click', () => {
        enterLandscapeFullscreen($('liveWatchStage') || $('liveWatchVideo'));
      });
    }
    if ($('liveStudioFullscreenBtn')) {
      $('liveStudioFullscreenBtn').addEventListener('click', () => {
        enterLandscapeFullscreen($('liveBroadcasterStage') || $('liveBroadcasterPreview'));
      });
    }
    if ($('liveWatchPauseBtn')) {
      $('liveWatchPauseBtn').addEventListener('click', () => {
        const v = $('liveWatchVideo');
        if (!v) return;
        if (v.paused) {
          v.play().catch(() => {});
          $('liveWatchPauseBtn').textContent = '⏸ Pause';
        } else {
          v.pause();
          $('liveWatchPauseBtn').textContent = '▶ Resume';
        }
      });
    }
    if ($('liveInviteBtn')) {
      $('liveInviteBtn').addEventListener('click', inviteStudentsToLive);
    }
    if ($('liveOpenPollBtn')) {
      $('liveOpenPollBtn').addEventListener('click', () => {
        if ($('livePollBuilder')) $('livePollBuilder').classList.toggle('hidden');
      });
    }
    if ($('livePollCancelBtn')) {
      $('livePollCancelBtn').addEventListener('click', () => {
        if ($('livePollBuilder')) $('livePollBuilder').classList.add('hidden');
      });
    }
    if ($('livePollTypeSelect')) {
      $('livePollTypeSelect').addEventListener('change', (e) => {
        if ($('livePollAbcdGrid')) {
          $('livePollAbcdGrid').classList.toggle('hidden', e.target.value === 'yesno');
        }
      });
    }
    if ($('livePollLaunchBtn')) {
      $('livePollLaunchBtn').addEventListener('click', async () => {
        if (!liveBroadcast.sessionId) return;
        const question = ($('livePollQuestionInput') && $('livePollQuestionInput').value.trim()) || '';
        const type = ($('livePollTypeSelect') && $('livePollTypeSelect').value) || 'abcd';
        const options = type === 'yesno'
          ? ['Yes', 'No']
          : [
              ($('livePollOptA') && $('livePollOptA').value.trim()) || 'Option A',
              ($('livePollOptB') && $('livePollOptB').value.trim()) || 'Option B',
              ($('livePollOptC') && $('livePollOptC').value.trim()) || 'Option C',
              ($('livePollOptD') && $('livePollOptD').value.trim()) || 'Option D'
            ];
        const rawCorrect = $('livePollCorrectSelect') ? $('livePollCorrectSelect').value : '';
        const correctIndex = rawCorrect !== '' ? Number(rawCorrect) : null;
        try {
          const res = await api(`/api/live/${liveBroadcast.sessionId}/poll`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question, type, options, correctIndex })
          });
          renderLivePollOverlay($('teacherPollOverlay'), res.poll, liveBroadcast.sessionId, true);
          if ($('livePollQuestionInput')) $('livePollQuestionInput').value = '';
          if ($('livePollBuilder')) $('livePollBuilder').classList.add('hidden');
          showToast('📊 Live Poll launched!');
        } catch (err) {
          showToast(err.message);
        }
      });
    }
    if ($('livePollCloseActiveBtn')) {
      $('livePollCloseActiveBtn').addEventListener('click', async () => {
        if (!liveBroadcast.sessionId) return;
        try {
          const res = await api(`/api/live/${liveBroadcast.sessionId}/poll`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'close' })
          });
          renderLivePollOverlay($('teacherPollOverlay'), res.poll, liveBroadcast.sessionId, true);
          showToast('Poll ended');
        } catch (err) {
          showToast(err.message);
        }
      });
    }
    if ($('teacherLiveCommentForm')) {
      $('teacherLiveCommentForm').addEventListener('submit', (e) => {
        e.preventDefault();
        submitLiveComment(liveBroadcast.sessionId, $('teacherLiveCommentInput'), $('teacherLiveCommentsList'), $('teacherLiveCommentCount'));
      });
    }
    if ($('studentLiveCommentForm')) {
      $('studentLiveCommentForm').addEventListener('submit', (e) => {
        e.preventDefault();
        submitLiveComment(liveWatch.sessionId, $('studentLiveCommentInput'), $('studentLiveCommentsList'), $('studentLiveCommentCount'));
      });
    }
    if ($('liveWatchSwitchSelect')) {
      $('liveWatchSwitchSelect').addEventListener('change', (e) => {
        const targetId = Number(e.target.value);
        const found = (state.liveSessions || []).find((s) => Number(s.id) === targetId);
        if (!found) return;
        if (found.is_broadcasting) openInAppLivePlayer(found);
        else if (found.recording_url) openRecordedLivePlayer(found);
      });
    }
    if ($('floatingLiveReturnBtn')) {
      $('floatingLiveReturnBtn').addEventListener('click', () => {
        selectView('live');
        if (liveBroadcast.active && $('liveBroadcasterPanel')) {
          $('liveBroadcasterPanel').classList.remove('hidden');
          $('liveBroadcasterPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (liveWatch.sessionId && $('liveWatchPanel')) {
          $('liveWatchPanel').classList.remove('hidden');
          $('liveWatchPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
    if ($('floatingLiveActionBtn')) {
      $('floatingLiveActionBtn').addEventListener('click', () => {
        const serverBroadcast = !liveBroadcast.active ? getActiveServerBroadcastSession() : null;
        if (liveBroadcast.active) {
          stopInAppBroadcast(true);
        } else if (serverBroadcast) {
          stopInAppBroadcast(true, serverBroadcast.id);
        } else if (liveWatch.sessionId) {
          closeInAppLivePlayer();
        }
      });
    }
    $('addVideoBtn').addEventListener('click', () => openVideoModal());
    $('openAdminPanelBtn').addEventListener('click', () => openAdminPanel('overview'));
    $('openQuickAdminBtn').addEventListener('click', () => openAdminPanel('content'));

    $('openLoginModalBtn').addEventListener('click', () => {
      showLoginView(false);
      $('loginModal').classList.remove('hidden');
    });
    $('showForgotBtn').addEventListener('click', () => showLoginView(true));
    $('backToLoginBtn').addEventListener('click', () => showLoginView(false));
    $('logoutBtn').addEventListener('click', handleLogout);

    // Auto-hide, lock & log out Admin mode on inactivity or backgrounding
    ['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
      document.addEventListener(evt, () => {
        if (state.isAdmin) resetAdminAutoLockTimer();
      }, { passive: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (!state.isAdmin) return;
      if (document.hidden) {
        if (adminBgTimer) clearTimeout(adminBgTimer);
        adminBgTimer = setTimeout(() => {
          if (liveBroadcast.active) return;
          lockAndLogoutAdmin('Admin mode auto-locked & logged out');
        }, ADMIN_BG_LOCK_MS);
      } else {
        if (adminBgTimer) {
          clearTimeout(adminBgTimer);
          adminBgTimer = null;
        }
        resetAdminAutoLockTimer();
      }
    });
    $('loginForm').addEventListener('submit', handleLoginSubmit);
    $('recoverForm').addEventListener('submit', handleRecoverSubmit);
    document.querySelectorAll('#staffAuthTabs .tab').forEach((tab) => {
      tab.addEventListener('click', () => switchStaffLoginTab(tab.dataset.stafftab));
    });
    if ($('showTeacherReqBtn')) {
      $('showTeacherReqBtn').addEventListener('click', () => {
        $('teacherLoginForm').classList.add('hidden');
        $('teacherRequestForm').classList.remove('hidden');
        if ($('teacherReqStatusBox')) $('teacherReqStatusBox').classList.add('hidden');
        if ($('teacherReqError')) $('teacherReqError').classList.add('hidden');
      });
    }
    if ($('backToTeacherLoginBtn')) {
      $('backToTeacherLoginBtn').addEventListener('click', () => {
        $('teacherRequestForm').classList.add('hidden');
        $('teacherLoginForm').classList.remove('hidden');
      });
    }
    if ($('teacherLoginForm')) {
      $('teacherLoginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = $('teacherLoginError');
        if (errEl) errEl.classList.add('hidden');
        try {
          const res = await api('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: $('teacherLoginUserInput').value.trim(),
              password: $('teacherLoginPassInput').value
            })
          });
          $('teacherLoginPassInput').value = '';
          $('loginModal').classList.add('hidden');
          state.isAdmin = true;
          state.staffRole = (res && res.role) || 'teacher';
          updateAuthUI();
          updateStudentUI();
          showToast(`👩‍🏫 Signed in as ${res.username || 'Teacher'}`);
          await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadVideos(), loadMaterials()]);
        } catch (err) {
          if (errEl) {
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
          }
        }
      });
    }
    if ($('teacherRequestForm')) {
      $('teacherRequestForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = $('teacherReqError');
        const statusEl = $('teacherReqStatusBox');
        if (errEl) errEl.classList.add('hidden');
        if (statusEl) statusEl.classList.add('hidden');
        const verifyMethod = ($('teacherReqVerifySelect') && $('teacherReqVerifySelect').value) || 'bot';
        let firebaseIdToken = '';
        if (verifyMethod === 'email') {
          const fbAuth = ensureFirebaseAuth();
          if (fbAuth && fbAuth.currentUser && fbAuth.currentUser.getIdToken) {
            firebaseIdToken = await fbAuth.currentUser.getIdToken().catch(() => '');
          }
        }
        try {
          const res = await api('/api/teacher/request-access', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: $('teacherReqNameInput').value.trim(),
              username: $('teacherReqUserInput').value.trim(),
              email: $('teacherReqEmailInput') ? $('teacherReqEmailInput').value.trim() : '',
              mobile: $('teacherReqMobileInput') ? $('teacherReqMobileInput').value.trim() : '',
              aadhaar: $('teacherReqAadhaarInput') ? $('teacherReqAadhaarInput').value.trim() : '',
              qualification: $('teacherReqQualInput') ? $('teacherReqQualInput').value.trim() : '',
              subject: $('teacherReqSubInput').value.trim(),
              password: $('teacherReqPassInput').value,
              verifyMethod,
              firebaseIdToken
            })
          });
          if (statusEl) {
            statusEl.textContent = `✅ ${res.message}`;
            statusEl.classList.remove('hidden');
          }
          $('teacherReqPassInput').value = '';
          showToast('Teacher request submitted! Waiting for Admin approval.');
        } catch (err) {
          if (errEl) {
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
          }
        }
      });
    }
    $('passwordForm').addEventListener('submit', handlePasswordSubmit);

    // Admin Panel
    document.querySelectorAll('#adminPanelTabs .tab').forEach((tab) => {
      tab.addEventListener('click', () => switchAdminTab(tab.dataset.atab));
    });
    document.querySelectorAll('[data-admin-jump]').forEach((btn) => {
      btn.addEventListener('click', () => switchAdminTab(btn.dataset.adminJump));
    });
    if ($('settingsAddMaterialBtn')) {
      $('settingsAddMaterialBtn').addEventListener('click', () => {
        $('adminPanelModal').classList.add('hidden');
        openMaterialModal();
      });
    }
    if ($('settingsClearCacheBtn')) {
      $('settingsClearCacheBtn').addEventListener('click', async () => {
        try {
          await api('/api/admin/cache/clear', { method: 'POST' });
          showToast('Cache cleared!');
        } catch (err) {
          showToast(err.message);
        }
      });
    }
    if ($('settingsRunBackupBtn')) {
      $('settingsRunBackupBtn').addEventListener('click', async () => {
        try {
          const res = await api('/api/admin/backups/run', { method: 'POST' });
          showToast(`Backup created: ${res.backup ? res.backup.filename : 'OK'}`);
        } catch (err) {
          showToast(err.message);
        }
      });
    }
    if ($('firebaseSettingsForm')) {
      $('firebaseSettingsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/admin/firebase-config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              apiKey: $('firebaseApiKeyInput').value.trim(),
              authDomain: $('firebaseAuthDomainInput').value.trim(),
              projectId: $('firebaseProjectIdInput').value.trim(),
              appId: $('firebaseAppIdInput').value.trim()
            })
          });
          firebaseAuthState.enabled = Boolean(res.enabled);
          firebaseAuthState.config = res.config || null;
          firebaseAuthState.app = null;
          firebaseAuthState.recaptchaVerifier = null;
          if ($('firebaseGatewayStatus')) {
            $('firebaseGatewayStatus').textContent = res.enabled
              ? `✅ Active (${res.config.projectId})`
              : '⚠️ Not configured';
          }
          showToast('Firebase OTP settings saved!');
        } catch (err) {
          showToast(err.message);
        }
      });
    }

    if ($('smsSettingsForm')) {
      $('smsSettingsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/admin/sms-key', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              provider: $('smsProviderSelect').value,
              apiKey: $('smsApiKeyInput').value.trim(),
              webhookUrl: $('smsWebhookUrlInput').value.trim()
            })
          });
          $('smsApiKeyInput').value = '';
          if ($('smsGatewayStatus')) {
            $('smsGatewayStatus').textContent = res.configured
              ? `✅ Active (${res.provider.toUpperCase()})`
              : '⚠️ Not configured (Demo OTP mode)';
          }
          showToast('Mobile OTP SMS settings saved!');
        } catch (err) {
          showToast(err.message);
        }
      });
    }

    // Secret 5-tap (Teacher) / 10-tap (Admin) gesture on StudyVolet Brand Logo inside 3-line menu
    const logoTargets = [
      document.querySelector('.sidebar-header .brand')
    ].filter(Boolean);
    logoTargets.forEach((logoEl) => {
      let tapCount = 0;
      let tapTimer = null;
      logoEl.addEventListener('click', () => {
        tapCount += 1;
        if (tapTimer) clearTimeout(tapTimer);
        if (tapCount >= 10) {
          tapCount = 0;
          closeSidebarMobile();
          showLoginView(false);
          switchStaffLoginTab('admin');
          $('loginModal').classList.remove('hidden');
          return;
        }
        tapTimer = setTimeout(() => {
          const count = tapCount;
          tapCount = 0;
          if (count >= 5 && count < 10) {
            closeSidebarMobile();
            showLoginView(false);
            switchStaffLoginTab('teacher');
            $('loginModal').classList.remove('hidden');
          }
        }, 520);
      });
    });
    $('apQuickAddMat').addEventListener('click', () => openMaterialModal());
    $('apQuickAddVideo').addEventListener('click', () => openVideoModal());
    $('apQuickAddSub').addEventListener('click', () => openSubjectModal());
    $('apQuickAddTeacher').addEventListener('click', () => openTeacherModal());
    $('apQuickAddLive').addEventListener('click', () => openLiveModal());
    $('apSearchInput').addEventListener('input', debounce(renderAdminTable, 220));
    $('apSelectAll').addEventListener('change', (e) => {
      document.querySelectorAll('.ap-row-check').forEach((cb) => {
        cb.checked = e.target.checked;
      });
    });
    $('apApplyBulkBtn').addEventListener('click', handleBulkApply);
    $('siteSettingsForm').addEventListener('submit', handleSiteSettingsSubmit);
    $('importBackupInput').addEventListener('change', handleImportBackup);

    $('copyRecoveryBtn').addEventListener('click', async () => {
      const rk = $('apRecoveryKey').textContent;
      try {
        await navigator.clipboard.writeText(rk);
        showToast('Admin Key copied!');
      } catch {
        showToast(rk);
      }
    });

    $('regenRecoveryBtn').addEventListener('click', async () => {
      if (!confirm('Generate a new Admin Key? Your old key will stop working.')) return;
      try {
        const { recoveryKey } = await api('/api/admin/recovery/regenerate', { method: 'POST' });
        $('apRecoveryKey').textContent = recoveryKey;
        showToast('New Admin Key generated');
      } catch (err) {
        showToast(err.message);
      }
    });

    $('logoutAllBtn').addEventListener('click', async () => {
      if (!confirm('Log out all active Admin sessions on every device?')) return;
      await api('/api/admin/logout-all', { method: 'POST' });
      state.isAdmin = false;
      state.staffRole = '';
      $('adminPanelModal').classList.add('hidden');
      updateAuthUI();
      showToast('All admin sessions logged out');
      await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadMaterials()]);
    });

    // Material, Subject, Teacher, Live forms
    document.querySelectorAll('#materialTypeTabs .tab').forEach((tab) => {
      tab.addEventListener('click', () => switchMaterialTab(tab.dataset.tab));
    });

    $('togglePreviewBtn').addEventListener('click', () => {
      const preview = $('noteLivePreview');
      const textarea = $('matContent');
      const showing = !preview.classList.contains('hidden');
      if (showing) {
        preview.classList.add('hidden');
        textarea.classList.remove('hidden');
        $('togglePreviewBtn').textContent = 'Preview';
      } else {
        preview.innerHTML = renderMarkdown(textarea.value) || '<p class="muted-text">Nothing to preview yet.</p>';
        preview.classList.remove('hidden');
        textarea.classList.add('hidden');
        $('togglePreviewBtn').textContent = 'Edit';
      }
    });

    $('matFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        $('selectedFileName').textContent = `${file.name} (${formatBytes(file.size)})`;
        if (!$('matTitle').value.trim()) {
          $('matTitle').value = file.name.replace(/\.[^.]+$/, '');
        }
      }
    });

    const dz = $('dropzone');
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      if (e.dataTransfer.files.length > 0) {
        $('matFile').files = e.dataTransfer.files;
        $('matFile').dispatchEvent(new Event('change'));
      }
    });

    $('materialForm').addEventListener('submit', handleMaterialSubmit);
    $('subjectForm').addEventListener('submit', handleSubjectSubmit);
    $('deleteSubjectBtn').addEventListener('click', handleDeleteSubject);
    $('teacherForm').addEventListener('submit', handleTeacherSubmit);
    $('deleteTeacherBtn').addEventListener('click', handleDeleteTeacher);
    $('liveForm').addEventListener('submit', handleLiveSubmit);
    $('deleteLiveBtn').addEventListener('click', handleDeleteLive);
    $('videoForm').addEventListener('submit', handleVideoSubmit);
    $('deleteVideoBtn').addEventListener('click', handleDeleteVideo);

    // Student Stream Login & Chat events
    $('openStudentLoginViewBtn').addEventListener('click', () => selectView('stream-login'));
    $('studentTopBtn').addEventListener('click', () => selectView('stream-login'));
    $('studentSwitchBtn').addEventListener('click', () => selectView('stream-login'));
    $('chatSwitchBranchBtn').addEventListener('click', () => selectView('stream-login'));
    $('bannerMyClassesBtn').addEventListener('click', () => {
      if (state.student) selectView(`videos:${state.student.stream}`);
    });
    $('bannerMyTeachersBtn').addEventListener('click', () => {
      if (state.student) {
        state.teacherSectionFilter = state.student.stream;
        document.querySelectorAll('#teacherSectionChips .chip').forEach((c) => c.classList.toggle('active', c.dataset.tsec === state.teacherSectionFilter));
      }
      selectView('teachers');
    });
    $('bannerMyChatBtn').addEventListener('click', () => selectView('chat'));
    $('bannerSwitchBtn').addEventListener('click', () => selectView('stream-login'));
    $('studentLogoutBtn').addEventListener('click', handleStudentLogout);
    $('subRefreshBtn').addEventListener('click', refreshStudentSubscription);
    $('redeemKeyForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('redeemError').classList.add('hidden');
      try {
        const res = await api('/api/student/subscription/redeem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: $('redeemCodeInput').value.trim() })
        });
        state.student = res.student;
        $('redeemCodeInput').value = '';
        updateStudentUI();
        await Promise.all([loadSubjects(), loadTeachers(), loadLiveSessions(), loadVideos(), loadMaterials()]);
        showToast('Subscription Activated! Branch unlocked 🎉');
        selectView(`videos:${state.student.stream}`);
      } catch (err) {
        $('redeemError').textContent = err.message;
        $('redeemError').classList.remove('hidden');
      }
    });
    $('requestSubForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('subReqError').classList.add('hidden');
      try {
        const res = await api('/api/student/subscription/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plan: $('subPlanSelect').value,
            payment_ref: $('subRefInput').value.trim()
          })
        });
        state.student = res.student;
        $('subRefInput').value = '';
        updateStudentUI();
        renderSubscriptionView();
        showToast('Subscription request sent to Admin! 📩');
      } catch (err) {
        $('subReqError').textContent = err.message;
        $('subReqError').classList.remove('hidden');
      }
    });

    $('adminGrantSubForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/subscriptions/grant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mobile: $('admSubMobile').value.trim(),
            stream: $('admSubStream').value,
            plan: $('admSubPlan').value,
            days: Number($('admSubDays').value)
          })
        });
        $('admSubMobile').value = '';
        showToast('Student subscription activated!');
        await loadAdminOverview();
      } catch (err) {
        showToast(err.message);
      }
    });
    $('adminCreateKeyForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/activation-keys', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: $('admKeyCode').value.trim(),
            stream: $('admKeyStream').value,
            days: Number($('admKeyDays').value),
            max_uses: Number($('admKeyMaxUses').value)
          })
        });
        $('admKeyCode').value = '';
        showToast('Activation key created!');
        await loadAdminOverview();
      } catch (err) {
        showToast(err.message);
      }
    });

    document.querySelectorAll('#studentAuthTabs .tab').forEach((tab) => {
      tab.addEventListener('click', () => switchStudentAuthTab(tab.dataset.sauth));
    });
    $('studentBotForm').addEventListener('submit', handleStudentBotSubmit);
    $('sendOtpBtn').addEventListener('click', handleSendOtp);
    if ($('refreshOtpCaptchaBtn')) {
      $('refreshOtpCaptchaBtn').addEventListener('click', () => {
        refreshOtpCaptcha(true);
        startOtpCaptchaAutoRefresh();
        if ($('stuOtpCaptchaInput')) $('stuOtpCaptchaInput').focus();
      });
    }
    $('studentOtpForm').addEventListener('submit', handleStudentOtpSubmit);
    if ($('studentEmailForm')) {
      $('studentEmailForm').addEventListener('submit', (e) => {
        e.preventDefault();
        handleEmailAuth(false);
      });
    }
    if ($('emailSignUpBtn')) $('emailSignUpBtn').addEventListener('click', () => handleEmailAuth(true));
    if ($('googleSignInBtn')) $('googleSignInBtn').addEventListener('click', handleGoogleSignIn);
    if ($('emailResetPassBtn')) $('emailResetPassBtn').addEventListener('click', handleEmailPasswordReset);
    $('studentLoginForm').addEventListener('submit', handleStudentLoginSubmit);
    if ($('ownerDetectedBanner')) $('ownerDetectedBanner').classList.add('hidden');

    if ($('adminBotSettingsForm')) {
      $('adminBotSettingsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const botPayload = {
            bot_enabled: $('botEnabledInput').checked,
            bot_mode: $('botModeSelect').value,
            bot_auto_approve_sub: $('botAutoSubInput').checked,
            bot_auto_approve_days: Number($('botAutoDaysInput').value || 0),
            telegram_admin_chat_id: $('botTgChatIdInput').value.trim()
          };
          const nextTgToken = $('botTgTokenInput').value.trim();
          if (nextTgToken) botPayload.telegram_bot_token = nextTgToken;
          const res = await api('/api/admin/bot', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(botPayload)
          });
          state.adminBotSettings = res.botSettings;
          state.adminBotConfirmations = res.confirmations || [];
          state.settings.bot_enabled = res.botSettings.bot_enabled;
          state.settings.bot_mode = res.botSettings.bot_mode;
          renderAdminBot();
          showToast('Bot settings saved! 🤖');
        } catch (err) {
          showToast(err.message);
        }
      });
    }
    if ($('testTgBotBtn')) {
      $('testTgBotBtn').addEventListener('click', async () => {
        try {
          await api('/api/admin/bot/test-telegram', { method: 'POST' });
          showToast('Test message sent to Telegram! 📨');
        } catch (err) {
          showToast(err.message);
        }
      });
    }
    if ($('refreshBotQueueBtn')) {
      $('refreshBotQueueBtn').addEventListener('click', () => loadAdminOverview());
    }

    // Chat, AI Teacher, Feedback & Support events
    document.querySelectorAll('#chatRoomChips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.chatRoom = chip.dataset.room;
        document.querySelectorAll('#chatRoomChips .chip').forEach((c) => c.classList.toggle('active', c === chip));
        loadChatMessages();
      });
    });
    $('chatForm').addEventListener('submit', handleChatSubmit);

    $('aiForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = $('aiQuestionInput').value.trim();
      if (!q) return;
      $('aiQuestionInput').value = '';
      askAiQuestion(q);
    });
    document.querySelectorAll('#aiModeBar .ai-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setAiMode(btn.dataset.aimode));
    });
    document.querySelectorAll('#aiQuickChips .chip').forEach((chip) => {
      chip.addEventListener('click', () => askAiQuestion(chip.dataset.aiprompt, chip.dataset.aimode || null));
    });
    if ($('aiSectionSelect')) {
      $('aiSectionSelect').addEventListener('change', loadAiSuggestions);
    }
    if ($('aiClearChatBtn')) {
      $('aiClearChatBtn').addEventListener('click', () => {
        state.aiHistory = [];
        state.aiQuizContext = null;
        localStorage.removeItem('sv_ai_history_v2');
        renderAiMessages();
        showToast('Fresh AI Guru chat started!');
      });
    }
    $('aiConfigKeyBtn').addEventListener('click', openAiSettingsModal);
    if ($('aiSettingsForm')) {
      $('aiSettingsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          gemini_model: $('aiGeminiModelInput').value.trim() || 'gemini-2.5-flash',
          ai_base_url: $('aiCustomUrlInput').value.trim(),
          ai_model: $('aiCustomModelInput').value.trim()
        };
        const gKey = $('aiGeminiKeyInput').value.trim();
        if (gKey) payload.gemini_api_key = gKey;
        const cKey = $('aiCustomKeyInput').value.trim();
        if (cKey) payload.ai_api_key = cKey;
        try {
          const saved = await api('/api/admin/ai-key', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          updateAiStatusBadge(saved);
          $('aiSettingsModal').classList.add('hidden');
          showToast(saved.liveAiEnabled ? `Live AI connected (${saved.provider})!` : 'Saved! Built-in Smart Mentor active.');
        } catch (err) {
          showToast(err.message);
        }
      });
    }
    if ($('aiClearKeysBtn')) {
      $('aiClearKeysBtn').addEventListener('click', async () => {
        try {
          const saved = await api('/api/admin/ai-key', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ gemini_api_key: '', ai_base_url: '', ai_api_key: '', ai_model: '' })
          });
          updateAiStatusBadge(saved);
          $('aiSettingsModal').classList.add('hidden');
          showToast('Switched to Built-in Smart Mentor Mode');
        } catch (err) {
          showToast(err.message);
        }
      });
    }

    $('feedbackForm').addEventListener('submit', handleFeedbackSubmit);
    $('supportForm').addEventListener('submit', handleSupportSubmit);
    $('supportTrackForm').addEventListener('submit', (e) => {
      e.preventDefault();
      loadSupportTickets($('supTrackInput').value.trim());
    });

    document.querySelectorAll('.close-modal').forEach((btn) => {
      btn.addEventListener('click', () => $(btn.dataset.close).classList.add('hidden'));
    });

    // Reader
    $('closeReaderBtn').addEventListener('click', closeReader);

    $('readerShareBtn').addEventListener('click', async () => {
      const shareUrl = window.location.href;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Direct link copied!');
      } catch {
        showToast(shareUrl);
      }
    });

    document.querySelectorAll('[data-rtheme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.readerTheme = btn.dataset.rtheme;
        localStorage.setItem('sv_reader_theme', state.readerTheme);
        applyReaderPreferences();
      });
    });

    document.querySelectorAll('[data-rfont]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.readerFont = btn.dataset.rfont;
        localStorage.setItem('sv_reader_font', state.readerFont);
        applyReaderPreferences();
      });
    });

    $('fontIncBtn').addEventListener('click', () => {
      state.readerFontSize = Math.min(26, state.readerFontSize + 2);
      localStorage.setItem('sv_reader_size', String(state.readerFontSize));
      applyReaderPreferences();
    });

    $('fontDecBtn').addEventListener('click', () => {
      state.readerFontSize = Math.max(13, state.readerFontSize - 2);
      localStorage.setItem('sv_reader_size', String(state.readerFontSize));
      applyReaderPreferences();
    });

    $('readerStatusSelect').addEventListener('change', async (e) => {
      if (!state.activeMaterial) return;
      const nextStatus = e.target.value;
      if (state.isAdmin) {
        try {
          const { material } = await api(`/api/materials/${state.activeMaterial.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: nextStatus })
          });
          state.activeMaterial = material;
          showToast(`Status: ${statusLabel(material.status)}`);
          loadMaterials();
        } catch (err) {
          showToast(err.message);
        }
      } else {
        state.localStatuses[state.activeMaterial.id] = nextStatus;
        localStorage.setItem('sv_local_statuses', JSON.stringify(state.localStatuses));
        showToast(`Your progress: ${statusLabel(nextStatus)}`);
        renderStats();
        renderMaterials();
      }
    });

    $('readerPinBtn').addEventListener('click', () => {
      if (state.activeMaterial && state.isAdmin) togglePin(state.activeMaterial);
    });

    $('readerEditBtn').addEventListener('click', () => {
      if (state.activeMaterial && state.isAdmin) openMaterialModal(state.activeMaterial);
    });

    $('readerDeleteBtn').addEventListener('click', () => {
      if (state.activeMaterial && state.isAdmin) confirmDeleteMaterial(state.activeMaterial);
    });

    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);
      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        $('searchInput').focus();
      } else if (e.key === 'Escape') {
        ['materialModal', 'subjectModal', 'teacherModal', 'liveModal', 'videoModal', 'loginModal', 'studentLoginModal', 'adminPanelModal'].forEach((id) => {
          $(id).classList.add('hidden');
        });
        if (!$('readerOverlay').classList.contains('hidden')) closeReader();
      }
    });
  }

  // =========================================================================
  // StudyVolet Home Dashboard, Batches Classroom & DPP Practice Engine
  // =========================================================================
  function getStreamMeta(streamId) {
    return STREAM_LIST.find((s) => s.id === streamId) || {
      id: 'all',
      icon: '🎓',
      name: 'All Batches & Goals',
      desc: 'Explore all batches, lectures, notes, DPPs, and mentors'
    };
  }

  let gsapRegistered = false;
  function initGsapScrollAnimations(rootEl = document) {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsapRegistered) {
      gsap.registerPlugin(ScrollTrigger);
      gsapRegistered = true;
    }
    try {
      ScrollTrigger.getAll().forEach((st) => st.kill());
      const targets = rootEl.querySelectorAll(
        '.sv-three-hero-stage, .sv-metric-pill, .sv-batch-pill-card, .sv-tiles-2x2 .sv-quick-card, .sv-quick-grid .sv-quick-card, .material-card, .live-card, .video-card, .teacher-card, .profile-glass-card, .live-studio-hub'
      );
      targets.forEach((el, idx) => {
        if (!el.offsetParent && el.style.display === 'none') return;
        gsap.fromTo(
          el,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            delay: Math.min(idx * 0.03, 0.18),
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true
            }
          }
        );
      });
      ScrollTrigger.refresh();
    } catch {
      // ignore animation errors
    }
  }

  let threeHeroState = {
    rafId: null,
    renderer: null,
    scene: null,
    camera: null,
    particles: null,
    targetX: 0,
    targetY: 0,
    pointerBound: false
  };

  const floatingOrbState = {
    el: null,
    canvas: null,
    renderer: null,
    scene: null,
    camera: null,
    mesh: null,
    rafId: null,
    x: 0,
    y: 0,
    vx: 0.65,
    vy: 0.45,
    dragging: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    lastMoveX: 0,
    lastMoveY: 0,
    initialized: false
  };

  function mountFloatingThreeOrb() {
    if (typeof window.THREE === 'undefined') return;
    const THREE = window.THREE;

    if (!floatingOrbState.el) {
      const orb = document.createElement('div');
      orb.id = 'svFloatingThreeOrb';
      orb.setAttribute('title', 'Drag me anywhere');
      orb.innerHTML = '<canvas id="svFloatingThreeOrbCanvas" aria-hidden="true"></canvas>';
      document.body.appendChild(orb);

      const canvas = orb.querySelector('#svFloatingThreeOrbCanvas');
      const size = 62;
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(size, size, false);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
      camera.position.z = 3.6;

      const geo = new THREE.IcosahedronGeometry(0.98, 1);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        wireframe: true,
        transparent: true,
        opacity: 0.72
      });
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);

      const innerGeo = new THREE.SphereGeometry(0.46, 12, 12);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        wireframe: true,
        transparent: true,
        opacity: 0.55
      });
      const innerMesh = new THREE.Mesh(innerGeo, innerMat);
      mesh.add(innerMesh);

      floatingOrbState.el = orb;
      floatingOrbState.canvas = canvas;
      floatingOrbState.renderer = renderer;
      floatingOrbState.scene = scene;
      floatingOrbState.camera = camera;
      floatingOrbState.mesh = mesh;
      floatingOrbState.x = Math.max(16, (window.innerWidth || 360) - 118);
      floatingOrbState.y = 110;
      floatingOrbState.initialized = true;

      orb.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        floatingOrbState.dragging = true;
        orb.classList.add('is-dragging');
        if (orb.setPointerCapture) {
          try { orb.setPointerCapture(e.pointerId); } catch {}
        }
        floatingOrbState.dragOffsetX = e.clientX - floatingOrbState.x;
        floatingOrbState.dragOffsetY = e.clientY - floatingOrbState.y;
        floatingOrbState.lastMoveX = e.clientX;
        floatingOrbState.lastMoveY = e.clientY;
      });

      orb.addEventListener('pointermove', (e) => {
        if (!floatingOrbState.dragging) return;
        const maxX = Math.max(12, window.innerWidth - 70);
        const maxY = Math.max(60, window.innerHeight - 70);
        const nextX = Math.min(maxX, Math.max(8, e.clientX - floatingOrbState.dragOffsetX));
        const nextY = Math.min(maxY, Math.max(52, e.clientY - floatingOrbState.dragOffsetY));
        const dx = e.clientX - floatingOrbState.lastMoveX;
        const dy = e.clientY - floatingOrbState.lastMoveY;
        floatingOrbState.vx = Math.max(-4.5, Math.min(4.5, dx * 0.35)) || floatingOrbState.vx;
        floatingOrbState.vy = Math.max(-4.5, Math.min(4.5, dy * 0.35)) || floatingOrbState.vy;
        floatingOrbState.lastMoveX = e.clientX;
        floatingOrbState.lastMoveY = e.clientY;
        floatingOrbState.x = nextX;
        floatingOrbState.y = nextY;
        orb.style.transform = `translate3d(${floatingOrbState.x}px, ${floatingOrbState.y}px, 0)`;
      });

      const stopDrag = (e) => {
        if (!floatingOrbState.dragging) return;
        floatingOrbState.dragging = false;
        orb.classList.remove('is-dragging');
        if (orb.releasePointerCapture && e && e.pointerId !== undefined) {
          try { orb.releasePointerCapture(e.pointerId); } catch {}
        }
        floatingOrbState.vx = Math.max(-1.6, Math.min(1.6, floatingOrbState.vx));
        floatingOrbState.vy = Math.max(-1.6, Math.min(1.6, floatingOrbState.vy));
        if (Math.abs(floatingOrbState.vx) < 0.25) floatingOrbState.vx = floatingOrbState.vx >= 0 ? 0.55 : -0.55;
        if (Math.abs(floatingOrbState.vy) < 0.25) floatingOrbState.vy = floatingOrbState.vy >= 0 ? 0.42 : -0.42;
      };
      orb.addEventListener('pointerup', stopDrag);
      orb.addEventListener('pointercancel', stopDrag);
    }

    if (floatingOrbState.rafId) cancelAnimationFrame(floatingOrbState.rafId);
    const tickOrb = () => {
      if (!floatingOrbState.renderer || !floatingOrbState.el) {
        floatingOrbState.rafId = null;
        return;
      }
      if (!document.hidden && !floatingOrbState.dragging) {
        const maxX = Math.max(12, window.innerWidth - 70);
        const maxY = Math.max(60, window.innerHeight - 120);
        floatingOrbState.x += floatingOrbState.vx;
        floatingOrbState.y += floatingOrbState.vy;

        if (floatingOrbState.x <= 8) {
          floatingOrbState.x = 8;
          floatingOrbState.vx = Math.abs(floatingOrbState.vx);
        } else if (floatingOrbState.x >= maxX) {
          floatingOrbState.x = maxX;
          floatingOrbState.vx = -Math.abs(floatingOrbState.vx);
        }

        if (floatingOrbState.y <= 56) {
          floatingOrbState.y = 56;
          floatingOrbState.vy = Math.abs(floatingOrbState.vy);
        } else if (floatingOrbState.y >= maxY) {
          floatingOrbState.y = maxY;
          floatingOrbState.vy = -Math.abs(floatingOrbState.vy);
        }

        if (Math.abs(floatingOrbState.vx) > 0.75) floatingOrbState.vx *= 0.992;
        if (Math.abs(floatingOrbState.vy) > 0.75) floatingOrbState.vy *= 0.992;

        floatingOrbState.el.style.transform = `translate3d(${floatingOrbState.x.toFixed(1)}px, ${floatingOrbState.y.toFixed(1)}px, 0)`;
      }

      if (!document.hidden) {
        floatingOrbState.mesh.rotation.x += floatingOrbState.dragging ? 0.024 : 0.008;
        floatingOrbState.mesh.rotation.y += floatingOrbState.dragging ? 0.032 : 0.012;
        floatingOrbState.renderer.render(floatingOrbState.scene, floatingOrbState.camera);
      }
      floatingOrbState.rafId = requestAnimationFrame(tickOrb);
    };
    floatingOrbState.rafId = requestAnimationFrame(tickOrb);
  }

  function mountThreeHero() {
    mountFloatingThreeOrb();
    const canvas = $('svThreeHeroCanvas');
    if (!canvas || typeof window.THREE === 'undefined') return;
    const THREE = window.THREE;

    const w = Math.max(240, canvas.clientWidth || 360);
    const h = Math.max(90, canvas.clientHeight || 120);

    try {
      if (!threeHeroState.renderer || threeHeroState.renderer.domElement !== canvas) {
        if (threeHeroState.renderer) {
          try { threeHeroState.renderer.dispose(); } catch {}
        }
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 100);
        camera.position.z = 4.2;

        const count = 190;
        const pos = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const palette = [
          new THREE.Color(0x67e8f9),
          new THREE.Color(0xc084fc),
          new THREE.Color(0xf0abfc),
          new THREE.Color(0xffffff)
        ];
        for (let i = 0; i < count; i += 1) {
          pos[i * 3] = (Math.random() - 0.5) * 9.5;
          pos[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 3.2;
          const c = palette[i % palette.length];
          colors[i * 3] = c.r;
          colors[i * 3 + 1] = c.g;
          colors[i * 3 + 2] = c.b;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const pMat = new THREE.PointsMaterial({
          size: 0.095,
          vertexColors: true,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const particles = new THREE.Points(pGeo, pMat);
        scene.add(particles);

        threeHeroState.renderer = renderer;
        threeHeroState.scene = scene;
        threeHeroState.camera = camera;
        threeHeroState.particles = particles;
      } else {
        threeHeroState.renderer.setSize(w, h, false);
        threeHeroState.camera.aspect = w / h;
        threeHeroState.camera.updateProjectionMatrix();
      }

      if (!threeHeroState.pointerBound) {
        threeHeroState.pointerBound = true;
        window.addEventListener('pointermove', (ev) => {
          threeHeroState.targetX = ((ev.clientX / Math.max(1, window.innerWidth)) - 0.5) * 0.5;
          threeHeroState.targetY = ((ev.clientY / Math.max(1, window.innerHeight)) - 0.5) * 0.4;
        }, { passive: true });
      }

      if (threeHeroState.rafId) cancelAnimationFrame(threeHeroState.rafId);
      const animate = () => {
        if (state.view !== 'home' || document.hidden || !threeHeroState.renderer) {
          threeHeroState.rafId = null;
          return;
        }
        threeHeroState.particles.rotation.y -= 0.0025;
        threeHeroState.camera.position.x += (threeHeroState.targetX - threeHeroState.camera.position.x) * 0.05;
        threeHeroState.camera.position.y += (-threeHeroState.targetY - threeHeroState.camera.position.y) * 0.05;
        threeHeroState.renderer.render(threeHeroState.scene, threeHeroState.camera);
        threeHeroState.rafId = requestAnimationFrame(animate);
      };
      threeHeroState.rafId = requestAnimationFrame(animate);
    } catch {
      // WebGL unavailable — fail silently
    }
  }

  function renderProfileView() {
    const container = $('profileContainer');
    if (!container) return;
    $('resultCount').textContent = 'Account & Role';

    const roleTitle = state.isAdmin
      ? (state.staffRole === 'teacher' ? '👩‍🏫 Teacher Account (Live Broadcast Enabled)' : '🔐 Admin Control Account')
      : (state.student ? `🎓 Student (${state.student.stream.toUpperCase()})` : '👋 Guest User');

    const userName = state.isAdmin
      ? (state.staffRole === 'teacher' ? 'Approved Teacher' : 'Administrator')
      : (state.student ? state.student.name : 'Not Signed In');

    const userSub = state.student
      ? `${state.student.mobile_masked || state.student.email || ''} • ${state.student.hasActiveSubscription ? '✅ Active Pass' : '🔒 Free Plan'}`
      : (state.isAdmin ? 'Staff session active' : 'Select a role below to sign in');

    container.innerHTML = `
      <div class="profile-glass-card">
        <span class="sv-hero-badge">${roleTitle}</span>
        <h3 style="margin:8px 0 4px">${escapeHtml(userName)}</h3>
        <p class="muted-text" style="margin:0 0 12px">${escapeHtml(userSub)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${state.student ? '<button type="button" id="profStudentLogoutBtn" class="btn btn-danger btn-sm">Logout Student</button>' : ''}
          ${state.isAdmin ? '<button type="button" id="profOpenAdminBtn" class="btn btn-primary btn-sm">⚙️ Open Admin Panel</button>' : ''}
          <button type="button" id="profCheckUpdateBtn" class="btn btn-ghost btn-sm">⬇ Check App Update</button>
        </div>
      </div>

      <div class="profile-glass-card">
        <h4 style="margin:0 0 6px">🎓 Student Account</h4>
        <p class="muted-text" style="margin:0 0 12px;font-size:0.82rem">Apne batch ke classes, notes, DPP aur live sessions unlock karne ke liye Student Login karein.</p>
        <button type="button" id="profRoleStudentBtn" class="btn btn-primary btn-sm">🎓 Student Login / Switch Batch</button>
      </div>
    `;

    if ($('profStudentLogoutBtn')) {
      $('profStudentLogoutBtn').addEventListener('click', handleStudentLogout);
    }
    if ($('profOpenAdminBtn')) {
      $('profOpenAdminBtn').addEventListener('click', () => openAdminPanel('overview'));
    }
    if ($('profCheckUpdateBtn')) {
      $('profCheckUpdateBtn').addEventListener('click', () => checkAppUpdate({ silent: false }));
    }
    if ($('profRoleStudentBtn')) {
      $('profRoleStudentBtn').addEventListener('click', () => openStudentBranchLogin(effectiveGoalStream() === 'all' ? 'bpharm' : effectiveGoalStream()));
    }
  }

  function renderHomeView() {
    const container = $('homeContainer');
    if (!container) return;
    const goal = effectiveGoalStream();
    const meta = getStreamMeta(goal);

    const goalVideos = (state.videos || []).filter((v) => goal === 'all' || v.category === goal);
    const goalLive = (state.liveSessions || []).filter((l) => goal === 'all' || l.category === goal || l.status === 'live');
    const goalTeachers = (state.teachers || []).filter((t) => goal === 'all' || t.section === goal);

    if ($('resultCount')) {
      $('resultCount').textContent = '';
      $('resultCount').classList.add('hidden');
    }

    const studentGreeting = state.student
      ? `Welcome back, ${escapeHtml(state.student.name)}!`
      : 'Welcome to Ravi Classes!';

    if ($('currentViewTitle')) {
      $('currentViewTitle').textContent = 'Welcome to Ravi Classes!';
    }

    const subStatusLine = state.student
      ? (state.student.hasActiveSubscription
          ? `✅ Active Pass: ${meta.name}`
          : `🔒 Free Mode — Unlock full ${meta.name} batch via Branch Login / Key`)
      : 'Select your Exam Goal above or sign in to unlock full Batch Lectures & Community Chat.';

    const liveCards = goalLive.slice(0, 3).map((l) => {
      const lUrl = safeUrl(l.stream_url || '');
      const lYtId = lUrl ? extractYouTubeId(lUrl) : null;
      return `
      <div class="sv-quick-card" data-home-go="live">
        ${buildCardThumbnail({
          kind: 'live',
          title: l.title,
          hint: `${l.category || ''} ${l.subject_name || ''} ${l.title || ''}`,
          imageUrl: lYtId ? `https://img.youtube.com/vi/${encodeURIComponent(lYtId)}/hqdefault.jpg` : '',
          badge: l.status === 'live' ? 'LIVE' : 'UPCOMING',
          compact: true
        })}
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="sv-batch-tag">${l.status === 'live' ? '🔴 LIVE NOW' : '🕒 UPCOMING'}</span>
          <span class="muted-text" style="font-size:0.75rem;">${escapeHtml(l.schedule_time || 'Today')}</span>
        </div>
        <strong>${escapeHtml(l.title)}</strong>
        <span class="muted-text" style="font-size:0.8rem;">${escapeHtml(l.teacher_name || 'Batch Faculty')}</span>
      </div>
    `;
    }).join('');

    const topVideos = goalVideos.slice(0, 4).map((v) => {
      const vUrl = safeUrl(v.video_url || '');
      const vYtId = vUrl ? extractYouTubeId(vUrl) : null;
      return `
      <div class="sv-quick-card" data-home-video="${v.id}">
        ${buildCardThumbnail({
          kind: 'video',
          title: v.title,
          hint: `${v.category || ''} ${v.branch || ''} ${v.title || ''}`,
          imageUrl: vYtId ? `https://img.youtube.com/vi/${encodeURIComponent(vYtId)}/hqdefault.jpg` : '',
          badge: v.duration_label || v.duration_type || 'LECTURE',
          compact: true
        })}
        <span class="sv-batch-tag">${escapeHtml(v.duration_label || v.duration_type || 'Lecture')}</span>
        <strong>${escapeHtml(v.title)}</strong>
        <span class="muted-text" style="font-size:0.8rem;">${escapeHtml(v.branch || v.category)} • ${escapeHtml(v.language || 'Hindi/Eng')}</span>
      </div>
    `;
    }).join('');

    const streamImgMap = {
      medical: '/images/mbbs.jpg',
      bpharm: '/images/bpharm.jpg',
      'merchant-navy': '/images/merchant.jpg',
      coding: '/images/coding.jpg'
    };
    const getStreamImage = (id) => streamImgMap[id] || '/images/bpharm-hero.jpg';
    const heroImgUrl = goal === 'bpharm' ? '/images/bpharm-hero.jpg' : getStreamImage(goal);

    const batchScrollCards = STREAM_LIST.slice(0, 4).map((s) => `
      <div class="sv-batch-pill-card sv-img-box${goal === s.id ? ' active' : ''}" data-home-batch="${s.id}">
        <img src="${getStreamImage(s.id)}" alt="${escapeHtml(s.name)}" class="sv-box-bg-img" loading="lazy" />
        <div class="sv-box-bottom">
          <strong>${escapeHtml(s.name)}</strong>
        </div>
      </div>
    `).join('');

    const continueReadingMats = (state.materials || [])
      .filter((m) => getEffectiveStatus(m) === 'reading')
      .slice(0, 3);
    const continueReadingHtml = continueReadingMats.map((m) => {
      const isImg = m.type === 'file' && m.file_path && /\.(png|jpe?g|webp|gif)$/i.test(m.file_name || m.file_path);
      const isPdf = m.type === 'file' && /\.pdf$/i.test(m.file_name || m.title || '');
      return `
      <div class="sv-quick-card" data-home-mat="${m.id}">
        ${buildCardThumbnail({
          kind: isPdf ? 'pdf' : (m.type || 'note'),
          title: m.title,
          hint: `${m.subject_name || ''} ${m.tags || ''} ${m.title || ''}`,
          imageUrl: isImg ? `/uploads/${encodeURIComponent(m.file_path)}` : '',
          icon: m.subject_icon || '',
          badge: isPdf ? 'PDF' : 'READING',
          compact: true
        })}
        <span class="sv-batch-tag">📖 Continue Reading</span>
        <strong>${escapeHtml(m.title)}</strong>
        <span class="muted-text" style="font-size:0.78rem">${escapeHtml(m.subject_name || 'Study Material')}</span>
      </div>
    `;
    }).join('');

    const gMe = (state.gamification && state.gamification.me) || {
      xp: 0, level: 1, tierName: 'Beginner', tierIcon: '🌱', starsDisplay: '★☆☆☆☆', badge: '🌱 Beginner', progressPct: 20, dailyMinutes: 0, curve: [0, 15, 30, 50]
    };
    const dailyHrs = (Number(gMe.dailyMinutes || 0) / 60).toFixed(1);

    container.innerHTML = `
      <div class="sv-three-hero-stage">
        <canvas id="svThreeHeroCanvas" aria-hidden="true"></canvas>
        <div class="sv-home-top-row">
          <div class="sv-hero sv-img-box">
            <img src="${heroImgUrl}" alt="${escapeHtml(meta.name)}" class="sv-box-bg-img" loading="lazy" />
            <div class="sv-hero-text sv-box-bottom">
              <span class="sv-hero-badge">${meta.icon} ${escapeHtml(meta.name)}</span>
              <p>${subStatusLine}</p>
            </div>
          </div>
          <div class="sv-growth-card">
            <div class="sv-growth-head">
              <span>${escapeHtml(gMe.tierIcon || '🌱')} ${escapeHtml(gMe.tierName || 'Beginner')} ${escapeHtml(gMe.starsDisplay || '★☆☆☆☆')}</span>
              <span style="color:var(--primary-accent)">${dailyHrs}h • ${gMe.xp} XP</span>
            </div>
            ${buildGrowthCurveSvg(gMe.curve)}
            <div class="sv-xp-bar"><div class="sv-xp-fill" style="width:${gMe.progressPct}%"></div></div>
          </div>
        </div>
      </div>

      <div class="sv-hero-metrics">
        <div class="sv-metric-pill sv-img-box" data-home-go="videos" role="button" tabindex="0">
          <img src="/images/lectures.jpg" alt="Lectures" class="sv-box-bg-img" loading="lazy" />
          <div class="sv-box-bottom">
            <strong>${goalVideos.length}</strong>
            <span>Lectures</span>
          </div>
        </div>
        <div class="sv-metric-pill sv-img-box" data-home-go="all" role="button" tabindex="0">
          <img src="/images/notes.jpg" alt="Notes &amp; PDFs" class="sv-box-bg-img" loading="lazy" />
          <div class="sv-box-bottom">
            <strong>${state.materials.length}</strong>
            <span>Notes &amp; PDFs</span>
          </div>
        </div>
        <div class="sv-metric-pill sv-img-box" data-home-go="teachers" role="button" tabindex="0">
          <img src="/images/mentors.jpg" alt="Mentors" class="sv-box-bg-img" loading="lazy" />
          <div class="sv-box-bottom">
            <strong>${goalTeachers.length}</strong>
            <span>Mentors</span>
          </div>
        </div>
        <div class="sv-metric-pill sv-img-box" data-home-go="dpp" role="button" tabindex="0">
          <img src="/images/accuracy.jpg" alt="DPP Accuracy" class="sv-box-bg-img" loading="lazy" />
          <div class="sv-box-bottom">
            <strong>${state.dppStats.avgAccuracy || 0}%</strong>
            <span>DPP Accuracy</span>
          </div>
        </div>
      </div>

      <div class="sv-section-title"><span>🎓 My Batches</span><button type="button" class="text-btn" data-home-go="batches">See All →</button></div>
      <div class="sv-batches-scroll">${batchScrollCards}</div>

      <div class="sv-tiles-2x2">
        <button type="button" class="sv-quick-card sv-img-box" data-home-go="live">
          <img src="/images/live-class.jpg" alt="Live Classes" class="sv-box-bg-img" loading="lazy" />
          <div class="sv-box-bottom">
            <span class="sv-box-badge sv-badge-live">● LIVE</span>
            <strong>Live Classes (${goalLive.length})</strong>
            <span class="muted-text" style="font-size:0.78rem;">Join active &amp; upcoming live</span>
          </div>
        </button>
        <button type="button" class="sv-quick-card sv-img-box" data-home-go="videos">
          <img src="/images/recorded.jpg" alt="Recorded" class="sv-box-bg-img" loading="lazy" />
          <div class="sv-box-bottom">
            <span class="sv-box-badge">RECORDED</span>
            <strong>Recorded (${goalVideos.length})</strong>
            <span class="muted-text" style="font-size:0.78rem;">Lectures &amp; Marathons</span>
          </div>
        </button>
        <button type="button" class="sv-quick-card sv-img-box" data-home-go="dpp">
          <img src="/images/dpp-test.jpg" alt="Test Series / DPP" class="sv-box-bg-img" loading="lazy" />
          <div class="sv-box-bottom">
            <span class="sv-box-badge">TEST / DPP</span>
            <strong>Test Series / DPP</strong>
            <span class="muted-text" style="font-size:0.78rem;">Practice tests &amp; accuracy</span>
          </div>
        </button>
        <button type="button" class="sv-quick-card sv-img-box" data-home-go="doubts">
          <img src="/images/doubt-solving.jpg" alt="Doubt Solving" class="sv-box-bg-img" loading="lazy" />
          <div class="sv-box-bottom">
            <span class="sv-box-badge">AI GURU</span>
            <strong>Doubt Solving</strong>
            <span class="muted-text" style="font-size:0.78rem;">24×7 AI Guru &amp; Chat</span>
          </div>
        </button>
      </div>

      ${liveCards ? `
        <div class="sv-section-title"><span>🔴 Live Classes &amp; Links</span><button type="button" class="text-btn" data-home-go="live">Join Live →</button></div>
        <div class="sv-quick-grid">${liveCards}</div>
      ` : ''}

      ${(continueReadingHtml || topVideos) ? `
        <div class="sv-section-title"><span>▶️ Continue Watching &amp; Reading</span><button type="button" class="text-btn" data-home-go="all">Library →</button></div>
        <div class="sv-quick-grid">${continueReadingHtml}${topVideos}</div>
      ` : ''}
    `;

    mountThreeHero();

    container.querySelectorAll('[data-home-batch]').forEach((el) => {
      el.addEventListener('click', () => {
        setGoalStream(el.dataset.homeBatch);
        selectView('batches');
      });
    });
    container.querySelectorAll('[data-home-mat]').forEach((el) => {
      el.addEventListener('click', () => openReader(Number(el.dataset.homeMat)));
    });

    container.querySelectorAll('[data-home-go]').forEach((el) => {
      el.addEventListener('click', () => selectView(el.dataset.homeGo));
    });
    container.querySelectorAll('[data-home-video]').forEach((el) => {
      el.addEventListener('click', () => {
        state.activeBatchStream = goal !== 'all' ? goal : null;
        selectView('videos');
      });
    });
  }

  function renderBatchesView() {
    const container = $('batchesContainer');
    if (!container) return;

    const goal = effectiveGoalStream();
    if (!state.activeBatchStream) {
      const batches = STREAM_LIST.filter((s) => goal === 'all' || s.id === goal);
      $('resultCount').textContent = `${batches.length} Batches`;
      container.innerHTML = `
        <div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h3 style="margin:0 0 4px;">📚 Ravi Classes Batches</h3>
            <p class="muted-text" style="margin:0;">Select a Batch to open its Classroom (Lectures • Notes &amp; PDFs • Syllabus • DPP Quiz • Faculty).</p>
          </div>
          ${goal !== 'all' ? '<button type="button" id="batchShowAllGoalsBtn" class="btn btn-ghost btn-sm">Show All 11 Batches</button>' : ''}
        </div>
        <div class="sv-batch-grid">
          ${batches.map((b) => {
            const vCnt = (state.videos || []).filter((v) => v.category === b.id).length;
            const tCnt = (state.teachers || []).filter((t) => t.section === b.id).length;
            const lCnt = (state.liveSessions || []).filter((l) => l.category === b.id).length;
            return `
              <div class="sv-batch-card">
                <div>
                  ${buildCardThumbnail({
                    kind: 'batch',
                    title: b.name,
                    hint: `${b.id} ${b.name} ${b.desc}`,
                    icon: b.icon,
                    badge: b.name,
                    subtitle: `${vCnt} Lectures • ${lCnt} Live`,
                    compact: true
                  })}
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <span class="sv-batch-tag">${b.icon} ${escapeHtml(b.name)}</span>
                    <span class="muted-text" style="font-size:0.76rem;">${lCnt} Live</span>
                  </div>
                  <h4 style="margin:0 0 6px;font-size:1.05rem;">${escapeHtml(b.name)} Mastery Batch</h4>
                  <p class="muted-text" style="margin:0;font-size:0.84rem;">${escapeHtml(b.desc)}</p>
                </div>
                <div>
                  <div class="muted-text" style="font-size:0.78rem;margin-bottom:10px;">🎬 ${vCnt} Lectures • 👩‍🏫 ${tCnt} Faculty • ✍️ Free DPP</div>
                  <button type="button" class="btn btn-primary btn-block btn-sm" data-open-batch="${b.id}">Open Classroom →</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      const showAllBtn = $('batchShowAllGoalsBtn');
      if (showAllBtn) showAllBtn.addEventListener('click', () => setGoal('all'));

      container.querySelectorAll('[data-open-batch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.activeBatchStream = btn.dataset.openBatch;
          state.batchTab = 'lectures';
          renderBatchesView();
        });
      });
      return;
    }

    // Inside StudyVolet Classroom View for activeBatchStream
    const bMeta = getStreamMeta(state.activeBatchStream);
    const hasAccess =
      state.isAdmin ||
      (state.student && state.student.hasActiveSubscription && state.student.stream === state.activeBatchStream);

    const lectures = (state.videos || []).filter((v) => v.category === state.activeBatchStream);
    const teachers = (state.teachers || []).filter((t) => t.section === state.activeBatchStream);
    const notes = (state.materials || []).filter((m) =>
      `${m.title} ${m.tags} ${m.subject_name || ''}`.toLowerCase().includes(state.activeBatchStream.replace('-', ' ')) ||
      (state.activeBatchStream === 'bpharm' && `${m.title} ${m.tags}`.toLowerCase().includes('pharm'))
    );
    const syllabus = (state.materials || []).filter((m) =>
      `${m.tags}`.toLowerCase().includes('syllabus') &&
      (`${m.tags} ${m.title}`.toLowerCase().includes(state.activeBatchStream) || state.activeBatchStream === 'bpharm')
    );

    $('resultCount').textContent = `${bMeta.name} Classroom`;

    let bodyHtml = '';
    if (!hasAccess && state.batchTab !== 'dpp') {
      bodyHtml = `
        <div class="panel-card" style="text-align:center;padding:24px;">
          <h3 style="margin:0 0 6px;">🔒 ${escapeHtml(bMeta.name)} Subscription Required</h3>
          <p class="muted-text" style="margin:0 0 14px;">Login with your mobile number &amp; activate this batch pass to watch all ${lectures.length} lectures and read notes (or try the free DPP Quiz tab right now!).</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="classroomLoginBtn">📱 Login / Activate Pass</button>
            <button type="button" class="btn btn-ghost" data-btab="dpp">✍️ Try Free DPP Quiz</button>
          </div>
        </div>
      `;
    } else if (state.batchTab === 'lectures') {
      if (state.activeBatchStream === 'bpharm' && lectures.length) {
        const semCounts = {};
        for (const sem of BPHARM_SEMESTERS) semCounts[sem.key] = 0;
        for (const v of lectures) {
          const k = getBpharmSemKey(v.branch);
          semCounts[k] = (semCounts[k] || 0) + 1;
        }
        const filtered = state.batchSemFilter === 'all'
          ? lectures
          : lectures.filter((v) => getBpharmSemKey(v.branch) === state.batchSemFilter);

        const pillsHtml = `
          <div class="sem-pills-bar">
            <button type="button" class="chip ${state.batchSemFilter === 'all' ? 'active' : ''}" data-batch-sem="all">📚 All (${lectures.length})</button>
            ${BPHARM_SEMESTERS.filter((s) => semCounts[s.key] > 0).map((s) => `
              <button type="button" class="chip ${state.batchSemFilter === s.key ? 'active' : ''}" data-batch-sem="${s.key}">${s.icon} ${s.short} (${semCounts[s.key]})</button>
            `).join('')}
          </div>
        `;
        const sectionsHtml = BPHARM_SEMESTERS.map((sem) => {
          const items = filtered.filter((v) => getBpharmSemKey(v.branch) === sem.key);
          if (!items.length) return '';
          return `
            <section class="sem-section">
              <div class="sem-section-header">
                <h4 class="sem-section-title">${sem.icon} B.Pharm ${sem.title}</h4>
                <span class="sem-section-count">${items.length} Lecture${items.length === 1 ? '' : 's'}</span>
              </div>
              <div class="sv-batch-grid">
                ${items.map((v) => `
                  <div class="sv-batch-card">
                    <div>
                      <span class="sv-batch-tag">${escapeHtml(v.duration_label || v.duration_type)}</span>
                      <h4 style="margin:8px 0 4px;">${escapeHtml(v.title)}</h4>
                      <p class="muted-text" style="margin:0;font-size:0.82rem;">${escapeHtml(v.branch || bMeta.name)} • ${escapeHtml(v.language || 'Hindi/Eng')}</p>
                    </div>
                    <a href="${safeUrl(v.video_url) || '#'}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">▶ Watch Lecture</a>
                  </div>`).join('')}
              </div>
            </section>
          `;
        }).join('');
        bodyHtml = pillsHtml + sectionsHtml;
      } else {
        bodyHtml = lectures.length
          ? `<div class="sv-batch-grid">${lectures.slice(0, 60).map((v) => `
              <div class="sv-batch-card">
                <div>
                  <span class="sv-batch-tag">${escapeHtml(v.duration_label || v.duration_type)}</span>
                  <h4 style="margin:8px 0 4px;">${escapeHtml(v.title)}</h4>
                  <p class="muted-text" style="margin:0;font-size:0.82rem;">${escapeHtml(v.branch || bMeta.name)} • ${escapeHtml(v.language || 'Hindi/Eng')}</p>
                </div>
                <a href="${safeUrl(v.video_url) || '#'}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">▶ Watch Lecture</a>
              </div>`).join('')}</div>`
          : '<div class="panel-card muted-text">No lectures added to this batch yet.</div>';
      }
    } else if (state.batchTab === 'notes') {
      bodyHtml = notes.length
        ? `<div class="sv-batch-grid">${notes.slice(0, 30).map((m) => `
            <div class="sv-batch-card">
              <div>
                <span class="sv-batch-tag">${escapeHtml(m.type.toUpperCase())}</span>
                <h4 style="margin:8px 0 4px;">${escapeHtml(m.title)}</h4>
                <p class="muted-text" style="margin:0;font-size:0.82rem;">${escapeHtml(m.subject_name || 'Study Note')}</p>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-open-mat="${m.id}">📖 Read Note</button>
            </div>`).join('')}</div>`
        : '<div class="panel-card muted-text">No batch-specific notes matched. Check "All Notes & PDFs" in sidebar!</div>';
    } else if (state.batchTab === 'syllabus') {
      bodyHtml = syllabus.length
        ? `<div class="sv-batch-grid">${syllabus.map((m) => `
            <div class="sv-batch-card">
              <div>
                <span class="sv-batch-tag">📑 SYLLABUS</span>
                <h4 style="margin:8px 0 4px;">${escapeHtml(m.title)}</h4>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-open-mat="${m.id}">Open Syllabus →</button>
            </div>`).join('')}</div>`
        : '<div class="panel-card muted-text">Use "Chapter Syllabus" in the sidebar for all hashtag-filtered syllabi.</div>';
    } else if (state.batchTab === 'faculty') {
      bodyHtml = teachers.length
        ? `<div class="sv-batch-grid">${teachers.map((t) => `
            <div class="sv-batch-card">
              <div>
                <span class="sv-batch-tag">${escapeHtml(t.language || 'English')}</span>
                <h4 style="margin:8px 0 4px;">👩‍🏫 ${escapeHtml(t.name)}</h4>
                <p class="muted-text" style="margin:0;font-size:0.82rem;">${escapeHtml(t.subject || bMeta.name)}</p>
              </div>
            </div>`).join('')}</div>`
        : '<div class="panel-card muted-text">No faculty listed for this batch yet.</div>';
    } else if (state.batchTab === 'dpp') {
      bodyHtml = `
        <div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <h4 style="margin:0 0 4px;">✍️ ${escapeHtml(bMeta.name)} Daily Practice Problems (DPP)</h4>
            <p class="muted-text" style="margin:0;font-size:0.85rem;">Launch interactive Ravi Classes MCQ test for this batch.</p>
          </div>
          <button type="button" class="btn btn-primary" id="launchBatchDppBtn">Start ${escapeHtml(bMeta.name)} DPP →</button>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="sv-classroom-head">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost btn-sm" id="backToBatchesBtn">← All Batches</button>
          <div>
            <h3 style="margin:0;">${bMeta.icon} ${escapeHtml(bMeta.name)} Classroom</h3>
            <span class="muted-text" style="font-size:0.8rem;">${lectures.length} Lectures • ${notes.length} Notes • ${teachers.length} Teachers</span>
          </div>
        </div>
      </div>
      <div class="sv-subtabs">
        <button type="button" class="chip ${state.batchTab === 'lectures' ? 'active' : ''}" data-btab="lectures">🎬 Lectures (${lectures.length})</button>
        <button type="button" class="chip ${state.batchTab === 'notes' ? 'active' : ''}" data-btab="notes">📝 Notes &amp; PDFs (${notes.length})</button>
        <button type="button" class="chip ${state.batchTab === 'syllabus' ? 'active' : ''}" data-btab="syllabus">📑 Syllabus</button>
        <button type="button" class="chip ${state.batchTab === 'dpp' ? 'active' : ''}" data-btab="dpp">✍️ DPP Quiz</button>
        <button type="button" class="chip ${state.batchTab === 'faculty' ? 'active' : ''}" data-btab="faculty">👩‍🏫 Faculty (${teachers.length})</button>
      </div>
      ${bodyHtml}
    `;

    $('backToBatchesBtn').addEventListener('click', () => {
      state.activeBatchStream = null;
      renderBatchesView();
    });
    container.querySelectorAll('[data-btab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.batchTab = btn.dataset.btab;
        renderBatchesView();
      });
    });
    container.querySelectorAll('[data-batch-sem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.batchSemFilter = btn.dataset.batchSem;
        renderBatchesView();
      });
    });
    container.querySelectorAll('[data-open-mat]').forEach((btn) => {
      btn.addEventListener('click', () => openReader(Number(btn.dataset.openMat)));
    });
    if ($('classroomLoginBtn')) {
      $('classroomLoginBtn').addEventListener('click', () => selectView('stream-login'));
    }
    if ($('launchBatchDppBtn')) {
      $('launchBatchDppBtn').addEventListener('click', () => {
        state.goal = state.activeBatchStream;
        if ($('goalSelect')) $('goalSelect').value = state.goal;
        selectView('dpp');
      });
    }
  }

  async function loadAndRenderDpp() {
    const stream = effectiveGoalStream();
    renderSkeletonPanel($('dppContainer'));
    try {
      const [qData, statsData] = await Promise.all([
        api(`/api/dpp?stream=${encodeURIComponent(stream)}`),
        api('/api/dpp/stats').catch(() => state.dppStats)
      ]);
      state.dppQuestions = qData.questions || [];
      state.dppStats = statsData || state.dppStats;
      state.dppCurrentIdx = 0;
      state.dppAnswers = {};
      state.dppSubmitted = null;
      state.dppStartTs = Date.now();
      renderDppView();
    } catch (err) {
      showToast(err.message);
    }
  }

  function renderDppView() {
    const container = $('dppContainer');
    if (!container) return;
    const qs = state.dppQuestions || [];
    const goalMeta = getStreamMeta(effectiveGoalStream());
    $('resultCount').textContent = `${qs.length} DPP Questions`;

    if (qs.length === 0) {
      container.innerHTML = `<div class="panel-card">No DPP questions found for ${escapeHtml(goalMeta.name)}. Switch Goal to "All Batches" to practice across all subjects!</div>`;
      return;
    }

    if (state.dppSubmitted) {
      const res = state.dppSubmitted;
      const byQ = new Map(res.results.map((r) => [r.question_id, r]));
      container.innerHTML = `
        <div class="sv-hero">
          <div>
            <span class="sv-hero-badge">DPP RESULT SUMMARY</span>
            <h3>Score: ${res.correct} / ${res.total} (${res.score_pct}%)</h3>
            <p>${res.score_pct >= 75 ? '🔥 Excellent Ravi Classes Topper Performance!' : '📖 Review the solutions below and retry!'}</p>
          </div>
          <button type="button" class="btn btn-primary" id="dppRetryBtn" style="background:#fff;color:#312e81;">↻ Retake DPP</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${qs.map((q, i) => {
            const r = byQ.get(q.id);
            const selected = r ? r.selected_index : -1;
            return `
              <div class="panel-card">
                <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;">
                  <span class="sv-batch-tag">Q${i + 1} • ${escapeHtml(q.subject)}</span>
                  <span style="font-weight:700;color:${r && r.is_correct ? '#16a34a' : '#dc2626'};">${r && r.is_correct ? '✅ Correct' : '❌ Incorrect'}</span>
                </div>
                <strong>${escapeHtml(q.question)}</strong>
                <div class="dpp-options">
                  ${q.options.map((opt, oi) => `
                    <div class="dpp-option ${oi === q.correct_index ? 'correct' : (oi === selected ? 'wrong' : '')}">
                      <b>${String.fromCharCode(65 + oi)}.</b> <span>${escapeHtml(opt)}</span>
                    </div>
                  `).join('')}
                </div>
                <div class="info-note"><b>💡 Solution:</b> ${escapeHtml(q.explanation)}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      $('dppRetryBtn').addEventListener('click', loadAndRenderDpp);
      return;
    }

    const q = qs[state.dppCurrentIdx] || qs[0];
    const picked = state.dppAnswers[q.id];
    const answeredCount = Object.keys(state.dppAnswers).length;

    container.innerHTML = `
      <div class="dpp-layout">
        <div class="panel-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <span class="sv-batch-tag">${goalMeta.icon} ${escapeHtml(q.subject)} — ${escapeHtml(q.chapter)}</span>
            <span class="muted-text" style="font-size:0.82rem;">Question ${state.dppCurrentIdx + 1} of ${qs.length}</span>
          </div>
          <h3 style="margin:0 0 12px;font-size:1.08rem;line-height:1.45;">Q${state.dppCurrentIdx + 1}. ${escapeHtml(q.question)}</h3>
          <div class="dpp-options">
            ${q.options.map((opt, idx) => `
              <button type="button" class="dpp-option ${picked === idx ? 'selected' : ''}" data-dpp-opt="${idx}">
                <b>${String.fromCharCode(65 + idx)}.</b> <span>${escapeHtml(opt)}</span>
              </button>
            `).join('')}
          </div>
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px;">
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn btn-ghost btn-sm" id="dppPrevBtn" ${state.dppCurrentIdx === 0 ? 'disabled' : ''}>← Previous</button>
              <button type="button" class="btn btn-ghost btn-sm" id="dppNextBtn" ${state.dppCurrentIdx === qs.length - 1 ? 'disabled' : ''}>Next →</button>
            </div>
            <button type="button" class="btn btn-primary" id="dppSubmitBtn">Submit DPP (${answeredCount}/${qs.length})</button>
          </div>
        </div>

        <div class="panel-card">
          <h4 style="margin:0 0 4px;">Question Palette</h4>
          <p class="muted-text" style="margin:0;font-size:0.78rem;">Overall Accuracy: <b>${state.dppStats.avgAccuracy || 0}%</b> (${state.dppStats.totalSolved || 0} solved)</p>
          <div class="dpp-palette">
            ${qs.map((item, i) => `
              <button type="button" class="dpp-palette-btn ${state.dppAnswers[item.id] !== undefined ? 'answered' : ''} ${i === state.dppCurrentIdx ? 'current' : ''}" data-dpp-jump="${i}">${i + 1}</button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-dpp-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dppAnswers[q.id] = Number(btn.dataset.dppOpt);
        renderDppView();
      });
    });
    container.querySelectorAll('[data-dpp-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dppCurrentIdx = Number(btn.dataset.dppJump);
        renderDppView();
      });
    });
    $('dppPrevBtn').addEventListener('click', () => {
      if (state.dppCurrentIdx > 0) {
        state.dppCurrentIdx--;
        renderDppView();
      }
    });
    $('dppNextBtn').addEventListener('click', () => {
      if (state.dppCurrentIdx < qs.length - 1) {
        state.dppCurrentIdx++;
        renderDppView();
      }
    });
    $('dppSubmitBtn').addEventListener('click', async () => {
      const answers = qs
        .filter((item) => state.dppAnswers[item.id] !== undefined)
        .map((item) => ({ question_id: item.id, selected_index: state.dppAnswers[item.id] }));
      if (answers.length === 0) {
        showToast('Select at least one answer before submitting.');
        return;
      }
      try {
        const res = await api('/api/dpp/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stream: effectiveGoalStream(),
            answers,
            duration_sec: Math.round((Date.now() - state.dppStartTs) / 1000)
          })
        });
        state.dppSubmitted = res;
        state.dppStats = await api('/api/dpp/stats').catch(() => state.dppStats);
        renderDppView();
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  async function checkAppUpdate({ silent = false } = {}) {
    const btn = $('checkAppUpdateBtn');
    const badge = $('appUpdateBadge');
    const nativeUpdater = window.StudyVoletUpdater;
    const currentCode = nativeUpdater && typeof nativeUpdater.getVersionCode === 'function'
      ? Number(nativeUpdater.getVersionCode()) || 0
      : 0;
    const currentName = nativeUpdater && typeof nativeUpdater.getVersionName === 'function'
      ? String(nativeUpdater.getVersionName())
      : '';

    try {
      const res = await fetch(`/app-version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const info = await res.json();
      const latestCode = Number(info.versionCode || 0);
      const latestName = String(info.versionName || 'latest');
      const apkUrl = info.apkUrl || '/StudyVolet.apk';
      const notes = info.notes || 'Bug fixes and improvements.';
      const hasNew = nativeUpdater ? latestCode > currentCode : false;

      if (badge) badge.classList.toggle('hidden', !hasNew);
      if (btn && hasNew) {
        btn.innerHTML = `🚀 Update to v${escapeHtml(latestName)} <span id="appUpdateBadge" class="update-badge">NEW</span>`;
      } else if (btn && currentName) {
        btn.innerHTML = `🔄 Check Update (v${escapeHtml(currentName)}) <span id="appUpdateBadge" class="update-badge hidden">NEW</span>`;
      }

      if (silent) return;

      if (nativeUpdater && typeof nativeUpdater.checkAndUpdate === 'function') {
        if (hasNew) {
          if (confirm(`New StudyVolet Update v${latestName} available!\n\nCurrent: v${currentName}\nNew: v${latestName}\n\n${notes}\n\nUpdate now inside the app?`)) {
            nativeUpdater.checkAndUpdate(apkUrl, latestName);
          }
        } else {
          if (confirm(`StudyVolet is up to date (v${currentName}).\n\nReinstall v${latestName}?`)) {
            nativeUpdater.checkAndUpdate(apkUrl, latestName);
          }
        }
      } else {
        if (confirm(`Latest StudyVolet Android App: v${latestName}\n\n${notes}\n\nDownload & install update APK now?`)) {
          const a = document.createElement('a');
          a.href = apkUrl;
          a.download = 'StudyVolet.apk';
          document.body.appendChild(a);
          a.click();
          a.remove();
          showToast(`Downloading StudyVolet v${latestName}...`);
        }
      }
    } catch (err) {
      if (!silent) showToast(`Update check failed: ${err.message}`);
    }
  }

  async function init() {
    bindEvents();
    if ($('checkAppUpdateBtn')) {
      $('checkAppUpdateBtn').addEventListener('click', () => checkAppUpdate({ silent: false }));
    }
    checkAppUpdate({ silent: true });
    await Promise.all([loadSettings(), loadAuth(), loadStudentAuth(), loadFirebaseConfig()]);
    await checkFirebaseRedirectResult();
    await Promise.all([
      loadSubjects(),
      loadTeachers(),
      loadLiveSessions(),
      loadVideos(),
      loadMaterials(),
      loadGamification(),
      api('/api/dpp/stats').then((s) => { state.dppStats = s; }).catch(() => {})
    ]);
    setInterval(() => {
      if (!document.hidden && state.student) awardStudyXp('study_minute');
    }, 60000);

    if ($('goalSelect')) {
      $('goalSelect').value = effectiveGoalStream();
    }

    const params = new URLSearchParams(window.location.search);
    const deepId = params.get('material');
    const liveInviteId = params.get('live');
    if (deepId && /^\d+$/.test(deepId)) {
      openReader(Number(deepId));
    } else if (liveInviteId && /^\d+$/.test(liveInviteId)) {
      selectView('live');
      const targetLive = (state.liveSessions || []).find((s) => Number(s.id) === Number(liveInviteId));
      if (targetLive && targetLive.is_broadcasting) {
        openInAppLivePlayer(targetLive);
      } else if (targetLive && targetLive.recording_url) {
        openRecordedLivePlayer(targetLive);
      }
    } else {
      selectView('home');
    }

    if (params.get('adminPanel') === '1' && state.isAdmin) {
      history.replaceState({}, '', window.location.pathname);
      openAdminPanel('overview');
    }

    if (hasLiveAccess() && !state.isAdmin) {
      pollLiveAlerts();
    }
    setInterval(pollLiveAlerts, 10000);
  }

  init().catch((err) => showToast(`Failed to load: ${err.message}`));
})();
