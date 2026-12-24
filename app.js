/* ==========================================================================
   TreinoPro — Aplicação Principal (Painel do Professor + Área do Aluno)
   IIFE pura (compatível com servidor local http://localhost:3000 e file://)
   ========================================================================== */

(function () {
  'use strict';

  const Store = window.TreinoStore;
  const Catalog = window.MuscleWikiCatalog || {
    DIRECTORY_PT: 'https://musclewiki.com/pt-br/directory',
    HOME_PT: 'https://musclewiki.com/pt-br',
    CATALOG: [],
    classifyVideoUrl: function (url) {
      return url ? { type: 'external', url: String(url) } : { type: 'none', url: '' };
    },
    findMatchByName: function () { return null; }
  };

  /* ---- Estado Global ---- */
  const state = {
    mode: 'trainer', // 'trainer' | 'student'
    db: null,
    // Trainer UI state
    trainerPage: 'dashboard', // 'dashboard' | 'editor'
    searchQuery: '',
    activeStudentId: null,
    activeWorkoutId: null,
    saveTimer: null,
    saveStatus: 'saved', // 'saved' | 'saving'
    // Student UI state
    studentData: null, // { trainer, student, source }
    isPreview: false,
    studentActiveWorkoutId: null,
    weightTimers: {},
    weightSaveSeq: {},
    pendingWeightPromises: [],
    lastSavedWeight: {},
    audioCtx: null,
    // Rest Timer state
    timer: {
      active: false,
      running: false,
      finished: false,
      exerciseName: '',
      defaultSeconds: 60,
      totalSeconds: 60,
      remainingSeconds: 60,
      intervalId: null
    },
    // Toast timer
    toastTimer: null,
    // Active modal keydown handler
    modalEscHandler: null
  };

  /* ---- Referências DOM ---- */
  const els = {
    pinGate: document.getElementById('pin-gate'),
    trainerView: document.getElementById('trainer-view'),
    trainerTopbar: document.getElementById('trainer-topbar'),
    trainerMain: document.getElementById('trainer-main'),
    studentView: document.getElementById('student-view'),
    previewBanner: document.getElementById('preview-banner'),
    studentContent: document.getElementById('student-content'),
    restTimerDock: document.getElementById('rest-timer-dock'),
    modalRoot: document.getElementById('modal-root'),
    toast: document.getElementById('toast')
  };

  /* ==========================================================================
     GERENCIAMENTO DE TEMA (SISTEMA + ALTERNÂNCIA MANUAL CLARO / ESCURO)
     ========================================================================== */

  const THEME_STORAGE_KEY = 'treinopro_theme_v1';
  let themeTransitionTimer = null;
  let themeInitialized = false;

  function getSavedTheme() {
    try {
      const val = localStorage.getItem(THEME_STORAGE_KEY);
      if (val === 'dark' || val === 'light') return val;
      return null;
    } catch (e) {
      return null;
    }
  }

  function getSystemTheme() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (e) {
      // ignora
    }
    return 'light';
  }

  function getCurrentTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    return getSavedTheme() || getSystemTheme();
  }

  function getThemeToggleMeta(theme) {
    const isDark = theme === 'dark';
    return {
      icon: isDark ? '☀️' : '🌙',
      label: isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro',
      pressed: isDark ? 'true' : 'false'
    };
  }

  function buildThemeToggleHtml(extraClass) {
    const meta = getThemeToggleMeta(getCurrentTheme());
    const cls = 'theme-toggle-btn' + (extraClass ? ' ' + extraClass : '');
    return (
      '<button type="button" class="' + cls + '" data-theme-toggle="1" ' +
        'aria-label="' + meta.label + '" title="' + meta.label + '" aria-pressed="' + meta.pressed + '">' +
        '<span class="theme-toggle-icon" aria-hidden="true">' + meta.icon + '</span>' +
      '</button>'
    );
  }

  function syncThemeToggleButtons(theme) {
    const meta = getThemeToggleMeta(theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-label', meta.label);
      btn.setAttribute('title', meta.label);
      btn.setAttribute('aria-pressed', meta.pressed);
      const iconEl = btn.querySelector('.theme-toggle-icon');
      if (iconEl) {
        iconEl.textContent = meta.icon;
      } else {
        btn.textContent = meta.icon;
      }
    });
  }

  function applyTheme(theme, options) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    const opts = options || {};

    if (opts.animate) {
      document.documentElement.classList.add('theme-transition');
      if (themeTransitionTimer) clearTimeout(themeTransitionTimer);
      themeTransitionTimer = setTimeout(function () {
        document.documentElement.classList.remove('theme-transition');
        themeTransitionTimer = null;
      }, 220);
    }

    document.documentElement.setAttribute('data-theme', normalized);

    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', normalized === 'dark' ? '#0b1120' : '#0b1220');
    }

    if (opts.persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, normalized);
      } catch (e) {
        // ignora se storage indisponível
      }
    }

    syncThemeToggleButtons(normalized);
  }

  function toggleTheme() {
    const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, { persist: true, animate: true });
  }

  function initTheme() {
    applyTheme(getSavedTheme() || getSystemTheme(), { persist: false, animate: false });
    if (themeInitialized) return;
    themeInitialized = true;

    // Delegação global para alternar o tema sem re-renderizar telas nem perder dados digitados
    document.addEventListener('click', function (e) {
      const btn = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
      if (!btn) return;
      e.preventDefault();
      toggleTheme();
    });

    // Responde ao vivo a mudanças do tema do sistema operacional quando não há escolha manual
    try {
      if (window.matchMedia) {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const onSystemChange = function (evt) {
          if (!getSavedTheme()) {
            applyTheme(evt.matches ? 'dark' : 'light', { persist: false, animate: true });
          }
        };
        if (typeof mediaQuery.addEventListener === 'function') {
          mediaQuery.addEventListener('change', onSystemChange);
        } else if (typeof mediaQuery.addListener === 'function') {
          mediaQuery.addListener(onSystemChange);
        }
      }
    } catch (e) {
      // ignora
    }

    // Sincroniza o tema entre abas abertas do mesmo navegador
    window.addEventListener('storage', function (e) {
      if (e.key === THEME_STORAGE_KEY) {
        applyTheme(getSavedTheme() || getSystemTheme(), { persist: false, animate: true });
      }
    });
  }

  /* ==========================================================================
     UTILITÁRIOS DE SEGURANÇA, FORMATAÇÃO E CLIPBOARD
     ========================================================================== */

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
      return '';
    } catch (e) {
      return '';
    }
  }

  function formatDateBR(iso) {
    const str = String(iso || '').trim();
    if (!str) return '';
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return match[3] + '/' + match[2] + '/' + match[1];
    }
    return str;
  }

  function formatShortDateBR(iso) {
    const str = String(iso || '').trim();
    if (!str) return '';
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return match[3] + '/' + match[2];
    }
    return str;
  }

  function formatRest(seconds) {
    const s = Number(seconds) || 0;
    if (s <= 0) return 'Livre';
    if (s <= 60) return s + 's';
    const min = Math.floor(s / 60);
    const rem = s % 60;
    if (rem === 0) return min + 'min';
    return min + 'm ' + rem + 's';
  }

  function formatClock(totalSeconds) {
    const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return String(min).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  }

  function getInitials(name) {
    const parts = String(name || 'A').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'A';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function formatWhatsAppNumber(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10 || digits.length === 11) {
      return '55' + digits;
    }
    return digits;
  }

  function buildShareWhatsAppUrl(student, trainer) {
    const link = Store.buildStudentLink(student, trainer);
    const brand = (trainer && trainer.brandName) || 'Personal Treinos';
    const msg = 'Olá, ' + student.name + '! Sua ficha de treino atualizada (' + brand + ') já está pronta. Acesse pelo seu link exclusivo:\n\n' + link;
    return 'https://wa.me/?text=' + encodeURIComponent(msg);
  }

  function buildTrainerContactWhatsAppUrl(trainer, studentName) {
    const phone = formatWhatsAppNumber(trainer && trainer.whatsapp);
    if (!phone) return '';
    const msg = 'Olá! Sou ' + (studentName || 'seu aluno') + ' e tenho uma dúvida sobre minha ficha de treino.';
    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(msg);
  }

  function showToast(message, duration) {
    if (!els.toast) return;
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    els.toast.textContent = message;
    els.toast.classList.add('show');
    state.toastTimer = setTimeout(function () {
      els.toast.classList.remove('show');
    }, duration || 2800);
  }

  function copyToClipboard(text, successMsg) {
    const fallback = function () {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(successMsg || 'Link copiado!');
      } catch (e) {
        showToast('Não foi possível copiar automaticamente.');
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg || 'Link copiado!');
      }).catch(fallback);
    } else {
      fallback();
    }
  }

  function getTrainerHomeUrl() {
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      if (Store.isServerOnline() || /^\/aluno(\/|$)/i.test(window.location.pathname || '')) {
        return window.location.origin + '/';
      }
    }
    return window.location.href.split('?')[0].split('#')[0];
  }

  /* ==========================================================================
     ROTEAMENTO & INICIALIZAÇÃO
     ========================================================================== */

  function parseRoute() {
    const pathname = window.location.pathname || '';
    const params = new URLSearchParams(window.location.search || '');
    const hash = window.location.hash || '';

    let pathSlug = '';
    const pathMatch = pathname.match(/^\/aluno\/([^/]+)\/?$/i);
    if (pathMatch && pathMatch[1]) {
      try {
        pathSlug = decodeURIComponent(pathMatch[1]).trim();
      } catch (e) {
        pathSlug = pathMatch[1].trim();
      }
    }

    const querySlug = (params.get('aluno') || '').trim();
    const isPreview = params.get('preview') === '1';

    let hashPayload = '';
    const hashMatch = hash.match(/ficha=([^&]+)/);
    if (hashMatch && hashMatch[1]) {
      hashPayload = hashMatch[1];
    }

    return {
      slug: pathSlug || querySlug,
      hashPayload: hashPayload,
      isPreview: isPreview,
      isStudentRoute: Boolean(pathSlug || querySlug || hashPayload)
    };
  }

  function mergeWeightHistory(serverHist, localHist) {
    const byDay = {};
    const applyList = function (list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (item) {
        if (!item || !item.weight) return;
        const day = String(item.date || '').slice(0, 10) || Store.todayISO();
        byDay[day] = { weight: String(item.weight), date: day };
      });
    };
    applyList(serverHist);
    applyList(localHist);
    return Object.keys(byDay)
      .sort()
      .map(function (k) { return byDay[k]; })
      .slice(-20);
  }

  function mergeLocalWeightsIntoStudent(student, source) {
    if (!student || !Array.isArray(student.workouts)) return;
    const localMap = Store.loadLocalStudentWeights(student.slug);
    student.workouts.forEach(function (wk) {
      (wk.exercises || []).forEach(function (ex) {
        const localEntry = localMap[ex.id];
        if (localEntry && typeof localEntry === 'object') {
          const serverHasWeight = Boolean(ex.studentWeight);
          const localUpdated = String(localEntry.updatedAt || '');
          const serverUpdated = String(ex.studentWeightUpdatedAt || '');
          const localIsNewer = Boolean(localUpdated && (!serverUpdated || localUpdated > serverUpdated));
          const serverHasRecord = serverHasWeight || Boolean(serverUpdated);

          if (source !== 'server' || !serverHasRecord || localIsNewer) {
            if (localEntry.weight !== undefined) {
              ex.studentWeight = String(localEntry.weight || '');
              ex.studentWeightUpdatedAt = localUpdated || ex.studentWeightUpdatedAt || '';
            }
            ex.weightHistory = mergeWeightHistory(ex.weightHistory, localEntry.history);
          }
        }
        state.lastSavedWeight[ex.id] = String(ex.studentWeight || '').trim();
      });
    });
  }

  async function init() {
    initTheme();
    const route = parseRoute();

    if (route.isStudentRoute) {
      await Store.checkServerHealth();
      state.mode = 'student';
      state.isPreview = route.isPreview;
      await enterStudentMode(route);
    } else {
      state.db = await Store.initBackend();
      state.mode = 'trainer';
      enterTrainerMode();
    }
  }

  function hideAllViews() {
    stopRestTimer(true);
    els.pinGate.classList.add('hidden');
    els.trainerView.classList.add('hidden');
    els.studentView.classList.add('hidden');
    closeModal();
  }

  /* ==========================================================================
     PIN GATE DO PROFESSOR (HASH SHA-256 — ÁREA DO ALUNO SEM SENHA)
     ========================================================================== */

  const PIN_SALT = 'jhlab_pin_v1:';
  const DEFAULT_PIN_HASH = 'ec934398d4cb108fe97f98ff193c8c0b3bdc13814bee3018b3b6207cd21ede0a';

  function sha256Hex(message) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = '';
    const words = [];
    const bytes = new TextEncoder().encode(String(message || ''));
    const asciiBitLength = bytes.length * 8;

    const hash = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    const k = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];

    for (let i = 0; i < bytes.length; i++) {
      words[i >> 2] |= bytes[i] << ((3 - (i % 4)) * 8);
    }
    words[bytes.length >> 2] |= 0x80 << ((3 - (bytes.length % 4)) * 8);
    words[((bytes.length + 8) >> 6) * 16 + 15] = asciiBitLength;
    words[((bytes.length + 8) >> 6) * 16 + 14] = Math.floor(asciiBitLength / maxWord);

    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 = hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ ((~e) & hash[6])) +
          k[i] +
          (w[i] = (i < 16) ? (w[i] | 0) : (
            (w[i - 16] | 0) +
            (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
            (w[i - 7] | 0) +
            (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) {
        hash[i] = (hash[i] + oldHash[i]) | 0;
      }
    }

    for (let i = 0; i < 8; i++) {
      for (let j = 3; j >= 0; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function verifyTrainerPin(entered) {
    const clean = String(entered || '').trim();
    if (!clean) return false;
    const trainer = (state.db && state.db.trainer) || {};
    if (trainer.pinHash) {
      return sha256Hex(PIN_SALT + clean) === String(trainer.pinHash).trim();
    }
    if (trainer.pin) {
      return clean === String(trainer.pin).trim();
    }
    return sha256Hex(PIN_SALT + clean) === DEFAULT_PIN_HASH;
  }

  function isPinUnlocked() {
    try {
      return sessionStorage.getItem('treinopro_pin_ok') === '1';
    } catch (e) {
      return false;
    }
  }

  function markPinUnlocked() {
    try {
      sessionStorage.setItem('treinopro_pin_ok', '1');
    } catch (e) {
      // ignora
    }
  }

  function lockTrainerSession() {
    try {
      sessionStorage.removeItem('treinopro_pin_ok');
    } catch (e) {
      // ignora
    }
    renderPinGate();
  }

  function renderPinGate() {
    hideAllViews();
    els.pinGate.classList.remove('hidden');
    const brand = (state.db.trainer && state.db.trainer.brandName) || 'JHLab Treinos';
    document.title = 'Acesso do Professor — ' + brand;

    els.pinGate.innerHTML =
      '<div class="pin-theme-toggle">' + buildThemeToggleHtml() + '</div>' +
      '<div class="pin-card">' +
        '<div class="brand-mark" style="margin:0 auto 14px;width:48px;height:48px;font-size:1.25rem;">' + escapeHtml(getInitials(brand)) + '</div>' +
        '<h1 style="margin:0 0 6px;font-size:1.3rem;">' + escapeHtml(brand) + '</h1>' +
        '<p class="helper-text" style="margin-bottom:18px;">Área restrita do professor. Digite seu PIN de segurança para acessar e editar as fichas.</p>' +
        '<form id="pin-form">' +
          '<input id="pin-input" type="password" inputmode="numeric" class="input" placeholder="PIN do professor" autocomplete="off" style="text-align:center;font-size:1.15rem;letter-spacing:0.22em;margin-bottom:12px;" required>' +
          '<div id="pin-error" class="helper-text" style="color:var(--danger);min-height:20px;margin-bottom:8px;"></div>' +
          '<button type="submit" class="btn btn-primary" style="width:100%;">🔓 Entrar no Painel</button>' +
        '</form>' +
        '<p class="helper-text" style="margin-top:14px;font-size:0.78rem;">Alunos acessam diretamente pelo link individual, sem precisar de senha.</p>' +
      '</div>';

    const form = document.getElementById('pin-form');
    const input = document.getElementById('pin-input');
    const errEl = document.getElementById('pin-error');
    if (input) input.focus();

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const entered = (input.value || '').trim();
        if (verifyTrainerPin(entered)) {
          markPinUnlocked();
          enterTrainerMode();
        } else {
          errEl.textContent = 'PIN incorreto. Tente novamente.';
          input.value = '';
          input.focus();
        }
      });
    }
  }

  /* ==========================================================================
     ÁREA DO PROFESSOR — TOPBAR E DASHBOARD
     ========================================================================== */

  function enterTrainerMode() {
    if (!isPinUnlocked()) {
      renderPinGate();
      return;
    }

    hideAllViews();
    els.trainerView.classList.remove('hidden');

    // Retorno suave vindo da pré-visualização da Área do Aluno
    try {
      if (sessionStorage.getItem('treinopro_return_to_editor') === '1') {
        const lastId = sessionStorage.getItem('treinopro_last_student_id');
        sessionStorage.removeItem('treinopro_return_to_editor');
        if (lastId && state.db.students.some(function (s) { return s.id === lastId; })) {
          state.activeStudentId = lastId;
          state.trainerPage = 'editor';
        }
      }
    } catch (e) {
      // ignora
    }

    renderTrainerTopbar();
    if (state.trainerPage === 'editor' && getActiveStudent()) {
      renderStudentEditor();
    } else {
      state.trainerPage = 'dashboard';
      renderTrainerDashboard();
    }
  }

  function renderTrainerTopbar() {
    const trainer = state.db.trainer || {};
    const brand = trainer.brandName || 'Personal Treinos';
    const sub = trainer.trainerName ? 'Painel do Professor · ' + trainer.trainerName : 'Painel do Professor';
    const online = Store.isServerOnline();

    document.title = brand + ' — Painel do Professor';

    els.trainerTopbar.innerHTML =
      '<div class="topbar-inner">' +
        '<div class="brand" id="brand-home-btn" style="cursor:pointer;" title="Ir para lista de alunos">' +
          '<div class="brand-mark">' + escapeHtml(getInitials(brand)) + '</div>' +
          '<div>' +
            '<div class="brand-title">' + escapeHtml(brand) + '</div>' +
            '<div class="brand-sub">' + escapeHtml(sub) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="topbar-actions">' +
          '<span class="sync-pill ' + (online ? 'online' : 'local') + '" title="' + (online ? 'Sincronizando em tempo real com o servidor local' : 'Dados salvos no navegador local') + '">' +
            '<span class="sync-dot"></span>' +
            (online ? 'Servidor conectado ✓' : 'Modo local (navegador)') +
          '</span>' +
          '<button type="button" class="btn btn-sm btn-ghost-dark" id="btn-open-settings">⚙ Configurações</button>' +
          '<button type="button" class="btn btn-sm btn-ghost-dark" id="btn-open-backup">💾 Backup / Restaurar</button>' +
          '<button type="button" class="btn btn-sm btn-ghost-dark" id="btn-lock-panel" title="Bloquear Área do Professor">🔒 Sair</button>' +
          buildThemeToggleHtml() +
        '</div>' +
      '</div>';

    document.getElementById('btn-lock-panel').addEventListener('click', function () {
      flushPendingSave();
      lockTrainerSession();
    });

    document.getElementById('brand-home-btn').addEventListener('click', function () {
      if (state.trainerPage !== 'dashboard') {
        flushPendingSave();
        state.trainerPage = 'dashboard';
        renderTrainerDashboard();
      }
    });
    document.getElementById('btn-open-settings').addEventListener('click', openSettingsModal);
    document.getElementById('btn-open-backup').addEventListener('click', openBackupModal);
  }

  function getActiveStudent() {
    if (!state.activeStudentId || !state.db) return null;
    return state.db.students.find(function (s) { return s.id === state.activeStudentId; }) || null;
  }

  function getActiveWorkout(student) {
    if (!student || !student.workouts || !student.workouts.length) return null;
    const found = student.workouts.find(function (w) { return w.id === state.activeWorkoutId; });
    if (found) return found;
    state.activeWorkoutId = student.workouts[0].id;
    return student.workouts[0];
  }

  function renderTrainerDashboard() {
    const students = state.db.students || [];
    let totalWorkouts = 0;
    let totalExercises = 0;
    students.forEach(function (s) {
      const wks = s.workouts || [];
      totalWorkouts += wks.length;
      wks.forEach(function (w) {
        totalExercises += (w.exercises || []).length;
      });
    });

    els.trainerMain.innerHTML =
      '<section class="stats-grid" aria-label="Resumo geral">' +
        '<div class="stat-card">' +
          '<div class="stat-label">Alunos Ativos</div>' +
          '<div class="stat-value">' + students.length + '</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-label">Fichas / Treinos</div>' +
          '<div class="stat-value">' + totalWorkouts + '</div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-label">Exercícios Cadastrados</div>' +
          '<div class="stat-value">' + totalExercises + '</div>' +
        '</div>' +
      '</section>' +
      '<div class="toolbar">' +
        '<div class="search-box">' +
          '<span class="search-icon" aria-hidden="true">🔍</span>' +
          '<input id="dashboard-search" type="search" class="input" placeholder="Buscar aluno por nome, link ou objetivo..." value="' + escapeHtml(state.searchQuery) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-primary" id="btn-new-student">+ Novo Aluno</button>' +
      '</div>' +
      '<div id="students-grid-container"></div>';

    const searchInput = document.getElementById('dashboard-search');
    searchInput.addEventListener('input', function () {
      state.searchQuery = searchInput.value;
      renderStudentsGrid();
    });

    document.getElementById('btn-new-student').addEventListener('click', openNewStudentModal);
    renderStudentsGrid();
  }

  function renderStudentsGrid() {
    const container = document.getElementById('students-grid-container');
    if (!container) return;

    const q = String(state.searchQuery || '').trim().toLowerCase();
    const list = (state.db.students || []).filter(function (stu) {
      if (!q) return true;
      return (
        String(stu.name || '').toLowerCase().includes(q) ||
        String(stu.slug || '').toLowerCase().includes(q) ||
        String(stu.goal || '').toLowerCase().includes(q)
      );
    });

    if (!list.length) {
      container.innerHTML =
        '<div class="empty-state">' +
          '<h3>' + (q ? 'Nenhum aluno encontrado' : 'Nenhum aluno cadastrado ainda') + '</h3>' +
          '<p>' + (q ? 'Tente outro termo de busca.' : 'Clique em "+ Novo Aluno" para montar sua primeira ficha de treino.') + '</p>' +
        '</div>';
      return;
    }

    const html = list.map(function (stu) {
      const wks = stu.workouts || [];
      let exCount = 0;
      let loggedWeights = 0;
      wks.forEach(function (w) {
        (w.exercises || []).forEach(function (ex) {
          exCount++;
          if (ex.studentWeight) loggedWeights++;
        });
      });

      const waUrl = buildShareWhatsAppUrl(stu, state.db.trainer);

      return (
        '<article class="student-card" data-student-id="' + escapeHtml(stu.id) + '">' +
          '<div class="student-card-head">' +
            '<div class="student-identity">' +
              '<div class="student-avatar">' + escapeHtml(getInitials(stu.name)) + '</div>' +
              '<div style="min-width:0;">' +
                '<h2 class="student-name">' + escapeHtml(stu.name) + '</h2>' +
                '<span class="student-slug-pill">/aluno/' + escapeHtml(stu.slug) + '</span>' +
              '</div>' +
            '</div>' +
            (stu.goal ? '<span class="badge badge-green">' + escapeHtml(stu.goal) + '</span>' : '') +
          '</div>' +
          '<div class="student-meta">' +
            '<span class="badge badge-slate">📋 ' + wks.length + (wks.length === 1 ? ' treino' : ' treinos') + ' · ' + exCount + ' exercícios</span>' +
            (stu.frequency ? '<span class="badge badge-slate">📅 ' + escapeHtml(stu.frequency) + '</span>' : '') +
            (loggedWeights > 0 ? '<span class="badge badge-amber">🏋️ ' + loggedWeights + (loggedWeights === 1 ? ' carga anotada' : ' cargas anotadas') + '</span>' : '') +
          '</div>' +
          '<div class="helper-text">Atualizado em ' + escapeHtml(formatDateBR(stu.updatedAt) || 'hoje') + '</div>' +
          '<div class="student-card-actions">' +
            '<button type="button" class="btn btn-primary btn-sm span-2" data-action="edit" data-id="' + escapeHtml(stu.id) + '">✏️ Editar Ficha</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="preview" data-id="' + escapeHtml(stu.id) + '">👁 Ver como Aluno</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="copy" data-id="' + escapeHtml(stu.id) + '">🔗 Copiar Link</button>' +
            '<a class="btn btn-whatsapp btn-sm" href="' + escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-action="delete" data-id="' + escapeHtml(stu.id) + '">🗑 Excluir</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    container.innerHTML = '<div class="students-grid">' + html + '</div>';

    container.querySelectorAll('button[data-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');
        const stu = state.db.students.find(function (s) { return s.id === id; });
        if (!stu) return;

        if (action === 'edit') {
          state.activeStudentId = stu.id;
          state.activeWorkoutId = (stu.workouts && stu.workouts[0]) ? stu.workouts[0].id : null;
          state.trainerPage = 'editor';
          renderStudentEditor();
        } else if (action === 'preview') {
          openStudentPreview(stu);
        } else if (action === 'copy') {
          const link = Store.buildStudentLink(stu, state.db.trainer);
          copyToClipboard(link, 'Link de ' + stu.name + ' copiado!');
        } else if (action === 'delete') {
          if (window.confirm('Deseja realmente excluir o aluno "' + stu.name + '" e toda a sua ficha?')) {
            state.db.students = state.db.students.filter(function (s) { return s.id !== stu.id; });
            if (state.activeStudentId === stu.id) {
              state.activeStudentId = null;
              state.activeWorkoutId = null;
            }
            Store.syncDB(state.db);
            renderTrainerDashboard();
            showToast('Aluno removido.');
          }
        }
      });
    });
  }

  function openStudentPreview(student) {
    flushPendingSave();
    try {
      sessionStorage.setItem('treinopro_last_student_id', student.id);
      sessionStorage.setItem('treinopro_return_to_editor', state.trainerPage === 'editor' ? '1' : '0');
    } catch (e) {
      // ignora
    }
    const url = Store.buildStudentLink(student, state.db.trainer, { preview: true });
    window.location.href = url;
  }

  /* ==========================================================================
     AUTO-SAVE DEBOUNCED DO PROFESSOR
     ========================================================================== */

  function updateSaveStatusUI(status, text) {
    state.saveStatus = status;
    const badge = document.getElementById('editor-save-status');
    if (!badge) return;
    if (status === 'saving') {
      badge.classList.add('saving');
      badge.textContent = text || 'Salvando...';
    } else {
      badge.classList.remove('saving');
      badge.textContent = text || 'Salvo ✓';
    }
  }

  function scheduleSave() {
    const stu = getActiveStudent();
    if (stu) {
      stu.updatedAt = Store.todayISO();
    }
    updateSaveStatusUI('saving', 'Salvando...');
    if (state.saveTimer) {
      clearTimeout(state.saveTimer);
    }
    state.saveTimer = setTimeout(function () {
      state.saveTimer = null;
      Store.syncDB(state.db).then(function (res) {
        if (res && res.syncedToServer) {
          updateSaveStatusUI('saved', 'Salvo no servidor ✓');
        } else {
          updateSaveStatusUI('saved', 'Salvo ✓');
        }
      });
    }, 450);
  }

  function flushPendingSave() {
    if (state.saveTimer) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }
    const stu = getActiveStudent();
    if (stu) {
      stu.updatedAt = Store.todayISO();
    }
    Store.syncDB(state.db);
    updateSaveStatusUI('saved', Store.isServerOnline() ? 'Salvo no servidor ✓' : 'Salvo ✓');
  }

  /* ==========================================================================
     EDITOR DE FICHA DO ALUNO
     ========================================================================== */

  function renderStudentEditor() {
    const student = getActiveStudent();
    if (!student) {
      state.trainerPage = 'dashboard';
      renderTrainerDashboard();
      return;
    }

    const activeWorkout = getActiveWorkout(student);
    const primaryLink = Store.buildStudentLink(student, state.db.trainer);
    const waUrl = buildShareWhatsAppUrl(student, state.db.trainer);
    const online = Store.isServerOnline();

    const tabsHtml = (student.workouts || []).map(function (wk) {
      const isActive = activeWorkout && wk.id === activeWorkout.id;
      return (
        '<button type="button" class="workout-tab ' + (isActive ? 'active' : '') + '" data-workout-tab="' + escapeHtml(wk.id) + '">' +
          '<span class="tab-label-text">' + escapeHtml(wk.label || 'Treino') + '</span>' +
          '<span class="workout-tab-count">' + (wk.exercises || []).length + '</span>' +
        '</button>'
      );
    }).join('');

    els.trainerMain.innerHTML =
      '<section class="editor-header">' +
        '<div class="editor-top-row">' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-outline btn-sm" id="btn-back-dashboard">← Alunos</button>' +
            '<h1 id="editor-student-title" style="margin:0;font-size:1.3rem;font-weight:800;">Ficha de ' + escapeHtml(student.name) + '</h1>' +
          '</div>' +
          '<span id="editor-save-status" class="save-status">' + (online ? 'Salvo no servidor ✓' : 'Salvo ✓') + '</span>' +
        '</div>' +

        '<div class="form-grid">' +
          '<div>' +
            '<label class="field-label" for="stu-name">Nome do Aluno</label>' +
            '<input id="stu-name" class="input" type="text" value="' + escapeHtml(student.name) + '" placeholder="Ex: Arthur">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="stu-slug">Link / Slug Único</label>' +
            '<input id="stu-slug" class="input" type="text" value="' + escapeHtml(student.slug) + '" placeholder="ex: arthur">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="stu-goal">Objetivo</label>' +
            '<input id="stu-goal" class="input" type="text" value="' + escapeHtml(student.goal) + '" placeholder="Ex: Hipertrofia, Emagrecimento">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="stu-freq">Frequência</label>' +
            '<input id="stu-freq" class="input" type="text" value="' + escapeHtml(student.frequency) + '" placeholder="Ex: 4x por semana">' +
          '</div>' +
        '</div>' +

        '<div style="margin-top:12px;">' +
          '<label class="field-label" for="stu-notes">Observações Gerais do Professor</label>' +
          '<textarea id="stu-notes" class="textarea" placeholder="Orientações gerais de execução, mobilidade, progressão de carga...">' + escapeHtml(student.notes) + '</textarea>' +
        '</div>' +

        '<div class="link-share-box">' +
          '<div class="link-share-info">' +
            '<div class="link-share-label">Link Único do Aluno ' + (online ? '(ao vivo no servidor)' : '(link portátil)') + '</div>' +
            '<div class="link-share-url" id="editor-link-url">' + escapeHtml(primaryLink) + '</div>' +
          '</div>' +
          '<div class="link-share-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-copy-primary-link">🔗 Copiar Link</button>' +
            (online ? '<button type="button" class="btn btn-outline btn-sm" id="btn-copy-portable-link" title="Link autossuficiente com a ficha embutida para hospedagem estática">📦 Copiar Link Portátil</button>' : '') +
            '<a id="btn-share-whatsapp" class="btn btn-whatsapp btn-sm" href="' + escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>' +
            '<button type="button" class="btn btn-dark btn-sm" id="btn-preview-student">👁 Ver Área do Aluno</button>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="workout-tabs-bar" id="workout-tabs-bar">' +
        tabsHtml +
        '<button type="button" class="btn btn-outline btn-sm" id="btn-add-workout">+ Novo Treino</button>' +
      '</div>' +

      '<section class="workout-panel" id="workout-panel-container"></section>';

    bindStudentProfileEvents(student);
    renderActiveWorkoutPanel(student);
  }

  function refreshShareBoxUI(student) {
    const linkEl = document.getElementById('editor-link-url');
    const waEl = document.getElementById('btn-share-whatsapp');
    if (linkEl) {
      linkEl.textContent = Store.buildStudentLink(student, state.db.trainer);
    }
    if (waEl) {
      waEl.setAttribute('href', buildShareWhatsAppUrl(student, state.db.trainer));
    }
  }

  function bindStudentProfileEvents(student) {
    document.getElementById('btn-back-dashboard').addEventListener('click', function () {
      flushPendingSave();
      state.trainerPage = 'dashboard';
      renderTrainerDashboard();
    });

    const nameInput = document.getElementById('stu-name');
    const slugInput = document.getElementById('stu-slug');
    const goalInput = document.getElementById('stu-goal');
    const freqInput = document.getElementById('stu-freq');
    const notesInput = document.getElementById('stu-notes');

    nameInput.addEventListener('input', function () {
      student.name = nameInput.value;
      const titleEl = document.getElementById('editor-student-title');
      if (titleEl) titleEl.textContent = 'Ficha de ' + (student.name || 'Aluno');
      refreshShareBoxUI(student);
      scheduleSave();
    });

    slugInput.addEventListener('input', function () {
      const unique = Store.uniqueSlug(state.db, slugInput.value || student.name, student.id);
      student.slug = unique;
      refreshShareBoxUI(student);
      scheduleSave();
    });

    slugInput.addEventListener('blur', function () {
      const unique = Store.uniqueSlug(state.db, slugInput.value || student.name, student.id);
      student.slug = unique;
      slugInput.value = unique;
      refreshShareBoxUI(student);
      flushPendingSave();
    });

    goalInput.addEventListener('input', function () {
      student.goal = goalInput.value;
      scheduleSave();
    });

    freqInput.addEventListener('input', function () {
      student.frequency = freqInput.value;
      scheduleSave();
    });

    notesInput.addEventListener('input', function () {
      student.notes = notesInput.value;
      scheduleSave();
    });

    document.getElementById('btn-copy-primary-link').addEventListener('click', function () {
      flushPendingSave();
      const link = Store.buildStudentLink(student, state.db.trainer);
      copyToClipboard(link, 'Link único de ' + student.name + ' copiado!');
    });

    const portableBtn = document.getElementById('btn-copy-portable-link');
    if (portableBtn) {
      portableBtn.addEventListener('click', function () {
        flushPendingSave();
        const link = Store.buildStudentLink(student, state.db.trainer, { portable: true });
        copyToClipboard(link, 'Link portátil (com ficha embutida) copiado!');
      });
    }

    document.getElementById('btn-preview-student').addEventListener('click', function () {
      openStudentPreview(student);
    });

    document.querySelectorAll('[data-workout-tab]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        state.activeWorkoutId = tabBtn.getAttribute('data-workout-tab');
        renderStudentEditor();
      });
    });

    document.getElementById('btn-add-workout').addEventListener('click', function () {
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const usedLabels = new Set(
        (student.workouts || []).map(function (w) { return String(w.label || '').trim().toLowerCase(); })
      );
      let nextLabel = '';
      for (let i = 0; i < letters.length; i++) {
        const candidate = 'Treino ' + letters[i];
        if (!usedLabels.has(candidate.toLowerCase())) {
          nextLabel = candidate;
          break;
        }
      }
      if (!nextLabel) {
        let num = (student.workouts || []).length + 1;
        while (usedLabels.has('treino ' + num)) num++;
        nextLabel = 'Treino ' + num;
      }
      const newWk = {
        id: Store.uid('w'),
        label: nextLabel,
        focus: '',
        exercises: []
      };
      student.workouts.push(newWk);
      state.activeWorkoutId = newWk.id;
      flushPendingSave();
      renderStudentEditor();
      showToast(nextLabel + ' adicionado.');
    });
  }

  function renderActiveWorkoutPanel(student) {
    const panel = document.getElementById('workout-panel-container');
    if (!panel) return;

    const workout = getActiveWorkout(student);
    if (!workout) {
      panel.innerHTML =
        '<div class="empty-state">' +
          '<h3>Nenhum treino nesta ficha</h3>' +
          '<p>Clique em "+ Novo Treino" acima para criar o Treino A.</p>' +
        '</div>';
      return;
    }

    const exercises = workout.exercises || [];
    const restPresets = [45, 60, 90, 120];

    const exercisesHtml = exercises.length
      ? exercises.map(function (ex, idx) {
          const restVal = Number(ex.rest) || 0;
          const chipsHtml = restPresets.map(function (sec) {
            return '<button type="button" class="rest-chip ' + (restVal === sec ? 'active' : '') + '" data-rest-chip="' + sec + '">' + sec + 's</button>';
          }).join('');

          const histCount = Array.isArray(ex.weightHistory) ? ex.weightHistory.length : 0;
          const weightPillHtml = ex.studentWeight
            ? (
              '<div class="trainer-student-weight-bar">' +
                '<div>🏋️ Peso anotado pelo aluno: <span class="trainer-weight-value">' + escapeHtml(ex.studentWeight) + '</span>' +
                  (ex.studentWeightUpdatedAt ? ' <span style="opacity:0.85;">(' + escapeHtml(formatDateBR(ex.studentWeightUpdatedAt)) + ')</span>' : '') +
                '</div>' +
                (histCount > 0
                  ? '<button type="button" class="btn btn-outline btn-sm" data-ex-action="history" style="padding:4px 10px;font-size:0.76rem;">📈 Histórico (' + histCount + ')</button>'
                  : '') +
              '</div>'
            )
            : '';

          return (
            '<div class="exercise-edit-card" data-ex-id="' + escapeHtml(ex.id) + '">' +
              '<div class="exercise-edit-top">' +
                '<div class="exercise-edit-title-group">' +
                  '<span class="exercise-index">' + (idx + 1) + '</span>' +
                  '<span class="exercise-edit-title-preview">' + escapeHtml(ex.name || 'Novo exercício') + '</span>' +
                '</div>' +
                '<div class="exercise-edit-controls">' +
                  '<button type="button" class="btn btn-outline btn-sm btn-icon" data-ex-action="up" title="Mover para cima" ' + (idx === 0 ? 'disabled' : '') + '>↑</button>' +
                  '<button type="button" class="btn btn-outline btn-sm btn-icon" data-ex-action="down" title="Mover para baixo" ' + (idx === exercises.length - 1 ? 'disabled' : '') + '>↓</button>' +
                  '<button type="button" class="btn btn-outline btn-sm btn-icon" data-ex-action="duplicate" title="Duplicar exercício">⧉</button>' +
                  '<button type="button" class="btn btn-danger-soft btn-sm btn-icon" data-ex-action="delete" title="Remover exercício">✕</button>' +
                '</div>' +
              '</div>' +

              weightPillHtml +

              '<div class="exercise-fields-row">' +
                '<div>' +
                  '<label class="field-label">Exercício</label>' +
                  '<input class="input" type="text" data-ex-field="name" value="' + escapeHtml(ex.name) + '" placeholder="Ex: Supino Reto com Barra">' +
                '</div>' +
                '<div>' +
                  '<label class="field-label">Grupo Muscular</label>' +
                  '<input class="input" type="text" data-ex-field="muscle" value="' + escapeHtml(ex.muscle) + '" placeholder="Ex: Peito">' +
                '</div>' +
                '<div>' +
                  '<label class="field-label">Séries</label>' +
                  '<input class="input" type="text" data-ex-field="sets" value="' + escapeHtml(ex.sets) + '" placeholder="4">' +
                '</div>' +
                '<div>' +
                  '<label class="field-label">Repetições</label>' +
                  '<input class="input" type="text" data-ex-field="reps" value="' + escapeHtml(ex.reps) + '" placeholder="8-12">' +
                '</div>' +
                '<div>' +
                  '<label class="field-label">Carga Sugerida</label>' +
                  '<input class="input" type="text" data-ex-field="load" value="' + escapeHtml(ex.load) + '" placeholder="Ex: 30 kg">' +
                '</div>' +
                '<div>' +
                  '<label class="field-label" title="Define o tempo padrão do cronômetro do aluno">Descanso (s)</label>' +
                  '<input class="input" type="number" min="0" max="600" step="5" data-ex-field="rest" value="' + escapeHtml(restVal) + '" placeholder="60">' +
                  '<div class="rest-chips">' + chipsHtml + '</div>' +
                '</div>' +
              '</div>' +

              '<div class="exercise-fields-row-2">' +
                '<div>' +
                  '<label class="field-label">Observações Técnicas</label>' +
                  '<input class="input" type="text" data-ex-field="notes" value="' + escapeHtml(ex.notes) + '" placeholder="Ex: Escápulas retraídas, descer em 2s...">' +
                '</div>' +
                '<div>' +
                  '<label class="field-label">Vídeo (MuscleWiki / YouTube / MP4)</label>' +
                  '<div class="video-input-group">' +
                    '<input class="input" type="url" data-ex-field="videoUrl" value="' + escapeHtml(ex.videoUrl) + '" placeholder="https://musclewiki.com/exercise/...">' +
                    '<button type="button" class="btn btn-blue-soft btn-sm" data-ex-action="pick-mw" title="Escolher vídeo verificado no catálogo MuscleWiki">🎬 MuscleWiki</button>' +
                    '<button type="button" class="btn btn-outline btn-sm" data-ex-action="test-video" title="Visualizar como o aluno verá este vídeo">▶ Testar</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : (
        '<div class="empty-state">' +
          '<h3>Nenhum exercício neste treino</h3>' +
          '<p>Adicione um exercício manualmente, escolha no catálogo MuscleWiki ou importe direto do Excel.</p>' +
        '</div>'
      );

    panel.innerHTML =
      '<div class="workout-panel-head">' +
        '<div class="workout-head-fields">' +
          '<div>' +
            '<label class="field-label" for="wk-label">Nome do Treino</label>' +
            '<input id="wk-label" class="input" type="text" value="' + escapeHtml(workout.label) + '" placeholder="Ex: Treino A">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="wk-focus">Foco Muscular</label>' +
            '<input id="wk-focus" class="input" type="text" value="' + escapeHtml(workout.focus) + '" placeholder="Ex: Peito, Ombros e Tríceps">' +
          '</div>' +
        '</div>' +
        '<div class="workout-head-actions">' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-dup-workout">⧉ Duplicar Treino</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" id="btn-del-workout">🗑 Excluir Treino</button>' +
        '</div>' +
      '</div>' +

      '<div class="workout-toolbar-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-add-exercise">+ Novo Exercício</button>' +
        '<button type="button" class="btn btn-blue-soft btn-sm" id="btn-add-from-mw">🎬 + Adicionar do MuscleWiki</button>' +
        '<button type="button" class="btn btn-outline btn-sm" id="btn-import-excel">📊 Importar do Excel</button>' +
      '</div>' +

      '<div class="exercise-edit-list" id="exercise-edit-list">' + exercisesHtml + '</div>';

    bindWorkoutPanelEvents(student, workout);
  }

  function bindWorkoutPanelEvents(student, workout) {
    const labelInput = document.getElementById('wk-label');
    const focusInput = document.getElementById('wk-focus');

    labelInput.addEventListener('input', function () {
      workout.label = labelInput.value;
      const activeTabLabel = document.querySelector('.workout-tab.active .tab-label-text');
      if (activeTabLabel) {
        activeTabLabel.textContent = workout.label || 'Treino';
      }
      scheduleSave();
    });

    focusInput.addEventListener('input', function () {
      workout.focus = focusInput.value;
      scheduleSave();
    });

    document.getElementById('btn-dup-workout').addEventListener('click', function () {
      const copy = {
        id: Store.uid('w'),
        label: (workout.label || 'Treino') + ' (Cópia)',
        focus: workout.focus || '',
        exercises: (workout.exercises || []).map(function (ex) {
          return Object.assign({}, ex, {
            id: Store.uid('ex'),
            studentWeight: '',
            studentWeightUpdatedAt: '',
            weightHistory: []
          });
        })
      };
      student.workouts.push(copy);
      state.activeWorkoutId = copy.id;
      flushPendingSave();
      renderStudentEditor();
      showToast('Treino duplicado!');
    });

    document.getElementById('btn-del-workout').addEventListener('click', function () {
      if (!window.confirm('Excluir "' + (workout.label || 'este treino') + '" e todos os seus exercícios?')) return;
      student.workouts = student.workouts.filter(function (w) { return w.id !== workout.id; });
      state.activeWorkoutId = student.workouts[0] ? student.workouts[0].id : null;
      flushPendingSave();
      renderStudentEditor();
      showToast('Treino excluído.');
    });

    document.getElementById('btn-add-exercise').addEventListener('click', function () {
      const newEx = {
        id: Store.uid('ex'),
        name: '',
        muscle: '',
        sets: '3',
        reps: '10-12',
        load: '',
        rest: 60,
        notes: '',
        videoUrl: '',
        studentWeight: '',
        studentWeightUpdatedAt: '',
        weightHistory: []
      };
      workout.exercises.push(newEx);
      flushPendingSave();
      renderStudentEditor();
      const newCard = document.querySelector('[data-ex-id="' + newEx.id + '"] input[data-ex-field="name"]');
      if (newCard) {
        newCard.focus();
        newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    document.getElementById('btn-add-from-mw').addEventListener('click', function () {
      openMuscleWikiPickerModal({
        mode: 'add',
        onSelect: function (item) {
          const newEx = {
            id: Store.uid('ex'),
            name: item.name,
            muscle: item.muscle,
            sets: '4',
            reps: '10-12',
            load: '',
            rest: item.defaultRest || 60,
            notes: item.tip || '',
            videoUrl: item.url,
            studentWeight: '',
            studentWeightUpdatedAt: '',
            weightHistory: []
          };
          workout.exercises.push(newEx);
          flushPendingSave();
          closeModal();
          renderStudentEditor();
          showToast('"' + item.name + '" adicionado com vídeo do MuscleWiki!');
        }
      });
    });

    document.getElementById('btn-import-excel').addEventListener('click', function () {
      openImportExcelModal(student, workout);
    });

    // Eventos por card de exercício
    const listEl = document.getElementById('exercise-edit-list');
    if (!listEl) return;

    listEl.querySelectorAll('.exercise-edit-card').forEach(function (card) {
      const exId = card.getAttribute('data-ex-id');
      const ex = (workout.exercises || []).find(function (item) { return item.id === exId; });
      if (!ex) return;

      // Inputs inline (sem re-renderizar o DOM!)
      card.querySelectorAll('[data-ex-field]').forEach(function (input) {
        const field = input.getAttribute('data-ex-field');
        input.addEventListener('input', function () {
          if (field === 'rest') {
            ex.rest = Math.max(0, parseInt(input.value, 10) || 0);
            card.querySelectorAll('.rest-chip').forEach(function (chip) {
              chip.classList.toggle('active', Number(chip.getAttribute('data-rest-chip')) === ex.rest);
            });
          } else {
            ex[field] = input.value;
            if (field === 'name') {
              const titlePreview = card.querySelector('.exercise-edit-title-preview');
              if (titlePreview) {
                titlePreview.textContent = ex.name || 'Novo exercício';
              }
            }
          }
          scheduleSave();
        });
      });

      // Chips de descanso rápido
      card.querySelectorAll('.rest-chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
          const val = Number(chip.getAttribute('data-rest-chip')) || 60;
          ex.rest = val;
          const restInput = card.querySelector('input[data-ex-field="rest"]');
          if (restInput) restInput.value = val;
          card.querySelectorAll('.rest-chip').forEach(function (c) {
            c.classList.toggle('active', Number(c.getAttribute('data-rest-chip')) === val);
          });
          scheduleSave();
        });
      });

      // Botões de ação do exercício
      card.querySelectorAll('[data-ex-action]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const action = btn.getAttribute('data-ex-action');
          const idx = workout.exercises.findIndex(function (item) { return item.id === exId; });
          if (idx === -1) return;

          if (action === 'up' && idx > 0) {
            const tmp = workout.exercises[idx - 1];
            workout.exercises[idx - 1] = workout.exercises[idx];
            workout.exercises[idx] = tmp;
            flushPendingSave();
            renderActiveWorkoutPanel(student);
          } else if (action === 'down' && idx < workout.exercises.length - 1) {
            const tmp = workout.exercises[idx + 1];
            workout.exercises[idx + 1] = workout.exercises[idx];
            workout.exercises[idx] = tmp;
            flushPendingSave();
            renderActiveWorkoutPanel(student);
          } else if (action === 'duplicate') {
            const dup = Object.assign({}, ex, {
              id: Store.uid('ex'),
              studentWeight: '',
              studentWeightUpdatedAt: '',
              weightHistory: []
            });
            workout.exercises.splice(idx + 1, 0, dup);
            flushPendingSave();
            renderStudentEditor();
            showToast('Exercício duplicado.');
          } else if (action === 'delete') {
            workout.exercises.splice(idx, 1);
            flushPendingSave();
            renderStudentEditor();
            showToast('Exercício removido.');
          } else if (action === 'history') {
            openWeightHistoryModal(ex);
          } else if (action === 'test-video') {
            const safe = sanitizeUrl(ex.videoUrl);
            if (!safe) {
              showToast('Cole um link válido (https://...) ou escolha no MuscleWiki primeiro.');
              return;
            }
            openVideoModal(ex);
          } else if (action === 'pick-mw') {
            openMuscleWikiPickerModal({
              mode: 'attach',
              initialQuery: ex.name || '',
              onSelect: function (item) {
                ex.videoUrl = item.url;
                if (!ex.name) ex.name = item.name;
                if (!ex.muscle) ex.muscle = item.muscle;
                if (!ex.notes && item.tip) ex.notes = item.tip;
                if (!ex.rest && item.defaultRest) ex.rest = item.defaultRest;
                flushPendingSave();
                closeModal();
                renderActiveWorkoutPanel(student);
                showToast('Vídeo do MuscleWiki vinculado!');
              }
            });
          }
        });
      });
    });
  }

  /* ==========================================================================
     ÁREA DO ALUNO (MOBILE-FIRST)
     ========================================================================== */

  async function enterStudentMode(route) {
    hideAllViews();
    els.studentView.classList.remove('hidden');

    let data = null;

    if (Store.isServerOnline()) {
      if (route.slug) {
        data = await Store.fetchStudentBySlug(route.slug);
      }
      if (!data && route.hashPayload) {
        const unpacked = Store.unpackStudentPayload(route.hashPayload);
        if (unpacked && unpacked.student) {
          data = {
            trainer: unpacked.trainer,
            student: unpacked.student,
            source: 'payload'
          };
        }
      }
    } else {
      if (route.hashPayload) {
        const unpacked = Store.unpackStudentPayload(route.hashPayload);
        if (unpacked && unpacked.student) {
          data = {
            trainer: unpacked.trainer,
            student: unpacked.student,
            source: 'payload'
          };
        }
      }
      if (!data && route.slug) {
        data = await Store.fetchStudentBySlug(route.slug);
      }
    }

    // Preview banner ONLY when ?preview=1
    if (state.isPreview) {
      els.previewBanner.classList.remove('hidden');
      const stuName = (data && data.student && data.student.name) ? data.student.name : 'Aluno';
      els.previewBanner.innerHTML =
        '<span>👁 Pré-visualização da Área do Aluno (<strong>' + escapeHtml(stuName) + '</strong>)</span>' +
        '<button type="button" class="btn btn-dark btn-sm" id="btn-return-trainer">← Voltar ao Painel do Professor</button>';
      document.getElementById('btn-return-trainer').addEventListener('click', async function () {
        await flushPendingStudentWeights();
        stopRestTimer(true);
        window.location.href = getTrainerHomeUrl();
      });
    } else {
      els.previewBanner.classList.add('hidden');
      els.previewBanner.innerHTML = '';
    }

    if (!data || !data.student) {
      document.title = 'Ficha não encontrada — Personal Treinos';
      els.studentContent.innerHTML =
        '<div class="not-found-theme-toggle">' + buildThemeToggleHtml('theme-toggle-surface') + '</div>' +
        '<div class="student-not-found">' +
          '<div style="font-size:2.4rem;margin-bottom:8px;">🏋️</div>' +
          '<h2>Ficha de treino não encontrada</h2>' +
          '<p>Verifique se o link enviado pelo seu personal trainer está completo ou peça um link atualizado.</p>' +
          (state.isPreview
            ? '<a class="btn btn-primary" href="' + escapeHtml(getTrainerHomeUrl()) + '">Voltar ao Painel do Professor</a>'
            : '') +
        '</div>';
      return;
    }

    mergeLocalWeightsIntoStudent(data.student, data.source);
    state.studentData = data;
    state.studentActiveWorkoutId = (data.student.workouts && data.student.workouts[0])
      ? data.student.workouts[0].id
      : null;

    renderStudentView();
  }

  function getMergedWorkoutProgress(student, workoutId) {
    const localProg = Store.loadWorkoutProgress(student.slug, workoutId) || {};
    const serverKey = workoutId + '_' + Store.todayISO();
    const hasServerEntry = Boolean(
      state.studentData &&
      state.studentData.source === 'server' &&
      student.dailyProgress &&
      Object.prototype.hasOwnProperty.call(student.dailyProgress, serverKey) &&
      student.dailyProgress[serverKey] &&
      typeof student.dailyProgress[serverKey] === 'object'
    );
    if (hasServerEntry) {
      return Object.assign({}, student.dailyProgress[serverKey]);
    }
    const serverProg = (student.dailyProgress && student.dailyProgress[serverKey]) || {};
    return Object.assign({}, serverProg, localProg);
  }

  function renderStudentView() {
    const data = state.studentData;
    if (!data || !data.student) return;

    const student = data.student;
    const trainer = data.trainer || {};
    const brand = trainer.brandName || 'Personal Treinos';
    const workouts = student.workouts || [];

    let activeWorkout = workouts.find(function (w) { return w.id === state.studentActiveWorkoutId; });
    if (!activeWorkout && workouts.length) {
      activeWorkout = workouts[0];
      state.studentActiveWorkoutId = activeWorkout.id;
    }

    document.title = 'Treino de ' + student.name + ' — ' + brand;

    const contactWaUrl = buildTrainerContactWhatsAppUrl(trainer, student.name);

    const tabsHtml = workouts.length > 1
      ? (
        '<nav class="student-tabs-wrap" aria-label="Divisões de treino">' +
          workouts.map(function (wk) {
            const isAct = activeWorkout && wk.id === activeWorkout.id;
            return (
              '<button type="button" class="student-tab-btn ' + (isAct ? 'active' : '') + '" data-student-tab="' + escapeHtml(wk.id) + '">' +
                '<span class="tab-title">' + escapeHtml(wk.label || 'Treino') + '</span>' +
                (wk.focus ? '<span class="tab-focus">' + escapeHtml(wk.focus) + '</span>' : '') +
              '</button>'
            );
          }).join('') +
        '</nav>'
      )
      : '';

    const exercises = activeWorkout ? (activeWorkout.exercises || []) : [];
    const progressMap = activeWorkout ? getMergedWorkoutProgress(student, activeWorkout.id) : {};
    const doneCount = exercises.filter(function (ex) { return Boolean(progressMap[ex.id]); }).length;
    const totalCount = exercises.length;
    const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
    const isComplete = totalCount > 0 && doneCount === totalCount;

    const completeBannerHtml = isComplete
      ? (
        '<div class="workout-complete-banner" id="workout-complete-banner">' +
          '<div>' +
            '<div style="font-weight:800;font-size:1.05rem;">🏆 Treino concluído!</div>' +
            '<div style="font-size:0.86rem;opacity:0.95;">Excelente trabalho hoje, ' + escapeHtml(student.name) + '! Todos os ' + totalCount + ' exercícios finalizados.</div>' +
          '</div>' +
        '</div>'
      )
      : '';

    const progressHtml = activeWorkout
      ? (
        '<section class="progress-card" id="student-progress-card">' +
          '<div class="progress-head">' +
            '<div>' +
              '<div class="progress-title">' + escapeHtml(activeWorkout.label) + (activeWorkout.focus ? ' · ' + escapeHtml(activeWorkout.focus) : '') + '</div>' +
              '<div class="progress-count" id="student-progress-count">' + doneCount + ' de ' + totalCount + ' exercícios concluídos (' + pct + '%)</div>' +
            '</div>' +
            '<div class="progress-head-actions">' +
              '<button type="button" class="btn btn-dark btn-sm" id="btn-free-timer">⏱ Cronômetro</button>' +
              (doneCount > 0 ? '<button type="button" class="btn btn-outline btn-sm" id="btn-reset-progress">Resetar hoje</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="progress-track">' +
            '<div class="progress-fill" id="student-progress-fill" style="width:' + pct + '%;"></div>' +
          '</div>' +
        '</section>'
      )
      : '';

    const cardsHtml = exercises.length
      ? exercises.map(function (ex) {
          const isDone = Boolean(progressMap[ex.id]);
          const restSec = Number(ex.rest) || 0;
          const restBtnSec = restSec > 0 ? restSec : 60;
          const safeVideo = sanitizeUrl(ex.videoUrl);
          const videoInfo = safeVideo ? Catalog.classifyVideoUrl(safeVideo) : { type: 'none' };
          const isMuscleWiki = videoInfo.type === 'musclewiki';

          const histCount = Array.isArray(ex.weightHistory) ? ex.weightHistory.length : 0;
          const weightStatusText = ex.studentWeight
            ? ('Salvo ✓' + (ex.studentWeightUpdatedAt ? ' · ' + formatShortDateBR(ex.studentWeightUpdatedAt) : ''))
            : 'Salva automaticamente';

          return (
            '<article class="s-exercise-card ' + (isDone ? 'done' : '') + '" data-s-ex-id="' + escapeHtml(ex.id) + '">' +
              '<div class="s-exercise-head">' +
                '<button type="button" class="check-btn" data-s-check="' + escapeHtml(ex.id) + '" aria-label="Marcar ' + escapeHtml(ex.name) + ' como concluído" aria-pressed="' + (isDone ? 'true' : 'false') + '">✓</button>' +
                '<div class="s-exercise-info">' +
                  '<h3 class="s-exercise-name">' + escapeHtml(ex.name || 'Exercício') + '</h3>' +
                  (ex.muscle ? '<div class="s-exercise-muscle">' + escapeHtml(ex.muscle) + '</div>' : '') +
                '</div>' +
              '</div>' +

              '<div class="s-metrics-grid">' +
                '<div class="s-metric">' +
                  '<span class="s-metric-label">Séries</span>' +
                  '<span class="s-metric-val">' + escapeHtml(ex.sets || '—') + '</span>' +
                '</div>' +
                '<div class="s-metric">' +
                  '<span class="s-metric-label">Repetições</span>' +
                  '<span class="s-metric-val">' + escapeHtml(ex.reps || '—') + '</span>' +
                '</div>' +
                '<div class="s-metric">' +
                  '<span class="s-metric-label">Carga Sugerida</span>' +
                  '<span class="s-metric-val">' + escapeHtml(ex.load || '—') + '</span>' +
                '</div>' +
                '<div class="s-metric">' +
                  '<span class="s-metric-label">Descanso</span>' +
                  '<span class="s-metric-val">' + escapeHtml(formatRest(restSec)) + '</span>' +
                '</div>' +
              '</div>' +

              '<div class="s-weight-box">' +
                '<div class="s-weight-head">' +
                  '<label class="s-weight-label" for="w-input-' + escapeHtml(ex.id) + '">🏋️ Meu Peso / Carga</label>' +
                  '<div class="s-weight-meta">' +
                    '<span class="s-weight-status ' + (ex.studentWeight ? 'saved' : '') + '" id="w-status-' + escapeHtml(ex.id) + '">' + escapeHtml(weightStatusText) + '</span>' +
                    '<span id="w-hist-wrap-' + escapeHtml(ex.id) + '">' +
                      (histCount > 0
                        ? '<button type="button" class="s-weight-history-btn" data-s-history="' + escapeHtml(ex.id) + '">Histórico (' + histCount + ')</button>'
                        : '') +
                    '</span>' +
                  '</div>' +
                '</div>' +
                '<input id="w-input-' + escapeHtml(ex.id) + '" class="s-weight-input" type="text" data-s-weight="' + escapeHtml(ex.id) + '" value="' + escapeHtml(ex.studentWeight || '') + '" placeholder="Anote seu peso (ex: 32 kg, 15kg/lado)" autocomplete="off">' +
              '</div>' +

              (ex.notes
                ? '<div class="s-exercise-notes"><strong>Dica do Personal:</strong> ' + escapeHtml(ex.notes) + '</div>'
                : '') +

              '<div class="s-exercise-footer">' +
                '<button type="button" class="btn btn-dark btn-sm" data-s-timer="' + escapeHtml(ex.id) + '" data-rest-sec="' + restBtnSec + '">⏱ Descanso (' + escapeHtml(formatRest(restBtnSec)) + ')</button>' +
                (safeVideo
                  ? '<button type="button" class="btn btn-blue-soft btn-sm" data-s-video="' + escapeHtml(ex.id) + '">' + (isMuscleWiki ? '▶ Ver Vídeo (MuscleWiki)' : '▶ Ver Vídeo') + '</button>'
                  : '') +
              '</div>' +
            '</article>'
          );
        }).join('')
      : (
        '<div class="empty-state">' +
          '<h3>Nenhum exercício cadastrado neste treino</h3>' +
          '<p>Fale com seu personal trainer caso precise atualizar esta ficha.</p>' +
        '</div>'
      );

    els.studentContent.innerHTML =
      '<header class="student-hero">' +
        '<div class="student-hero-inner">' +
          '<div class="student-brand-row">' +
            '<span class="student-brand-tag">⚡ ' + escapeHtml(brand) + '</span>' +
            '<div class="student-brand-actions">' +
              (contactWaUrl
                ? '<a class="btn btn-whatsapp btn-sm" href="' + escapeHtml(contactWaUrl) + '" target="_blank" rel="noopener noreferrer">💬 Falar com o Personal</a>'
                : '') +
              buildThemeToggleHtml() +
            '</div>' +
          '</div>' +
          '<h1 class="student-greeting">Olá, ' + escapeHtml(student.name) + '!</h1>' +
          '<div class="student-hero-badges">' +
            (student.goal ? '<span class="hero-pill">🎯 ' + escapeHtml(student.goal) + '</span>' : '') +
            (student.frequency ? '<span class="hero-pill">📅 ' + escapeHtml(student.frequency) + '</span>' : '') +
            (student.updatedAt ? '<span class="hero-pill">🔄 Atualizado em ' + escapeHtml(formatDateBR(student.updatedAt)) + '</span>' : '') +
            (trainer.trainerName ? '<span class="hero-pill">👤 Personal: ' + escapeHtml(trainer.trainerName) + '</span>' : '') +
          '</div>' +
          (student.notes
            ? '<div class="student-notes-box"><strong>Recado do Personal:</strong> ' + escapeHtml(student.notes) + '</div>'
            : '') +
          '<details class="student-rir-box">' +
            '<summary class="student-rir-summary">' +
              '<span class="student-rir-heading">💡 <strong>O que é RIR?</strong> <span class="student-rir-sub">Repetições na Reserva</span></span>' +
              '<span class="student-rir-chevron"><span>Ver guia</span> <span class="student-rir-arrow" aria-hidden="true">▾</span></span>' +
            '</summary>' +
            '<div class="student-rir-body">' +
              '<p class="student-rir-lead"><strong>RIR (Repetições na Reserva)</strong> indica quantas repetições você ainda conseguiria fazer com boa técnica antes da falha.</p>' +
              '<p class="student-rir-example"><strong>Exemplo (RIR 2):</strong> se com aquele peso você falharia na 12ª repetição, faça <strong>10</strong> e deixe <strong>2 na reserva</strong>.</p>' +
              '<div class="student-rir-scale">' +
                '<div class="student-rir-chip">' +
                  '<span class="rir-badge rir-badge-light">RIR 3–4</span>' +
                  '<span class="rir-desc">Leve / Moderado <span class="rir-muted">(adaptação ou pré-esporte)</span></span>' +
                '</div>' +
                '<div class="student-rir-chip">' +
                  '<span class="rir-badge rir-badge-mid">RIR 2–3</span>' +
                  '<span class="rir-desc">Moderado / Forte <span class="rir-muted">(base de hipertrofia)</span></span>' +
                '</div>' +
                '<div class="student-rir-chip">' +
                  '<span class="rir-badge rir-badge-high">RIR 1–2</span>' +
                  '<span class="rir-desc">Intenso <span class="rir-muted">(próximo da falha técnica)</span></span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</details>' +
        '</div>' +
      '</header>' +

      '<main class="student-main">' +
        tabsHtml +
        progressHtml +
        '<div id="complete-banner-slot">' + completeBannerHtml + '</div>' +
        '<section class="student-exercises" aria-label="Lista de exercícios">' + cardsHtml + '</section>' +
      '</main>';

    bindStudentViewEvents(student, activeWorkout);
  }

  function bindStudentViewEvents(student, activeWorkout) {
    // Troca de aba de treino
    els.studentContent.querySelectorAll('[data-student-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.studentActiveWorkoutId = btn.getAttribute('data-student-tab');
        renderStudentView();
      });
    });

    // Cronômetro livre
    const freeTimerBtn = document.getElementById('btn-free-timer');
    if (freeTimerBtn) {
      freeTimerBtn.addEventListener('click', function () {
        startRestTimer(60, 'Cronômetro livre');
      });
    }

    // Resetar progresso do dia
    const resetBtn = document.getElementById('btn-reset-progress');
    if (resetBtn && activeWorkout) {
      resetBtn.addEventListener('click', function () {
        Store.clearWorkoutProgress(student.slug, activeWorkout.id);
        if (student.dailyProgress) {
          delete student.dailyProgress[activeWorkout.id + '_' + Store.todayISO()];
        }
        renderStudentView();
        showToast('Progresso de hoje resetado.');
      });
    }

    if (!activeWorkout) return;
    const exercises = activeWorkout.exercises || [];

    // Check de exercício concluído (atualiza em memória e DOM sem recriar inputs de carga!)
    els.studentContent.querySelectorAll('[data-s-check]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const exId = btn.getAttribute('data-s-check');
        const map = getMergedWorkoutProgress(student, activeWorkout.id);
        map[exId] = !map[exId];
        if (!map[exId]) delete map[exId];
        Store.saveWorkoutProgress(student.slug, activeWorkout.id, map);
        if (!student.dailyProgress) student.dailyProgress = {};
        student.dailyProgress[activeWorkout.id + '_' + Store.todayISO()] = map;

        const card = btn.closest('.s-exercise-card');
        if (card) {
          card.classList.toggle('done', Boolean(map[exId]));
        }
        btn.setAttribute('aria-pressed', map[exId] ? 'true' : 'false');
        updateStudentProgressUI(student, activeWorkout, map);
      });
    });

    // Campo "Meu Peso / Carga" com auto-save debounced + blur/Enter imediato
    els.studentContent.querySelectorAll('[data-s-weight]').forEach(function (input) {
      const exId = input.getAttribute('data-s-weight');
      const ex = exercises.find(function (item) { return item.id === exId; });
      if (!ex) return;

      input.addEventListener('input', function () {
        const val = input.value;
        ex.studentWeight = val;
        setWeightStatusUI(ex.id, 'saving', 'Salvando...');
        if (state.weightTimers[ex.id]) {
          clearTimeout(state.weightTimers[ex.id]);
        }
        state.weightTimers[ex.id] = setTimeout(function () {
          state.weightTimers[ex.id] = null;
          commitStudentWeight(student.slug, ex, input.value);
        }, 450);
      });

      input.addEventListener('blur', function () {
        if (state.weightTimers[ex.id]) {
          clearTimeout(state.weightTimers[ex.id]);
          state.weightTimers[ex.id] = null;
        }
        const trimmed = String(input.value || '').trim();
        if (state.lastSavedWeight[ex.id] !== trimmed) {
          commitStudentWeight(student.slug, ex, input.value);
        } else if (trimmed) {
          setWeightStatusUI(ex.id, 'saved', 'Salvo ✓' + (ex.studentWeightUpdatedAt ? ' · ' + formatShortDateBR(ex.studentWeightUpdatedAt) : ''));
        } else {
          setWeightStatusUI(ex.id, '', 'Salva automaticamente');
        }
      });

      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          input.blur();
        }
      });
    });

    // Botões de histórico de cargas
    els.studentContent.querySelectorAll('[data-s-history]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const exId = btn.getAttribute('data-s-history');
        const ex = exercises.find(function (item) { return item.id === exId; });
        if (ex) openWeightHistoryModal(ex);
      });
    });

    // Botão de iniciar cronômetro do exercício
    els.studentContent.querySelectorAll('[data-s-timer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const exId = btn.getAttribute('data-s-timer');
        const sec = Number(btn.getAttribute('data-rest-sec')) || 60;
        const ex = exercises.find(function (item) { return item.id === exId; });
        startRestTimer(sec, ex ? ex.name : 'Descanso');
      });
    });

    // Botão de ver vídeo do exercício
    els.studentContent.querySelectorAll('[data-s-video]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const exId = btn.getAttribute('data-s-video');
        const ex = exercises.find(function (item) { return item.id === exId; });
        if (ex) openVideoModal(ex);
      });
    });
  }

  function updateStudentProgressUI(student, activeWorkout, progressMap) {
    const exercises = activeWorkout.exercises || [];
    const totalCount = exercises.length;
    const doneCount = exercises.filter(function (ex) { return Boolean(progressMap[ex.id]); }).length;
    const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    const countEl = document.getElementById('student-progress-count');
    const fillEl = document.getElementById('student-progress-fill');
    const bannerSlot = document.getElementById('complete-banner-slot');
    const actionsWrap = els.studentContent.querySelector('.progress-head-actions');

    if (countEl) {
      countEl.textContent = doneCount + ' de ' + totalCount + ' exercícios concluídos (' + pct + '%)';
    }
    if (fillEl) {
      fillEl.style.width = pct + '%';
    }
    if (bannerSlot) {
      if (totalCount > 0 && doneCount === totalCount) {
        bannerSlot.innerHTML =
          '<div class="workout-complete-banner">' +
            '<div>' +
              '<div style="font-weight:800;font-size:1.05rem;">🏆 Treino concluído!</div>' +
              '<div style="font-size:0.86rem;opacity:0.95;">Excelente trabalho hoje, ' + escapeHtml(student.name) + '! Todos os ' + totalCount + ' exercícios finalizados.</div>' +
            '</div>' +
          '</div>';
      } else {
        bannerSlot.innerHTML = '';
      }
    }
    if (actionsWrap) {
      const existingReset = document.getElementById('btn-reset-progress');
      if (doneCount > 0 && !existingReset) {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.id = 'btn-reset-progress';
        resetBtn.className = 'btn btn-outline btn-sm';
        resetBtn.textContent = 'Resetar hoje';
        resetBtn.addEventListener('click', function () {
          Store.clearWorkoutProgress(student.slug, activeWorkout.id);
          if (student.dailyProgress) {
            delete student.dailyProgress[activeWorkout.id + '_' + Store.todayISO()];
          }
          renderStudentView();
          showToast('Progresso de hoje resetado.');
        });
        actionsWrap.appendChild(resetBtn);
      } else if (doneCount === 0 && existingReset) {
        existingReset.remove();
      }
    }
  }

  function setWeightStatusUI(exId, mode, text) {
    const statusEl = document.getElementById('w-status-' + exId);
    if (!statusEl) return;
    statusEl.classList.remove('saving', 'saved');
    if (mode === 'saving') statusEl.classList.add('saving');
    if (mode === 'saved') statusEl.classList.add('saved');
    statusEl.textContent = text;
  }

  async function commitStudentWeight(slug, ex, rawValue, options) {
    const trimmed = String(rawValue == null ? '' : rawValue).trim();
    const seq = (state.weightSaveSeq[ex.id] || 0) + 1;
    state.weightSaveSeq[ex.id] = seq;

    setWeightStatusUI(ex.id, 'saving', 'Salvando...');
    const promise = Store.saveStudentWeight(slug, ex.id, trimmed, options);
    state.pendingWeightPromises.push(promise);

    try {
      const res = await promise;
      // Ignora resposta antiga caso o aluno já tenha digitado um novo valor
      if (state.weightSaveSeq[ex.id] !== seq) return;

      if (res && res.ok) {
        ex.studentWeight = res.weight;
        ex.studentWeightUpdatedAt = res.updatedAt;
        ex.weightHistory = Array.isArray(res.history) ? res.history : ex.weightHistory;
        state.lastSavedWeight[ex.id] = res.weight;

        if (res.weight) {
          setWeightStatusUI(ex.id, 'saved', 'Salvo ✓ · ' + formatShortDateBR(res.updatedAt));
        } else {
          setWeightStatusUI(ex.id, 'saved', 'Salvo ✓');
        }

        const histWrap = document.getElementById('w-hist-wrap-' + ex.id);
        if (histWrap) {
          const count = (ex.weightHistory || []).length;
          if (count > 0) {
            histWrap.innerHTML = '<button type="button" class="s-weight-history-btn" data-s-history="' + escapeHtml(ex.id) + '">Histórico (' + count + ')</button>';
            const btn = histWrap.querySelector('button');
            if (btn) {
              btn.addEventListener('click', function () {
                openWeightHistoryModal(ex);
              });
            }
          } else {
            histWrap.innerHTML = '';
          }
        }
      } else {
        setWeightStatusUI(ex.id, '', 'Erro ao salvar');
      }
    } finally {
      state.pendingWeightPromises = state.pendingWeightPromises.filter(function (p) { return p !== promise; });
    }
  }

  async function flushPendingStudentWeights(keepalive) {
    if (!state.studentData || !state.studentData.student) return;
    const student = state.studentData.student;
    const inputs = els.studentContent ? els.studentContent.querySelectorAll('[data-s-weight]') : [];
    const workouts = student.workouts || [];
    const activeWk = workouts.find(function (w) { return w.id === state.studentActiveWorkoutId; });
    const exercises = activeWk ? (activeWk.exercises || []) : [];

    inputs.forEach(function (input) {
      const exId = input.getAttribute('data-s-weight');
      if (state.weightTimers[exId]) {
        clearTimeout(state.weightTimers[exId]);
        state.weightTimers[exId] = null;
      }
      const ex = exercises.find(function (item) { return item.id === exId; });
      if (!ex) return;
      const trimmed = String(input.value || '').trim();
      if (state.lastSavedWeight[ex.id] !== trimmed) {
        commitStudentWeight(student.slug, ex, input.value, { keepalive: Boolean(keepalive) });
      }
    });

    if (state.pendingWeightPromises.length) {
      try {
        await Promise.all(state.pendingWeightPromises.slice());
      } catch (e) {
        // ignora
      }
    }
  }

  /* ==========================================================================
     CRONÔMETRO DE DESCANSO FLUTUANTE + WEB AUDIO API
     ========================================================================== */

  function unlockAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!state.audioCtx || state.audioCtx.state === 'closed') {
        state.audioCtx = new AudioCtx();
      }
      if (state.audioCtx.state === 'suspended' && typeof state.audioCtx.resume === 'function') {
        state.audioCtx.resume().catch(function () {});
      }
      return state.audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playRestBeep() {
    try {
      const ctx = unlockAudioContext();
      if (!ctx) return;
      const schedule = function () {
        const now = ctx.currentTime;
        const beep = function (startOffset, freq, dur) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + startOffset);
          gain.gain.setValueAtTime(0.001, now + startOffset);
          gain.gain.exponentialRampToValueAtTime(0.22, now + startOffset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + dur + 0.02);
        };
        beep(0, 880, 0.16);
        beep(0.22, 1174, 0.24);
      };
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().then(schedule).catch(function () {});
      } else {
        schedule();
      }
    } catch (e) {
      // ignora se áudio bloqueado
    }
  }

  function clearTimerInterval() {
    if (state.timer.intervalId) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }
  }

  function startRestTimer(seconds, exerciseName) {
    unlockAudioContext();
    clearTimerInterval();
    const sec = Math.max(5, Math.floor(Number(seconds) || 60));
    state.timer.active = true;
    state.timer.running = true;
    state.timer.finished = false;
    state.timer.exerciseName = exerciseName || 'Descanso';
    state.timer.defaultSeconds = sec;
    state.timer.totalSeconds = sec;
    state.timer.remainingSeconds = sec;

    renderRestTimerDock();
    resumeRestTimerTick();
  }

  function resumeRestTimerTick() {
    clearTimerInterval();
    if (!state.timer.active || !state.timer.running) return;
    state.timer.intervalId = setInterval(function () {
      if (state.timer.remainingSeconds <= 1) {
        state.timer.remainingSeconds = 0;
        state.timer.running = false;
        state.timer.finished = true;
        clearTimerInterval();
        playRestBeep();
        try {
          if (navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
          }
        } catch (e) {
          // ignora
        }
        renderRestTimerDock();
        return;
      }
      state.timer.remainingSeconds--;
      updateRestTimerNumbers();
    }, 1000);
  }

  function stopRestTimer(shouldRender) {
    clearTimerInterval();
    state.timer.active = false;
    state.timer.running = false;
    state.timer.finished = false;
    if (shouldRender !== false && els.restTimerDock) {
      els.restTimerDock.classList.add('hidden');
      els.restTimerDock.innerHTML = '';
    }
  }

  function updateRestTimerNumbers() {
    const readout = document.getElementById('timer-readout-val');
    const bar = document.getElementById('timer-progress-fill');
    if (readout) {
      readout.textContent = formatClock(state.timer.remainingSeconds);
    }
    if (bar) {
      const pct = state.timer.totalSeconds > 0
        ? Math.max(0, Math.min(100, (state.timer.remainingSeconds / state.timer.totalSeconds) * 100))
        : 0;
      bar.style.width = pct + '%';
    }
  }

  function renderRestTimerDock() {
    if (!els.restTimerDock) return;
    if (!state.timer.active) {
      els.restTimerDock.classList.add('hidden');
      els.restTimerDock.innerHTML = '';
      return;
    }

    const t = state.timer;
    const pct = t.finished
      ? 100
      : (t.totalSeconds > 0 ? Math.max(0, Math.min(100, (t.remainingSeconds / t.totalSeconds) * 100)) : 0);

    els.restTimerDock.classList.remove('hidden');
    els.restTimerDock.classList.toggle('finished', t.finished);

    const statusLabel = t.finished
      ? 'Descanso finalizado! Próxima série!'
      : (t.running ? 'Contando descanso...' : 'Pausado');

    els.restTimerDock.innerHTML =
      '<div class="timer-top-row">' +
        '<div class="timer-info">' +
          '<div class="timer-ex-name">⏱ ' + escapeHtml(t.exerciseName) + '</div>' +
          '<div class="timer-readout" id="timer-readout-val">' + formatClock(t.remainingSeconds) + '</div>' +
          '<div class="timer-label">' + escapeHtml(statusLabel) + '</div>' +
        '</div>' +
        '<div class="timer-controls">' +
          '<button type="button" class="timer-btn" id="tm-minus">-15s</button>' +
          '<button type="button" class="timer-btn" id="tm-plus">+15s</button>' +
          '<button type="button" class="timer-btn" id="tm-toggle">' + (t.running ? 'Pausar' : (t.finished ? 'Repetir' : 'Retomar')) + '</button>' +
          '<button type="button" class="timer-btn" id="tm-reset" title="Reiniciar para ' + formatRest(t.defaultSeconds) + '">↺</button>' +
          '<button type="button" class="timer-btn" id="tm-close" aria-label="Fechar cronômetro">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="timer-progress-track">' +
        '<div class="timer-progress-fill" id="timer-progress-fill" style="width:' + pct + '%;"></div>' +
      '</div>';

    document.getElementById('tm-minus').addEventListener('click', function () {
      if (t.finished) return;
      t.remainingSeconds = Math.max(0, t.remainingSeconds - 15);
      if (t.remainingSeconds === 0) {
        t.running = false;
        t.finished = true;
        clearTimerInterval();
        playRestBeep();
        renderRestTimerDock();
      } else {
        updateRestTimerNumbers();
      }
    });

    document.getElementById('tm-plus').addEventListener('click', function () {
      t.remainingSeconds += 15;
      if (t.remainingSeconds > t.totalSeconds) {
        t.totalSeconds = t.remainingSeconds;
      }
      if (t.finished) {
        t.finished = false;
        t.running = true;
        renderRestTimerDock();
        resumeRestTimerTick();
      } else {
        updateRestTimerNumbers();
      }
    });

    document.getElementById('tm-toggle').addEventListener('click', function () {
      if (t.finished) {
        startRestTimer(t.defaultSeconds, t.exerciseName);
        return;
      }
      t.running = !t.running;
      if (t.running) {
        resumeRestTimerTick();
      } else {
        clearTimerInterval();
      }
      renderRestTimerDock();
    });

    document.getElementById('tm-reset').addEventListener('click', function () {
      startRestTimer(t.defaultSeconds, t.exerciseName);
    });

    document.getElementById('tm-close').addEventListener('click', function () {
      stopRestTimer(true);
    });
  }

  /* ==========================================================================
     SISTEMA DE MODAIS
     ========================================================================== */

  function closeModal() {
    if (state.modalEscHandler) {
      document.removeEventListener('keydown', state.modalEscHandler);
      state.modalEscHandler = null;
    }
    if (els.modalRoot) {
      els.modalRoot.innerHTML = '';
    }
  }

  function openModal(options) {
    closeModal();
    const opts = options || {};
    const sizeClass = opts.large ? ' modal-lg' : '';

    els.modalRoot.innerHTML =
      '<div class="modal-backdrop" id="active-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
        '<div class="modal' + sizeClass + '">' +
          '<div class="modal-header">' +
            '<h2 id="modal-title">' + escapeHtml(opts.title || '') + '</h2>' +
            '<button type="button" class="btn btn-ghost btn-sm btn-icon" id="modal-close-btn" aria-label="Fechar">✕</button>' +
          '</div>' +
          '<div class="modal-body" id="modal-body-slot">' + (opts.bodyHtml || '') + '</div>' +
          (opts.footerHtml ? '<div class="modal-footer" id="modal-footer-slot">' + opts.footerHtml + '</div>' : '') +
        '</div>' +
      '</div>';

    const backdrop = document.getElementById('active-modal-backdrop');
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal();
    });
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);

    state.modalEscHandler = function (e) {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', state.modalEscHandler);
  }

  /* ---- Modal: Novo Aluno ---- */
  function openNewStudentModal() {
    openModal({
      title: 'Novo Aluno',
      bodyHtml:
        '<form id="new-student-form" style="display:flex;flex-direction:column;gap:12px;">' +
          '<div>' +
            '<label class="field-label" for="ns-name">Nome completo ou apelido *</label>' +
            '<input id="ns-name" class="input" type="text" placeholder="Ex: Lucas Silva" required>' +
          '</div>' +
          '<div class="form-grid">' +
            '<div>' +
              '<label class="field-label" for="ns-goal">Objetivo</label>' +
              '<input id="ns-goal" class="input" type="text" placeholder="Ex: Hipertrofia">' +
            '</div>' +
            '<div>' +
              '<label class="field-label" for="ns-freq">Frequência</label>' +
              '<input id="ns-freq" class="input" type="text" placeholder="Ex: 3x por semana">' +
            '</div>' +
          '</div>' +
          '<label class="checkbox-row">' +
            '<input id="ns-starter" type="checkbox" checked>' +
            '<span>Criar com "Treino A" inicial pronto para editar</span>' +
          '</label>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-outline" id="ns-cancel">Cancelar</button>' +
        '<button type="submit" form="new-student-form" class="btn btn-primary">Criar Aluno e Abrir Ficha</button>'
    });

    const nameInput = document.getElementById('ns-name');
    if (nameInput) nameInput.focus();
    document.getElementById('ns-cancel').addEventListener('click', closeModal);

    document.getElementById('new-student-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const name = (nameInput.value || '').trim();
      if (!name) return;

      const starter = document.getElementById('ns-starter').checked;
      const newStu = {
        id: Store.uid('stu'),
        slug: Store.uniqueSlug(state.db, name),
        name: name,
        goal: (document.getElementById('ns-goal').value || '').trim(),
        frequency: (document.getElementById('ns-freq').value || '').trim(),
        notes: '',
        updatedAt: Store.todayISO(),
        workouts: starter
          ? [{ id: Store.uid('w'), label: 'Treino A', focus: 'Geral', exercises: [] }]
          : []
      };

      state.db.students.unshift(newStu);
      Store.syncDB(state.db);
      closeModal();
      state.activeStudentId = newStu.id;
      state.activeWorkoutId = newStu.workouts[0] ? newStu.workouts[0].id : null;
      state.trainerPage = 'editor';
      renderStudentEditor();
      showToast('Aluno "' + name + '" criado!');
    });
  }

  /* ---- Modal: Demonstração de Vídeo do Exercício ---- */
  function openVideoModal(ex) {
    const safeUrl = sanitizeUrl(ex && ex.videoUrl);
    if (!safeUrl) {
      showToast('Link de vídeo inválido ou vazio.');
      return;
    }

    const info = Catalog.classifyVideoUrl(safeUrl);
    const exName = (ex && ex.name) || 'Demonstração do Exercício';
    const safeDir = sanitizeUrl(Catalog.DIRECTORY_PT) || 'https://musclewiki.com/pt-br/directory';

    if (info.type === 'musclewiki') {
      const cat = info.catalogItem;
      const title = (cat && cat.name) || exName;
      const enName = (cat && cat.enName) || '';
      const muscle = (cat && cat.muscle) || (ex && ex.muscle) || '';
      const equipment = (cat && cat.equipment) || '';
      const tip = (cat && cat.tip) || '';
      const trainerNote = (ex && ex.notes) || '';

      openModal({
        title: 'Demonstração · MuscleWiki',
        bodyHtml:
          '<div class="mw-demo-card">' +
            '<span class="mw-demo-eyebrow">🎬 Vídeo Verificado · MuscleWiki</span>' +
            '<h3 class="mw-demo-title">' + escapeHtml(title) + '</h3>' +
            (enName ? '<p class="mw-demo-en">' + escapeHtml(enName) + '</p>' : '') +
            '<div class="mw-demo-pills">' +
              (muscle ? '<span class="hero-pill">💪 ' + escapeHtml(muscle) + '</span>' : '') +
              (equipment ? '<span class="hero-pill">🏋️ ' + escapeHtml(equipment) + '</span>' : '') +
              (ex && ex.rest ? '<span class="hero-pill">⏱ Descanso: ' + escapeHtml(formatRest(ex.rest)) + '</span>' : '') +
            '</div>' +
            (tip
              ? '<div class="mw-tip-box"><strong>Guia de Execução</strong>' + escapeHtml(tip) + '</div>'
              : '') +
            (trainerNote
              ? '<div class="mw-trainer-note-box"><strong>Observação do Personal</strong>' + escapeHtml(trainerNote) + '</div>'
              : '') +
            '<div class="mw-demo-cta">' +
              '<a class="btn btn-primary" href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">Abrir vídeo no MuscleWiki ↗</a>' +
            '</div>' +
          '</div>' +
          '<p class="helper-text" style="text-align:center;">O vídeo abre diretamente na página oficial do MuscleWiki em uma nova aba para reprodução em alta definição.</p>',
        footerHtml:
          '<a class="btn btn-ghost btn-sm" href="' + escapeHtml(safeDir) + '" target="_blank" rel="noopener noreferrer">Diretório MuscleWiki ↗</a>' +
          '<button type="button" class="btn btn-outline btn-sm" id="vid-close">Fechar</button>'
      });
    } else if (info.type === 'youtube' || info.type === 'vimeo') {
      const safeEmbed = sanitizeUrl(info.embedUrl);
      openModal({
        title: exName,
        large: true,
        bodyHtml:
          '<div class="video-embed-wrap">' +
            '<iframe src="' + escapeHtml(safeEmbed) + '" title="' + escapeHtml(exName) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
          '</div>' +
          (ex && ex.notes ? '<div class="s-exercise-notes"><strong>Dica do Personal:</strong> ' + escapeHtml(ex.notes) + '</div>' : ''),
        footerHtml:
          '<a class="btn btn-outline btn-sm" href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">Abrir em nova aba ↗</a>' +
          '<button type="button" class="btn btn-dark btn-sm" id="vid-close">Fechar</button>'
      });
    } else if (info.type === 'mp4') {
      openModal({
        title: exName,
        large: true,
        bodyHtml:
          '<div class="video-embed-wrap">' +
            '<video controls playsinline loop src="' + escapeHtml(safeUrl) + '"></video>' +
          '</div>' +
          (ex && ex.notes ? '<div class="s-exercise-notes"><strong>Dica do Personal:</strong> ' + escapeHtml(ex.notes) + '</div>' : ''),
        footerHtml:
          '<button type="button" class="btn btn-dark btn-sm" id="vid-close">Fechar</button>'
      });
    } else {
      openModal({
        title: exName,
        bodyHtml:
          '<div class="mw-demo-card">' +
            '<span class="mw-demo-eyebrow">▶ Vídeo de Referência</span>' +
            '<h3 class="mw-demo-title">' + escapeHtml(exName) + '</h3>' +
            (ex && ex.notes ? '<div class="mw-trainer-note-box"><strong>Observação do Personal</strong>' + escapeHtml(ex.notes) + '</div>' : '') +
            '<div class="mw-demo-cta">' +
              '<a class="btn btn-primary" href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">Abrir vídeo em nova aba ↗</a>' +
            '</div>' +
          '</div>',
        footerHtml:
          '<button type="button" class="btn btn-outline btn-sm" id="vid-close">Fechar</button>'
      });
    }

    const closeBtn = document.getElementById('vid-close');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
  }

  /* ---- Modal: Catálogo Verificado do MuscleWiki ---- */
  function openMuscleWikiPickerModal(config) {
    const mode = config.mode || 'add'; // 'add' | 'attach'
    const onSelect = config.onSelect;
    const safeDir = sanitizeUrl(Catalog.DIRECTORY_PT) || 'https://musclewiki.com/pt-br/directory';

    const filters = [
      { id: 'all', label: 'Todos' },
      { id: 'peito', label: 'Peito' },
      { id: 'costas', label: 'Costas' },
      { id: 'ombro', label: 'Ombros' },
      { id: 'biceps', label: 'Bíceps' },
      { id: 'triceps', label: 'Tríceps' },
      { id: 'pernas', label: 'Pernas / Glúteos' },
      { id: 'core', label: 'Core' }
    ];

    let activeFilter = 'all';
    let searchTerm = config.initialQuery || '';

    openModal({
      title: mode === 'add' ? 'Adicionar Exercício do MuscleWiki' : 'Escolher Vídeo no Catálogo MuscleWiki',
      large: true,
      bodyHtml:
        '<div class="search-box" style="max-width:none;">' +
          '<span class="search-icon" aria-hidden="true">🔍</span>' +
          '<input id="mw-search-input" class="input" type="search" placeholder="Buscar por nome em português, inglês, músculo ou equipamento..." value="' + escapeHtml(searchTerm) + '">' +
        '</div>' +
        '<div class="mw-filter-pills" id="mw-filter-pills">' +
          filters.map(function (f) {
            return '<button type="button" class="mw-filter-pill ' + (f.id === activeFilter ? 'active' : '') + '" data-mw-filter="' + f.id + '">' + escapeHtml(f.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="mw-catalog-list" id="mw-catalog-list"></div>',
      footerHtml:
        '<a class="btn btn-outline btn-sm" href="' + escapeHtml(safeDir) + '" target="_blank" rel="noopener noreferrer" style="margin-right:auto;">Explorar diretório completo no MuscleWiki ↗</a>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="mw-picker-close">Fechar</button>'
    });

    const matchesFilter = function (item, filterId) {
      if (filterId === 'all') return true;
      const m = String(item.muscle || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (filterId === 'peito') return m.includes('peito');
      if (filterId === 'costas') return m.includes('costas') || m.includes('dorsai');
      if (filterId === 'ombro') return m.includes('ombro');
      if (filterId === 'biceps') return m.includes('biceps');
      if (filterId === 'triceps') return m.includes('triceps');
      if (filterId === 'pernas') return m.includes('quadriceps') || m.includes('gluteo') || m.includes('posterior') || m.includes('panturrilha');
      if (filterId === 'core') return m.includes('core') || m.includes('abdomen');
      return true;
    };

    const renderList = function () {
      const listEl = document.getElementById('mw-catalog-list');
      if (!listEl) return;
      const q = String(searchTerm || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

      const filtered = (Catalog.CATALOG || []).filter(function (item) {
        if (!matchesFilter(item, activeFilter)) return false;
        if (!q) return true;
        const hay = (item.name + ' ' + item.enName + ' ' + item.muscle + ' ' + item.equipment)
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        return hay.includes(q);
      });

      if (!filtered.length) {
        listEl.innerHTML =
          '<div class="empty-state" style="padding:26px 16px;">' +
            '<h3>Nenhum exercício encontrado no catálogo rápido</h3>' +
            '<p>Você pode abrir o diretório completo do MuscleWiki abaixo e colar qualquer link diretamente no exercício.</p>' +
          '</div>';
        return;
      }

      listEl.innerHTML = filtered.map(function (item, idx) {
        return (
          '<div class="mw-catalog-item">' +
            '<div class="mw-catalog-item-info">' +
              '<div>' +
                '<span class="mw-catalog-item-title">' + escapeHtml(item.name) + '</span>' +
                '<span class="mw-catalog-item-en">(' + escapeHtml(item.enName) + ')</span>' +
              '</div>' +
              '<div class="mw-catalog-item-meta">' +
                '<span class="badge badge-green">' + escapeHtml(item.muscle) + '</span>' +
                '<span class="badge badge-slate">' + escapeHtml(item.equipment) + '</span>' +
                '<span class="badge badge-slate">⏱ ' + escapeHtml(formatRest(item.defaultRest || 60)) + '</span>' +
              '</div>' +
              (item.tip ? '<div class="mw-catalog-item-tip">' + escapeHtml(item.tip) + '</div>' : '') +
            '</div>' +
            '<div style="display:flex;gap:6px;align-items:center;">' +
              '<a class="btn btn-outline btn-sm" href="' + escapeHtml(sanitizeUrl(item.url)) + '" target="_blank" rel="noopener noreferrer" title="Abrir no MuscleWiki">↗</a>' +
              '<button type="button" class="btn btn-primary btn-sm" data-mw-pick="' + idx + '">' + (mode === 'add' ? '+ Adicionar' : 'Usar vídeo') + '</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      listEl.querySelectorAll('[data-mw-pick]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const i = Number(btn.getAttribute('data-mw-pick'));
          if (filtered[i] && typeof onSelect === 'function') {
            onSelect(filtered[i]);
          }
        });
      });
    };

    const searchInput = document.getElementById('mw-search-input');
    searchInput.addEventListener('input', function () {
      searchTerm = searchInput.value;
      renderList();
    });
    searchInput.focus();

    document.querySelectorAll('[data-mw-filter]').forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeFilter = pill.getAttribute('data-mw-filter');
        document.querySelectorAll('[data-mw-filter]').forEach(function (p) {
          p.classList.toggle('active', p.getAttribute('data-mw-filter') === activeFilter);
        });
        renderList();
      });
    });

    document.getElementById('mw-picker-close').addEventListener('click', closeModal);
    renderList();
  }

  /* ---- Modal: Histórico de Cargas do Exercício ---- */
  function openWeightHistoryModal(ex) {
    const history = Array.isArray(ex.weightHistory) ? ex.weightHistory.slice().reverse() : [];

    const rowsHtml = history.length
      ? history.map(function (entry) {
          return (
            '<div class="history-item">' +
              '<span class="history-weight">🏋️ ' + escapeHtml(entry.weight) + '</span>' +
              '<span class="history-date">' + escapeHtml(formatDateBR(entry.date)) + '</span>' +
            '</div>'
          );
        }).join('')
      : '<div class="empty-state" style="padding:24px;"><h3>Sem histórico registrado ainda</h3><p>As cargas salvas pelo aluno aparecem aqui em ordem cronológica.</p></div>';

    openModal({
      title: 'Histórico de Cargas',
      bodyHtml:
        '<div>' +
          '<div style="font-weight:800;font-size:1.05rem;">' + escapeHtml(ex.name || 'Exercício') + '</div>' +
          '<div class="helper-text" style="margin-top:2px;">' +
            (ex.load ? 'Carga sugerida pelo personal: <strong>' + escapeHtml(ex.load) + '</strong>' : '') +
            (ex.studentWeight ? (ex.load ? ' · ' : '') + 'Última anotação: <strong>' + escapeHtml(ex.studentWeight) + '</strong>' : '') +
          '</div>' +
        '</div>' +
        '<div class="history-list">' + rowsHtml + '</div>',
      footerHtml: '<button type="button" class="btn btn-dark btn-sm" id="hist-close">Fechar</button>'
    });

    document.getElementById('hist-close').addEventListener('click', closeModal);
  }

  /* ---- Modal: Importar do Excel / CSV ---- */
  function openImportExcelModal(student, workout) {
    let parsedExercises = [];

    openModal({
      title: 'Importar Exercícios do Excel / CSV',
      large: true,
      bodyHtml:
        '<p class="helper-text">Copie as linhas da sua planilha (Excel ou Google Sheets) e cole abaixo, ou selecione um arquivo <code>.csv</code>. Ordem das colunas: <strong>Exercício | Séries | Repetições | Carga | Descanso (s) | Observações | Grupo Muscular</strong>.</p>' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<label class="btn btn-outline btn-sm" style="cursor:pointer;">' +
            '📂 Carregar arquivo .CSV' +
            '<input id="imp-file" type="file" accept=".csv,.tsv,.txt" style="display:none;">' +
          '</label>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="imp-example">Inserir exemplo</button>' +
        '</div>' +
        '<textarea id="imp-text" class="textarea" style="min-height:110px;font-family:ui-monospace,monospace;font-size:0.84rem;" placeholder="Supino Reto com Barra\t4\t8-10\t30 kg\t90\tDescer controlado\tPeito"></textarea>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
          '<label class="checkbox-row"><input id="imp-auto-mw" type="checkbox" checked><span>Vincular vídeos do MuscleWiki automaticamente quando encontrados</span></label>' +
          '<label class="checkbox-row"><input id="imp-replace" type="checkbox"><span>Substituir os exercícios atuais de "' + escapeHtml(workout.label) + '"</span></label>' +
        '</div>' +
        '<div id="imp-preview-area"></div>',
      footerHtml:
        '<button type="button" class="btn btn-outline" id="imp-cancel">Cancelar</button>' +
        '<button type="button" class="btn btn-primary" id="imp-confirm" disabled>Importar 0 exercícios</button>'
    });

    const textEl = document.getElementById('imp-text');
    const fileEl = document.getElementById('imp-file');
    const autoMwEl = document.getElementById('imp-auto-mw');
    const replaceEl = document.getElementById('imp-replace');
    const previewEl = document.getElementById('imp-preview-area');
    const confirmBtn = document.getElementById('imp-confirm');

    const updatePreview = function () {
      parsedExercises = Store.parseSpreadsheetText(textEl.value || '');
      const autoMw = autoMwEl.checked;

      if (autoMw) {
        parsedExercises.forEach(function (ex) {
          const match = Catalog.findMatchByName(ex.name);
          if (match) {
            ex.videoUrl = match.url;
            if (!ex.muscle) ex.muscle = match.muscle;
          }
        });
      }

      confirmBtn.disabled = parsedExercises.length === 0;
      confirmBtn.textContent = 'Importar ' + parsedExercises.length + (parsedExercises.length === 1 ? ' exercício' : ' exercícios');

      if (!parsedExercises.length) {
        previewEl.innerHTML = '';
        return;
      }

      const rows = parsedExercises.map(function (ex) {
        return (
          '<tr>' +
            '<td><strong>' + escapeHtml(ex.name) + '</strong></td>' +
            '<td>' + escapeHtml(ex.sets) + ' × ' + escapeHtml(ex.reps) + '</td>' +
            '<td>' + escapeHtml(ex.load || '—') + '</td>' +
            '<td>' + escapeHtml(formatRest(ex.rest)) + '</td>' +
            '<td>' + (ex.videoUrl ? '<span class="badge badge-green">MuscleWiki ✓</span>' : '—') + '</td>' +
          '</tr>'
        );
      }).join('');

      previewEl.innerHTML =
        '<div class="field-label">Prévia (' + parsedExercises.length + ' encontrados)</div>' +
        '<div class="import-preview-wrap">' +
          '<table class="import-preview-table">' +
            '<thead><tr><th>Exercício</th><th>Séries × Reps</th><th>Carga</th><th>Descanso</th><th>Vídeo</th></tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>';
    };

    textEl.addEventListener('input', updatePreview);
    autoMwEl.addEventListener('change', updatePreview);

    fileEl.addEventListener('change', function () {
      const file = fileEl.files && fileEl.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        const content = String(reader.result || '');
        // Se Excel brasileiro salvou em ANSI/Windows-1252, re-lê automaticamente
        if (content.indexOf('\uFFFD') !== -1) {
          const fallbackReader = new FileReader();
          fallbackReader.onload = function () {
            textEl.value = String(fallbackReader.result || '');
            updatePreview();
          };
          fallbackReader.readAsText(file, 'windows-1252');
          return;
        }
        textEl.value = content;
        updatePreview();
      };
      reader.readAsText(file, 'utf-8');
    });

    document.getElementById('imp-example').addEventListener('click', function () {
      textEl.value =
        'Exercício\tSéries\tRepetições\tCarga\tDescanso\tObservações\tGrupo\n' +
        'Supino Reto com Barra\t4\t8-10\t30 kg\t90\tDescida controlada\tPeito\n' +
        'Elevação Lateral com Halteres\t4\t12-15\t10 kg\t60\tCotovelos levemente flexionados\tOmbros\n' +
        'Tríceps Pulley com Corda\t3\t12\t25 kg\t60\tAbrir no final\tTríceps';
      updatePreview();
    });

    document.getElementById('imp-cancel').addEventListener('click', closeModal);
    confirmBtn.addEventListener('click', function () {
      if (!parsedExercises.length) return;
      if (replaceEl.checked) {
        workout.exercises = parsedExercises;
      } else {
        workout.exercises = (workout.exercises || []).concat(parsedExercises);
      }
      flushPendingSave();
      closeModal();
      renderStudentEditor();
      showToast(parsedExercises.length + ' exercícios importados!');
    });
  }

  /* ---- Modal: Configurações do Professor ---- */
  function openSettingsModal() {
    const t = state.db.trainer || {};
    openModal({
      title: 'Configurações do Personal',
      bodyHtml:
        '<form id="settings-form" style="display:flex;flex-direction:column;gap:12px;">' +
          '<div>' +
            '<label class="field-label" for="cfg-brand">Nome da Marca / Consultoria</label>' +
            '<input id="cfg-brand" class="input" type="text" value="' + escapeHtml(t.brandName || '') + '" placeholder="Ex: Personal Treinos">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="cfg-trainer">Nome do Professor</label>' +
            '<input id="cfg-trainer" class="input" type="text" value="' + escapeHtml(t.trainerName || '') + '" placeholder="Ex: Prof. Carlos">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="cfg-wa">WhatsApp do Personal (opcional)</label>' +
            '<input id="cfg-wa" class="input" type="tel" value="' + escapeHtml(t.whatsapp || '') + '" placeholder="Ex: 11999998888 (com DDD)">' +
            '<p class="helper-text" style="margin-top:4px;">Quando preenchido, exibe o botão "Falar com o Personal" no topo da Área do Aluno.</p>' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="cfg-pin">Alterar PIN do Professor</label>' +
            '<input id="cfg-pin" class="input" type="password" inputmode="numeric" value="" placeholder="Deixe vazio para manter o PIN atual" autocomplete="new-password">' +
            '<p class="helper-text" style="margin-top:4px;">A Área do Professor está sempre protegida por PIN. A Área do Aluno continua sem senha.</p>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-outline" id="cfg-cancel">Cancelar</button>' +
        '<button type="submit" form="settings-form" class="btn btn-primary">Salvar Configurações</button>'
    });

    document.getElementById('cfg-cancel').addEventListener('click', closeModal);
    document.getElementById('settings-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const newPin = (document.getElementById('cfg-pin').value || '').trim();
      const prevPinHash = (state.db.trainer && state.db.trainer.pinHash) || '';
      state.db.trainer = {
        brandName: (document.getElementById('cfg-brand').value || '').trim() || 'JHLab Treinos',
        trainerName: (document.getElementById('cfg-trainer').value || '').trim(),
        whatsapp: (document.getElementById('cfg-wa').value || '').trim(),
        pin: '',
        pinHash: newPin ? sha256Hex(PIN_SALT + newPin) : prevPinHash
      };
      markPinUnlocked();
      Store.syncDB(state.db);
      closeModal();
      renderTrainerTopbar();
      if (state.trainerPage === 'editor' && getActiveStudent()) {
        refreshShareBoxUI(getActiveStudent());
      }
      showToast(newPin ? 'Configurações e novo PIN salvos!' : 'Configurações salvas!');
    });
  }

  /* ---- Modal: Backup e Restauração ---- */
  function openBackupModal() {
    openModal({
      title: 'Backup e Restauração de Dados',
      bodyHtml:
        '<p class="helper-text">Faça o download completo de todos os alunos, treinos, links e cargas anotadas em um arquivo <code>.json</code> para guardar com segurança ou transferir para outro computador.</p>' +
        '<div style="display:flex;flex-direction:column;gap:12px;">' +
          '<button type="button" class="btn btn-primary" id="btn-download-backup">⬇ Baixar Backup Completo (.JSON)</button>' +
          '<div style="border-top:1px solid var(--border);padding-top:12px;">' +
            '<label class="field-label">Restaurar de um arquivo .JSON</label>' +
            '<label class="btn btn-outline" style="width:100%;cursor:pointer;">' +
              '⬆ Selecionar arquivo de backup (.json)' +
              '<input id="backup-restore-input" type="file" accept=".json,application/json" style="display:none;">' +
            '</label>' +
            '<p class="helper-text" style="margin-top:6px;">Atenção: restaurar substitui os dados atuais pelos dados do arquivo selecionado.</p>' +
          '</div>' +
        '</div>',
      footerHtml: '<button type="button" class="btn btn-ghost" id="bkp-close">Fechar</button>'
    });

    document.getElementById('bkp-close').addEventListener('click', closeModal);

    document.getElementById('btn-download-backup').addEventListener('click', function () {
      flushPendingSave();
      const json = JSON.stringify(state.db, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'treinopro-backup-' + Store.todayISO() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Backup baixado com sucesso!');
    });

    document.getElementById('backup-restore-input').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async function () {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          if (!parsed || !Array.isArray(parsed.students)) {
            showToast('Arquivo inválido: não contém lista de alunos.');
            return;
          }
          if (!window.confirm('Deseja restaurar ' + parsed.students.length + ' alunos deste backup? Os dados atuais serão substituídos.')) {
            e.target.value = '';
            return;
          }
          Store.saveDB(parsed);
          state.db = Store.loadDB();
          markPinUnlocked();
          await Store.syncDB(state.db);
          closeModal();
          state.trainerPage = 'dashboard';
          renderTrainerTopbar();
          renderTrainerDashboard();
          showToast('Backup restaurado com sucesso!');
        } catch (err) {
          e.target.value = '';
          showToast('Erro ao ler o arquivo JSON de backup.');
        }
      };
      reader.readAsText(file, 'utf-8');
    });
  }

  /* ---- Garante salvamento pendente ao sair da página ---- */
  window.addEventListener('pagehide', function () {
    if (state.mode === 'student') {
      flushPendingStudentWeights(true);
    } else if (state.mode === 'trainer' && state.saveTimer) {
      flushPendingSave();
    }
  });

  /* ---- Inicializa aplicação ---- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
