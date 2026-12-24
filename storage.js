/* ==========================================================================
   TreinoPro — Camada de Dados, Persistência Híbrida (Servidor + Local),
   Links Únicos, Cargas do Aluno e Importação
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'treinopro_db_v1';
  const PROGRESS_PREFIX = 'treinopro_prog_v1_';
  const WEIGHT_PREFIX = 'treinopro_weight_v1_';

  let serverOnline = false;
  let uidCounter = 0;

  function uid(prefix) {
    uidCounter = (uidCounter + 1) % 100000;
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4) + uidCounter.toString(36);
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function slugify(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'aluno';
  }

  function isServerOnline() {
    return serverOnline;
  }

  function isHttpOrigin() {
    try {
      return Boolean(
        global.location &&
        (global.location.protocol === 'http:' || global.location.protocol === 'https:')
      );
    } catch (e) {
      return false;
    }
  }

  function normalizeWeightHistory(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter(item => item && typeof item === 'object')
      .map(item => ({
        weight: String(item.weight || ''),
        date: String(item.date || '')
      }))
      .slice(-20);
  }

  function normalizeExercise(ex) {
    const base = ex || {};
    return {
      id: base.id || uid('ex'),
      name: String(base.name || ''),
      muscle: String(base.muscle || ''),
      sets: String(base.sets || ''),
      reps: String(base.reps || ''),
      load: String(base.load || ''),
      rest: Number(base.rest) || 0,
      notes: String(base.notes || ''),
      videoUrl: String(base.videoUrl || ''),
      studentWeight: String(base.studentWeight || ''),
      studentWeightUpdatedAt: String(base.studentWeightUpdatedAt || ''),
      weightHistory: normalizeWeightHistory(base.weightHistory)
    };
  }

  function normalizeStudent(student) {
    const base = student || {};
    const workouts = Array.isArray(base.workouts)
      ? base.workouts.map(wk => ({
          id: (wk && wk.id) || uid('w'),
          label: String((wk && wk.label) || 'Treino'),
          focus: String((wk && wk.focus) || ''),
          exercises: Array.isArray(wk && wk.exercises)
            ? wk.exercises.map(normalizeExercise)
            : []
        }))
      : [];

    const normalized = {
      id: base.id || uid('stu'),
      slug: base.slug || slugify(base.name || 'aluno'),
      name: String(base.name || 'Aluno'),
      goal: String(base.goal || ''),
      frequency: String(base.frequency || ''),
      notes: String(base.notes || ''),
      updatedAt: String(base.updatedAt || todayISO()),
      workouts
    };

    if (base.dailyProgress && typeof base.dailyProgress === 'object') {
      normalized.dailyProgress = base.dailyProgress;
    }

    return normalized;
  }

  function normalizeDB(db) {
    const safe = db && typeof db === 'object' ? db : {};
    const trainer = safe.trainer && typeof safe.trainer === 'object'
      ? {
          brandName: String(safe.trainer.brandName || 'Personal Treinos'),
          trainerName: String(safe.trainer.trainerName || 'Professor'),
          whatsapp: String(safe.trainer.whatsapp || ''),
          pin: String(safe.trainer.pin || '')
        }
      : { brandName: 'Personal Treinos', trainerName: 'Professor', whatsapp: '', pin: '' };

    const students = Array.isArray(safe.students)
      ? safe.students.filter(s => s && typeof s === 'object').map(normalizeStudent)
      : [];

    return { trainer, students };
  }

  function createSeedData() {
    const today = todayISO();
    return normalizeDB({
      trainer: {
        brandName: 'Personal Treinos',
        trainerName: 'Professor',
        whatsapp: '',
        pin: ''
      },
      students: [
        {
          id: 'stu_arthur',
          slug: 'arthur',
          name: 'Arthur',
          goal: 'Hipertrofia',
          frequency: '4x por semana',
          notes: 'Priorizar execução controlada (2s na descida). Aumentar carga apenas quando completar todas as repetições com boa postura.',
          updatedAt: today,
          workouts: [
            {
              id: 'w_art_a',
              label: 'Treino A',
              focus: 'Peito, Ombros e Tríceps',
              exercises: [
                {
                  id: 'ex_a1',
                  name: 'Supino Reto com Barra',
                  muscle: 'Peito',
                  sets: '4',
                  reps: '8-10',
                  load: '30 kg/lado',
                  rest: 90,
                  notes: 'Escápulas retraídas e pés firmes no chão.',
                  videoUrl: 'https://musclewiki.com/exercise/barbell-bench-press',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_a2',
                  name: 'Supino Inclinado com Halteres',
                  muscle: 'Peito Superior',
                  sets: '4',
                  reps: '10-12',
                  load: '22 kg',
                  rest: 75,
                  notes: 'Banco em 30 graus, alongar bem na descida.',
                  videoUrl: 'https://musclewiki.com/exercise/dumbbell-incline-bench-press',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_a3',
                  name: 'Crucifixo na Máquina (Peck Deck)',
                  muscle: 'Peito',
                  sets: '3',
                  reps: '12-15',
                  load: '45 kg',
                  rest: 60,
                  notes: 'Segurar 1 segundo na contração máxima.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-pec-fly',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_a4',
                  name: 'Elevação Lateral com Halteres',
                  muscle: 'Ombro Lateral',
                  sets: '4',
                  reps: '12-15',
                  load: '10 kg',
                  rest: 60,
                  notes: 'Cotovelos levemente flexionados, subir até a linha dos ombros.',
                  videoUrl: 'https://musclewiki.com/exercise/dumbbell-lateral-raise',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_a5',
                  name: 'Tríceps Pulley com Corda',
                  muscle: 'Tríceps',
                  sets: '4',
                  reps: '10-12',
                  load: '25 kg',
                  rest: 60,
                  notes: 'Abrir a corda no final do movimento sem balançar o tronco.',
                  videoUrl: 'https://musclewiki.com/exercise/cable-rope-pushdown',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                }
              ]
            },
            {
              id: 'w_art_b',
              label: 'Treino B',
              focus: 'Costas e Bíceps',
              exercises: [
                {
                  id: 'ex_b1',
                  name: 'Puxada Frontal Aberta',
                  muscle: 'Costas',
                  sets: '4',
                  reps: '8-12',
                  load: '55 kg',
                  rest: 90,
                  notes: 'Puxar trazendo os cotovelos para baixo, peito aberto.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-pulldown',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_b2',
                  name: 'Remada Curvada com Barra',
                  muscle: 'Costas',
                  sets: '4',
                  reps: '8-10',
                  load: '25 kg/lado',
                  rest: 90,
                  notes: 'Coluna neutra e abdômen contraído.',
                  videoUrl: 'https://musclewiki.com/exercise/barbell-bent-over-row',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_b3',
                  name: 'Remada Baixa Triângulo',
                  muscle: 'Dorsais',
                  sets: '3',
                  reps: '12',
                  load: '50 kg',
                  rest: 75,
                  notes: 'Evitar jogar o tronco muito para trás.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-seated-cable-row',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_b4',
                  name: 'Rosca Direta Barra W',
                  muscle: 'Bíceps',
                  sets: '4',
                  reps: '10-12',
                  load: '12 kg/lado',
                  rest: 60,
                  notes: 'Cotovelos fixos ao lado do corpo.',
                  videoUrl: 'https://musclewiki.com/exercise/barbell-curl',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_b5',
                  name: 'Rosca Martelo com Halteres',
                  muscle: 'Bíceps / Antebraço',
                  sets: '3',
                  reps: '12',
                  load: '14 kg',
                  rest: 60,
                  notes: 'Execução alternada e controlada.',
                  videoUrl: 'https://musclewiki.com/exercise/dumbbell-hammer-curl',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                }
              ]
            },
            {
              id: 'w_art_c',
              label: 'Treino C',
              focus: 'Pernas Completo e Abdômen',
              exercises: [
                {
                  id: 'ex_c1',
                  name: 'Agachamento Livre',
                  muscle: 'Quadríceps / Glúteos',
                  sets: '4',
                  reps: '8-10',
                  load: '35 kg/lado',
                  rest: 120,
                  notes: 'Descer até quebrar a paralela mantendo joelhos alinhados.',
                  videoUrl: 'https://musclewiki.com/exercise/barbell-squat',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_c2',
                  name: 'Leg Press 45°',
                  muscle: 'Quadríceps',
                  sets: '4',
                  reps: '10-12',
                  load: '160 kg',
                  rest: 90,
                  notes: 'Não estender completamente os joelhos no topo.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-leg-press',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_c3',
                  name: 'Mesa Flexora',
                  muscle: 'Posterior de Coxa',
                  sets: '4',
                  reps: '12',
                  load: '40 kg',
                  rest: 75,
                  notes: 'Quadril colado no banco durante toda a execução.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-hamstring-curl',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_c4',
                  name: 'Panturrilha em Pé na Máquina',
                  muscle: 'Panturrilha',
                  sets: '4',
                  reps: '15-20',
                  load: '50 kg',
                  rest: 45,
                  notes: 'Pausa de 1s no alongamento e 1s no pico.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-standing-calf-raises',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_c5',
                  name: 'Prancha Isométrica',
                  muscle: 'Core',
                  sets: '3',
                  reps: '45s',
                  load: 'Peso corporal',
                  rest: 45,
                  notes: 'Manter quadril alinhado e glúteos contraídos.',
                  videoUrl: 'https://musclewiki.com/exercise/forearm-plank',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                }
              ]
            }
          ]
        },
        {
          id: 'stu_amanda',
          slug: 'amanda',
          name: 'Amanda',
          goal: 'Definição e Fortalecimento',
          frequency: '3x por semana',
          notes: 'Foco em amplitude de movimento e controle respiratório. Realizar 5 min de mobilidade de quadril antes dos treinos de inferiores.',
          updatedAt: today,
          workouts: [
            {
              id: 'w_ama_a',
              label: 'Treino A',
              focus: 'Inferiores (Glúteos e Posterior)',
              exercises: [
                {
                  id: 'ex_am1',
                  name: 'Elevação Pélvica com Barra',
                  muscle: 'Glúteos',
                  sets: '4',
                  reps: '10-12',
                  load: '40 kg',
                  rest: 90,
                  notes: 'Queixo próximo ao peito e pausa de 2s no topo.',
                  videoUrl: 'https://musclewiki.com/exercise/barbell-hip-thrust',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_am2',
                  name: 'Stiff com Halteres',
                  muscle: 'Posterior / Glúteos',
                  sets: '4',
                  reps: '10-12',
                  load: '16 kg',
                  rest: 75,
                  notes: 'Halteres rentes às pernas, coluna sempre alinhada.',
                  videoUrl: 'https://musclewiki.com/exercise/dumbbell-romanian-deadlift',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_am3',
                  name: 'Cadeira Abdutora',
                  muscle: 'Glúteo Médio',
                  sets: '4',
                  reps: '15',
                  load: '45 kg',
                  rest: 60,
                  notes: 'Tronco levemente inclinado à frente.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-hip-abduction',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_am4',
                  name: 'Cadeira Flexora',
                  muscle: 'Posterior de Coxa',
                  sets: '3',
                  reps: '12-15',
                  load: '35 kg',
                  rest: 60,
                  notes: 'Retorno lento em 3 segundos.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-seated-leg-curl',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                }
              ]
            },
            {
              id: 'w_ama_b',
              label: 'Treino B',
              focus: 'Superiores e Core',
              exercises: [
                {
                  id: 'ex_am5',
                  name: 'Puxada Frente Pegada Neutra',
                  muscle: 'Costas',
                  sets: '3',
                  reps: '12',
                  load: '30 kg',
                  rest: 60,
                  notes: 'Focar em fechar as escápulas.',
                  videoUrl: 'https://musclewiki.com/exercise/machine-pulldown',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_am6',
                  name: 'Remada Unilateral com Halter',
                  muscle: 'Costas',
                  sets: '3',
                  reps: '12 cada lado',
                  load: '12 kg',
                  rest: 60,
                  notes: 'Trazer o halter em direção ao quadril.',
                  videoUrl: 'https://musclewiki.com/exercise/dumbbell-row-unilateral',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_am7',
                  name: 'Desenvolvimento com Halteres Sentada',
                  muscle: 'Ombros',
                  sets: '3',
                  reps: '12',
                  load: '8 kg',
                  rest: 60,
                  notes: 'Não arquear a lombar.',
                  videoUrl: 'https://musclewiki.com/exercise/dumbbell-seated-overhead-press',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                },
                {
                  id: 'ex_am8',
                  name: 'Abdominal Infra no Solo',
                  muscle: 'Abdômen',
                  sets: '3',
                  reps: '15',
                  load: 'Peso corporal',
                  rest: 45,
                  notes: 'Manter a lombar apoiada no colchonete.',
                  videoUrl: 'https://musclewiki.com/pt-br/directory',
                  studentWeight: '',
                  studentWeightUpdatedAt: '',
                  weightHistory: []
                }
              ]
            }
          ]
        }
      ]
    });
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedData();
        saveDB(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.students)) {
        const seed = createSeedData();
        saveDB(seed);
        return seed;
      }
      return normalizeDB(parsed);
    } catch (e) {
      const seed = createSeedData();
      saveDB(seed);
      return seed;
    }
  }

  function saveDB(db) {
    try {
      const normalized = normalizeDB(db);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      return true;
    } catch (e) {
      console.error('Erro ao salvar no localStorage:', e);
      return false;
    }
  }

  /* ---- Camada Híbrida (Servidor Local / API REST) ---- */
  async function fetchWithTimeout(url, options, timeoutMs) {
    const ms = timeoutMs || 3500;
    if (typeof AbortController === 'undefined') {
      return fetch(url, options);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const opts = Object.assign({}, options || {}, { signal: ctrl.signal });
      return await fetch(url, opts);
    } finally {
      clearTimeout(timer);
    }
  }

  async function checkServerHealth() {
    if (!isHttpOrigin() || typeof fetch !== 'function') {
      serverOnline = false;
      return false;
    }
    try {
      const healthRes = await fetchWithTimeout('/api/health', { cache: 'no-store' }, 2500);
      if (!healthRes.ok) {
        serverOnline = false;
        return false;
      }
      const health = await healthRes.json();
      serverOnline = Boolean(health && health.ok === true && health.mode === 'server');
      return serverOnline;
    } catch (e) {
      serverOnline = false;
      return false;
    }
  }

  async function initBackend() {
    const online = await checkServerHealth();
    if (!online) {
      return loadDB();
    }

    try {
      const dbRes = await fetchWithTimeout('/api/db', { cache: 'no-store' }, 5000);
      if (dbRes.ok) {
        const remote = await dbRes.json();
        if (remote && !remote.empty && Array.isArray(remote.students)) {
          const normalized = normalizeDB(remote);
          saveDB(normalized);
          return normalized;
        }
      }

      // Banco ainda vazio no servidor: envia a base local (ou seed inicial)
      const local = loadDB();
      await fetchWithTimeout('/api/db', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(local)
      }, 5000);
      return local;
    } catch (e) {
      serverOnline = false;
      return loadDB();
    }
  }

  async function syncDB(db) {
    const normalized = normalizeDB(db);
    saveDB(normalized);

    if (!serverOnline || typeof fetch !== 'function') {
      return { ok: true, syncedToServer: false };
    }

    try {
      const res = await fetchWithTimeout('/api/db', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(normalized)
      }, 5000);
      return { ok: true, syncedToServer: Boolean(res && res.ok) };
    } catch (e) {
      console.warn('Falha ao sincronizar banco com servidor, mantido no localStorage:', e);
      return { ok: true, syncedToServer: false };
    }
  }

  async function fetchStudentBySlug(slug) {
    const targetSlug = String(slug || '').trim().toLowerCase();
    if (!targetSlug) return null;

    if (serverOnline && typeof fetch === 'function') {
      try {
        const res = await fetchWithTimeout(
          `/api/students/${encodeURIComponent(targetSlug)}`,
          { cache: 'no-store' },
          4000
        );
        if (res.ok) {
          const data = await res.json();
          if (data && data.student) {
            return {
              trainer: {
                brandName: (data.trainer && data.trainer.brandName) || 'Personal Treinos',
                trainerName: (data.trainer && data.trainer.trainerName) || '',
                whatsapp: (data.trainer && data.trainer.whatsapp) || ''
              },
              student: normalizeStudent(data.student),
              source: 'server'
            };
          }
        } else if (res.status === 404) {
          let errBody = null;
          try { errBody = await res.json(); } catch (e) { /* ignora */ }
          // Se o banco ainda não foi inicializado pelo professor, permite fallback local somente leitura
          if (!errBody || errBody.error !== 'Database not initialized') {
            return null;
          }
        }
      } catch (e) {
        console.warn('Erro ao buscar aluno no servidor, usando fallback local:', e);
      }
    }

    const db = loadDB();
    const found = (db.students || []).find(
      s => String(s.slug || '').toLowerCase() === targetSlug
    );
    if (!found) return null;

    return {
      trainer: {
        brandName: (db.trainer && db.trainer.brandName) || 'Personal Treinos',
        trainerName: (db.trainer && db.trainer.trainerName) || '',
        whatsapp: (db.trainer && db.trainer.whatsapp) || ''
      },
      student: normalizeStudent(found),
      source: 'local'
    };
  }

  /* ---- Registro de Cargas do Aluno (Local + Servidor) ---- */
  function getWeightStorageKey(slug) {
    return `${WEIGHT_PREFIX}${String(slug || 'aluno').trim().toLowerCase()}`;
  }

  function loadLocalStudentWeights(slug) {
    try {
      const raw = localStorage.getItem(getWeightStorageKey(slug));
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveLocalStudentWeights(slug, map) {
    try {
      localStorage.setItem(getWeightStorageKey(slug), JSON.stringify(map || {}));
    } catch (e) {
      // ignora erro de cota
    }
  }

  function mergeHistoryLists(listA, listB) {
    const byDay = {};
    const add = (list) => {
      normalizeWeightHistory(list).forEach(item => {
        if (!item.weight) return;
        const day = String(item.date || '').slice(0, 10) || todayISO();
        byDay[day] = { weight: item.weight, date: day };
      });
    };
    add(listA);
    add(listB);
    return Object.keys(byDay)
      .sort()
      .map(k => byDay[k])
      .slice(-20);
  }

  function updateHistoryList(existingHistory, weightStr, entryDate) {
    const clean = normalizeWeightHistory(existingHistory).filter(item => {
      const day = String(item.date || '').slice(0, 10);
      return day !== entryDate;
    });
    if (weightStr) {
      clean.push({ weight: weightStr, date: entryDate });
    }
    return clean.slice(-20);
  }

  function updateLocalDbExerciseWeight(cleanSlug, cleanExId, weightStr, updatedAt, history) {
    try {
      const rawDb = localStorage.getItem(STORAGE_KEY);
      if (!rawDb) return null;
      const db = normalizeDB(JSON.parse(rawDb));
      const stu = db.students.find(s => String(s.slug || '').toLowerCase() === cleanSlug);
      if (!stu) return null;
      for (let i = 0; i < stu.workouts.length; i++) {
        const ex = (stu.workouts[i].exercises || []).find(item => item.id === cleanExId);
        if (ex) {
          const merged = history || updateHistoryList(ex.weightHistory, weightStr, updatedAt);
          ex.studentWeight = weightStr;
          ex.studentWeightUpdatedAt = updatedAt;
          ex.weightHistory = merged;
          saveDB(db);
          return merged;
        }
      }
    } catch (e) {
      // ignora se localStorage do DB não estiver presente
    }
    return null;
  }

  async function saveStudentWeight(slug, exerciseId, weight, options) {
    const opts = options || {};
    const cleanSlug = String(slug || '').trim().toLowerCase();
    const cleanExId = String(exerciseId || '').trim();
    const cleanWeight = String(weight == null ? '' : weight).trim();
    const updatedAt = todayISO();

    if (!cleanSlug || !cleanExId) {
      return { ok: false, weight: cleanWeight, updatedAt, history: [], syncedToServer: false };
    }

    // 1. Combina histórico local do aluno + banco local (se presente)
    const localMap = loadLocalStudentWeights(cleanSlug);
    const prevEntry = localMap[cleanExId] || {};
    let seedHistory = prevEntry.history || [];
    try {
      const rawDb = localStorage.getItem(STORAGE_KEY);
      if (rawDb) {
        const db = normalizeDB(JSON.parse(rawDb));
        const stu = db.students.find(s => String(s.slug || '').toLowerCase() === cleanSlug);
        if (stu) {
          for (let i = 0; i < stu.workouts.length; i++) {
            const ex = (stu.workouts[i].exercises || []).find(item => item.id === cleanExId);
            if (ex) {
              seedHistory = mergeHistoryLists(ex.weightHistory, prevEntry.history);
              break;
            }
          }
        }
      }
    } catch (e) {
      // ignora
    }

    const history = updateHistoryList(seedHistory, cleanWeight, updatedAt);

    // 2. Persiste imediatamente no localStorage dedicado e no banco local (se existir)
    localMap[cleanExId] = {
      weight: cleanWeight,
      updatedAt,
      history
    };
    saveLocalStudentWeights(cleanSlug, localMap);
    updateLocalDbExerciseWeight(cleanSlug, cleanExId, cleanWeight, updatedAt, history);

    // 3. Envia ao servidor quando online
    if (serverOnline && typeof fetch === 'function') {
      try {
        const res = await fetchWithTimeout(
          `/api/students/${encodeURIComponent(cleanSlug)}/weights`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            keepalive: Boolean(opts.keepalive),
            body: JSON.stringify({
              exerciseId: cleanExId,
              weight: cleanWeight,
              updatedAt
            })
          },
          4500
        );
        if (res.ok) {
          const data = await res.json();
          const finalHistory = normalizeWeightHistory(data.weightHistory || history);
          const finalWeight = data.studentWeight != null ? String(data.studentWeight) : cleanWeight;
          const finalUpdatedAt = data.studentWeightUpdatedAt || updatedAt;

          localMap[cleanExId] = {
            weight: finalWeight,
            updatedAt: finalUpdatedAt,
            history: finalHistory
          };
          saveLocalStudentWeights(cleanSlug, localMap);
          updateLocalDbExerciseWeight(cleanSlug, cleanExId, finalWeight, finalUpdatedAt, finalHistory);

          return {
            ok: true,
            weight: finalWeight,
            updatedAt: finalUpdatedAt,
            history: finalHistory,
            syncedToServer: true
          };
        }
      } catch (e) {
        console.warn('Carga salva localmente; falha ao sincronizar com servidor:', e);
      }
    }

    return {
      ok: true,
      weight: cleanWeight,
      updatedAt,
      history,
      syncedToServer: false
    };
  }

  function uniqueSlug(db, baseName, excludeStudentId) {
    const base = slugify(baseName);
    let candidate = base;
    let count = 2;
    while (db.students.some(s => s.slug === candidate && s.id !== excludeStudentId)) {
      candidate = `${base}-${count}`;
      count++;
    }
    return candidate;
  }

  /* ---- Codificação UTF-8 segura em Base64URL para links portáteis ---- */
  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(b64) {
    let norm = b64.replace(/-/g, '+').replace(/_/g, '/');
    while (norm.length % 4) norm += '=';
    const bin = atob(norm);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function packStudentPayload(student, trainer) {
    const compact = {
      v: 1,
      b: trainer.brandName || 'Personal Treinos',
      p: trainer.trainerName || '',
      w: trainer.whatsapp || '',
      s: {
        sl: student.slug,
        n: student.name,
        g: student.goal || '',
        f: student.frequency || '',
        no: student.notes || '',
        u: student.updatedAt || todayISO(),
        ts: (student.workouts || []).map(wk => ({
          id: wk.id,
          l: wk.label,
          fo: wk.focus || '',
          ex: (wk.exercises || []).map(ex => {
            const packed = {
              id: ex.id,
              n: ex.name,
              m: ex.muscle || '',
              se: ex.sets || '',
              r: ex.reps || '',
              c: ex.load || '',
              d: Number(ex.rest) || 0,
              no: ex.notes || '',
              v: ex.videoUrl || ''
            };
            if (ex.studentWeight) {
              packed.sw = ex.studentWeight;
              packed.su = ex.studentWeightUpdatedAt || '';
            }
            return packed;
          })
        }))
      }
    };
    return toBase64Url(JSON.stringify(compact));
  }

  function unpackStudentPayload(encoded) {
    try {
      const json = fromBase64Url(encoded);
      const data = JSON.parse(json);
      if (!data || !data.s) return null;
      return {
        trainer: {
          brandName: data.b || 'Personal Treinos',
          trainerName: data.p || '',
          whatsapp: data.w || ''
        },
        student: {
          id: 'shared_' + (data.s.sl || 'aluno'),
          slug: data.s.sl || 'aluno',
          name: data.s.n || 'Aluno',
          goal: data.s.g || '',
          frequency: data.s.f || '',
          notes: data.s.no || '',
          updatedAt: data.s.u || '',
          workouts: (data.s.ts || []).map(wk => ({
            id: wk.id || uid('w'),
            label: wk.l || 'Treino',
            focus: wk.fo || '',
            exercises: (wk.ex || []).map(ex => ({
              id: ex.id || uid('ex'),
              name: ex.n || '',
              muscle: ex.m || '',
              sets: ex.se || '',
              reps: ex.r || '',
              load: ex.c || '',
              rest: Number(ex.d) || 0,
              notes: ex.no || '',
              videoUrl: ex.v || '',
              studentWeight: ex.sw || '',
              studentWeightUpdatedAt: ex.su || '',
              weightHistory: normalizeWeightHistory(ex.wh)
            }))
          }))
        }
      };
    } catch (e) {
      console.error('Erro ao decodificar ficha no link:', e);
      return null;
    }
  }

  function buildStudentLink(student, trainer, options) {
    const opts = options || {};
    const encodedSlug = encodeURIComponent(student.slug);

    if (serverOnline && isHttpOrigin()) {
      const cleanUrl = `${global.location.origin}/aluno/${encodedSlug}`;
      if (opts.preview) {
        return `${cleanUrl}?preview=1`;
      }
      if (opts.portable) {
        const payload = packStudentPayload(student, trainer);
        return `${cleanUrl}#ficha=${payload}`;
      }
      return cleanUrl;
    }

    const base = global.location.href.split('?')[0].split('#')[0];
    if (opts.preview) {
      return `${base}?aluno=${encodedSlug}&preview=1`;
    }
    if (opts.shortOnly) {
      return `${base}?aluno=${encodedSlug}`;
    }
    const payload = packStudentPayload(student, trainer);
    return `${base}?aluno=${encodedSlug}#ficha=${payload}`;
  }

  /* ---- Progresso diário do aluno (checkboxes de treino) ---- */
  function getProgressKey(slug, workoutId) {
    const cleanSlug = String(slug || 'aluno').trim().toLowerCase();
    return `${PROGRESS_PREFIX}${cleanSlug}_${workoutId}_${todayISO()}`;
  }

  function loadWorkoutProgress(slug, workoutId) {
    try {
      const raw = localStorage.getItem(getProgressKey(slug, workoutId));
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  async function syncWorkoutProgress(slug, workoutId, map) {
    if (!serverOnline || typeof fetch !== 'function' || !slug || !workoutId) {
      return { ok: true, syncedToServer: false };
    }
    try {
      const res = await fetchWithTimeout(
        `/api/students/${encodeURIComponent(String(slug).trim().toLowerCase())}/progress`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            workoutId,
            date: todayISO(),
            completed: map || {}
          })
        },
        4000
      );
      return { ok: true, syncedToServer: Boolean(res && res.ok) };
    } catch (e) {
      return { ok: true, syncedToServer: false };
    }
  }

  function saveWorkoutProgress(slug, workoutId, map) {
    try {
      localStorage.setItem(getProgressKey(slug, workoutId), JSON.stringify(map || {}));
    } catch (e) {
      // ignora erro de cota
    }
    if (serverOnline) {
      syncWorkoutProgress(slug, workoutId, map || {});
    }
  }

  function clearWorkoutProgress(slug, workoutId) {
    try {
      localStorage.removeItem(getProgressKey(slug, workoutId));
    } catch (e) {
      // ignora
    }
    if (serverOnline) {
      syncWorkoutProgress(slug, workoutId, {});
    }
  }

  /* ---- Parser de Planilha (Excel / CSV / TSV colado) ---- */
  function parseRestSeconds(rawValue) {
    const str = String(rawValue == null ? '' : rawValue).trim().toLowerCase();
    if (!str) return 60;
    if (str === 'livre' || str === '0' || str === '0s') return 0;

    // Formato mm:ss (ex: 1:30 -> 90s)
    const clockMatch = str.match(/^(\d{1,2}):(\d{1,2})$/);
    if (clockMatch) {
      return (parseInt(clockMatch[1], 10) * 60) + parseInt(clockMatch[2], 10);
    }

    // Formato Xmin Ys / Xm Ys / Xmin (ex: 1m 30s, 2min)
    const minMatch = str.match(/(\d+)\s*(?:min|m)\b(?:\s*(\d+)\s*s?)?/);
    if (minMatch) {
      const mins = parseInt(minMatch[1], 10) || 0;
      const secs = parseInt(minMatch[2], 10) || 0;
      return (mins * 60) + secs;
    }

    const digits = str.replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : 60;
  }

  function parseSpreadsheetText(rawText) {
    const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
    if (!text) return [];

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) return [];

    // Detecta separador predominante na primeira linha
    const first = lines[0];
    let sep = '\t';
    if (!first.includes('\t')) {
      sep = (first.split(';').length >= first.split(',').length) ? ';' : ',';
    }

    const rows = lines.map(line => {
      const cells = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === sep && !inQuotes) {
          cells.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    });

    // Ignora cabeçalho se a primeira linha parecer título de colunas
    const normFirstCell = (rows[0][0] || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    const headerTest = rows[0]
      .join(' ')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const isHeaderRow =
      normFirstCell === 'exercicio' ||
      normFirstCell === 'exercicios' ||
      normFirstCell === 'nome' ||
      headerTest.includes('serie') ||
      headerTest.includes('repeti') ||
      headerTest.includes('reps');
    const startIdx = isHeaderRow ? 1 : 0;

    const exercises = [];
    for (let i = startIdx; i < rows.length; i++) {
      const cols = rows[i];
      const name = (cols[0] || '').trim();
      if (!name) continue;

      const sets = (cols[1] || '3').trim();
      const reps = (cols[2] || '10-12').trim();
      const load = (cols[3] || '').trim();
      const rest = parseRestSeconds(cols[4]);
      const notes = (cols[5] || '').trim();
      const muscle = (cols[6] || '').trim();

      exercises.push({
        id: uid('ex'),
        name,
        muscle,
        sets,
        reps,
        load,
        rest,
        notes,
        videoUrl: '',
        studentWeight: '',
        studentWeightUpdatedAt: '',
        weightHistory: []
      });
    }
    return exercises;
  }

  global.TreinoStore = {
    uid,
    todayISO,
    slugify,
    isServerOnline,
    checkServerHealth,
    initBackend,
    loadDB,
    saveDB,
    syncDB,
    fetchStudentBySlug,
    saveStudentWeight,
    loadLocalStudentWeights,
    uniqueSlug,
    packStudentPayload,
    unpackStudentPayload,
    buildStudentLink,
    loadWorkoutProgress,
    saveWorkoutProgress,
    syncWorkoutProgress,
    clearWorkoutProgress,
    parseSpreadsheetText
  };
})(window);
