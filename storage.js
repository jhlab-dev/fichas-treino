/* ==========================================================================
   TreinoPro — Camada de Dados, Persistência Híbrida (Servidor + Local),
   Links Únicos, Cargas do Aluno e Importação
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'treinopro_db_v2';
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
          brandName: String(safe.trainer.brandName || 'JHLab Treinos'),
          trainerName: String(safe.trainer.trainerName || 'Júlio'),
          whatsapp: String(safe.trainer.whatsapp || ''),
          pin: String(safe.trainer.pin || ''),
          pinHash: String(safe.trainer.pinHash || '')
        }
      : { brandName: 'JHLab Treinos', trainerName: 'Júlio', whatsapp: '', pin: '', pinHash: '' };

    const students = Array.isArray(safe.students)
      ? safe.students.filter(s => s && typeof s === 'object').map(normalizeStudent)
      : [];

    return { trainer, students };
  }

  function createSeedData() {
    const today = todayISO();
    const mkEx = (id, name, muscle, sets, reps, rest, notes, videoUrl, load) => ({
      id,
      name,
      muscle: muscle || '',
      sets: String(sets || ''),
      reps: String(reps || ''),
      load: String(load || ''),
      rest: Number(rest) || 0,
      notes: notes || '',
      videoUrl: videoUrl || '',
      studentWeight: '',
      studentWeightUpdatedAt: '',
      weightHistory: []
    });

    return normalizeDB({
      trainer: {
        brandName: 'JHLab Treinos',
        trainerName: 'Júlio',
        whatsapp: '',
        pin: '',
        pinHash: ''
      },
      students: [
        /* ==================== 1. ARTHUR ==================== */
        {
          id: 'stu_arthur',
          slug: 'arthur',
          name: 'Arthur',
          goal: 'Hipertrofia',
          frequency: '4x/semana (~45 min) + Futebol na Quarta',
          notes: 'Aquecimento: 5-7 min + 1-2 séries preparatórias no primeiro exercício multiarticular (não contam). RIR 2-3 no tronco e sexta; RIR 3-4 na terça para poupar pernas antes do futebol. Progredir carga (2-5%) somente quando completar o topo da faixa sem dor e com técnica estável. ATENÇÃO ao histórico de fraturas nos braços, perna e tornozelo: suspender ou adaptar qualquer exercício que gere dor ou instabilidade.',
          updatedAt: today,
          workouts: [
            {
              id: 'w_art_seg',
              label: 'Segunda - Superior A',
              focus: 'Peito, costas, ombros e braços • RIR 2-3',
              exercises: [
                mkEx('ex_art_1', 'Supino reto na máquina', 'Peito', '3', '8–12', 90, 'RIR 2-3. Escápulas estáveis; ajustar pegada e amplitude aos braços.', 'https://musclewiki.com/exercise/machine-chest-press'),
                mkEx('ex_art_2', 'Puxada à frente, pegada neutra', 'Costas', '3', '8–12', 90, 'RIR 2-3. Trazer à região alta do peito, sem balanço.', 'https://musclewiki.com/exercise/neutral-pulldown'),
                mkEx('ex_art_3', 'Supino inclinado com halteres', 'Peito Superior', '2', '10–12', 75, 'RIR 2-3. Banco inclinado a ~30°; estabilizar escápulas e controlar a descida. Sem dor nos braços.', 'https://musclewiki.com/exercise/dumbbell-incline-bench-press'),
                mkEx('ex_art_4', 'Remada baixa na polia', 'Costas', '2', '10–12', 75, 'RIR 2-3. Tronco estável; completar amplitude sem compensações.', 'https://musclewiki.com/exercise/machine-seated-cable-row'),
                mkEx('ex_art_5', 'Elevação lateral', 'Ombros', '2', '12–15', 60, 'RIR 2-3. Halteres leves ou máquina; não elevar à custa de trapézio.', 'https://musclewiki.com/exercise/dumbbell-lateral-raise'),
                mkEx('ex_art_6', 'Tríceps na corda', 'Tríceps', '2', '10–15', 60, 'RIR 2-3. Cotovelos próximos do tronco; movimento controlado.', 'https://musclewiki.com/exercise/cable-rope-pushdown'),
                mkEx('ex_art_7', 'Rosca na polia com barra W', 'Bíceps', '2', '10–12', 60, 'RIR 2-3. Não forçar punhos; barra/pegador confortável.', 'https://musclewiki.com/exercise/cable-bar-curl')
              ]
            },
            {
              id: 'w_art_ter',
              label: 'Terça - Inferior A',
              focus: 'Pernas (volume reduzido antes do futebol) • RIR 3-4',
              exercises: [
                mkEx('ex_art_8', 'Leg press 45°', 'Quadríceps', '2', '10–12', 90, 'RIR 3-4. Amplitude sem dor, calcanhares apoiados, sem bloquear joelhos.', 'https://musclewiki.com/exercise/machine-leg-press'),
                mkEx('ex_art_9', 'Cadeira extensora', 'Quadríceps', '2', '12–15', 75, 'RIR 3. Movimento controlado, sem repetições forçadas.', 'https://musclewiki.com/exercise/machine-leg-extension'),
                mkEx('ex_art_10', 'Flexora em pé na máquina', 'Posterior de Coxa', '2', '10–12', 75, 'RIR 3. Execução unilateral com apoio estável, sem balanço; manter esforço moderado antes do futebol.', 'https://musclewiki.com/exercise/machine-standing-hamstring-curl'),
                mkEx('ex_art_11', 'Elevação pélvica na máquina', 'Glúteos', '2', '10–12', 75, 'RIR 3. Elevar quadril sem hiperestender lombar.', 'https://musclewiki.com/exercise/machine-hip-thrust'),
                mkEx('ex_art_12', 'Panturrilha sentada', 'Panturrilha', '2', '12–15', 60, 'RIR 3. Amplitude confortável, especialmente no tornozelo lesionado.', 'https://musclewiki.com/exercise/machine-seated-calf-raises')
              ]
            },
            {
              id: 'w_art_qui',
              label: 'Quinta - Superior B',
              focus: 'Costas, peito, ombros e braços • RIR 2-3',
              exercises: [
                mkEx('ex_art_13', 'Remada articulada com apoio', 'Costas', '3', '8–12', 90, 'RIR 2-3. Preferir apoio torácico e pegada que não cause dor.', 'https://musclewiki.com/exercise/machine-plate-loaded-row'),
                mkEx('ex_art_14', 'Supino inclinado com halteres', 'Peito Superior', '3', '8–12', 90, 'RIR 2-3. Banco inclinado a ~30°; controlar descida e usar halteres com pegada confortável.', 'https://musclewiki.com/exercise/dumbbell-incline-bench-press'),
                mkEx('ex_art_15', 'Puxada à frente, pegada neutra', 'Costas', '2', '10–12', 75, 'RIR 2-3. Conduzir cotovelos para baixo e manter ombros estáveis.', 'https://musclewiki.com/exercise/neutral-pulldown'),
                mkEx('ex_art_16', 'Crucifixo na máquina (peck deck)', 'Peito', '2', '12–15', 60, 'RIR 2-3. Não ultrapassar amplitude confortável dos ombros.', 'https://musclewiki.com/exercise/machine-pec-fly'),
                mkEx('ex_art_17', 'Desenvolvimento de ombros máquina', 'Ombros', '2', '10–12', 75, 'RIR 2-3. Somente se houver amplitude sem dor; alternativa elevação lateral.', 'https://musclewiki.com/exercise/machine-overhand-overhead-press'),
                mkEx('ex_art_18', 'Rosca martelo na polia', 'Bíceps / Antebraço', '2', '10–12', 60, 'RIR 2-3. Pegada neutra; evitar compensar com tronco.', 'https://musclewiki.com/exercise/cable-rope-hammer-curl'),
                mkEx('ex_art_19', 'Tríceps na corda', 'Tríceps', '2', '10–12', 60, 'RIR 2-3. Cotovelos junto ao tronco; extensão controlada, sem compensar ombros.', 'https://musclewiki.com/exercise/cable-rope-pushdown')
              ]
            },
            {
              id: 'w_art_sex',
              label: 'Sexta - Inferior B',
              focus: 'Pernas (principal sessão) + Core • RIR 2-3',
              exercises: [
                mkEx('ex_art_20', 'Agachamento no hack', 'Quadríceps', '3', '8–12', 105, 'RIR 2-3. Descanso 90-120s. Checar tornozelo e joelho; alternativa leg press com amplitude confortável.', 'https://musclewiki.com/exercise/machine-hack-squat'),
                mkEx('ex_art_21', 'Flexora em pé na máquina', 'Posterior de Coxa', '3', '10–12', 75, 'RIR 2-3. Execução unilateral com apoio estável; controlar retorno e evitar compensações.', 'https://musclewiki.com/exercise/machine-standing-hamstring-curl'),
                mkEx('ex_art_22', 'Leg press unilateral', 'Quadríceps / Glúteos', '2', '10–12/lado', 75, 'RIR 2-3. Mesma amplitude para ambos os lados; sem inclinar a pelve.', 'https://musclewiki.com/exercise/machine-single-leg-leg-press'),
                mkEx('ex_art_23', 'Panturrilha na máquina', 'Panturrilha', '2', '12–15', 60, 'RIR 2-3. Usar suporte estável; não forçar amplitude ou treinar com instabilidade.', 'https://musclewiki.com/exercise/machine-standing-calf-raises'),
                mkEx('ex_art_24', 'Prancha', 'Core', '2', '30–45 s', 45, 'RIR 3. Abdômen firme, sem afundar a lombar; progredir pelo controle.', 'https://musclewiki.com/exercise/forearm-plank')
              ]
            }
          ]
        },

        /* ==================== 2. AMANDA ==================== */
        {
          id: 'stu_amanda',
          slug: 'amanda',
          name: 'Amanda',
          goal: 'Hipertrofia e Definição',
          frequency: '5x/semana + Core 3x/semana',
          notes: 'Foco na execução e amplitude em todos os treinos. Realizar aquecimento com 50% da carga no primeiro exercício de cada dia (não conta nas séries efetivas). Core: fazer 3 vezes na semana.',
          updatedAt: today,
          workouts: [
            {
              id: 'w_ama_seg',
              label: 'Segunda',
              focus: 'Inferiores (Posterior e Glúteos)',
              exercises: [
                mkEx('ex_ama_1', 'Agachamento máquina', 'Quadríceps / Glúteos', '4', '10 a 12', 90, 'Aquecimento 50% da carga (não conta).', 'https://www.youtube.com/shorts/UWZmBM6iFXA'),
                mkEx('ex_ama_2', 'Stiff', 'Posterior / Glúteos', '4', '10 a 12', 60, '', 'https://www.youtube.com/shorts/w0bT2qDWJmw'),
                mkEx('ex_ama_3', 'Leg press horizontal uni.', 'Quadríceps / Glúteos', '4', '10 a 12', 90, '', 'https://www.youtube.com/shorts/yC6S4CAiceI'),
                mkEx('ex_ama_4', 'Flexora em pé uni.', 'Posterior de Coxa', '4', '10 a 12', 60, 'Descansar 30 segundos entre os lados.', 'https://www.youtube.com/shorts/V_De1Y4codY'),
                mkEx('ex_ama_5', 'Cadeira flexora', 'Posterior de Coxa', '4', '12 a 15', 90, '', 'https://www.youtube.com/shorts/vWqi5uAnEu4'),
                mkEx('ex_ama_6', 'Abdutora articulada', 'Glúteo Médio', '4', '10 a 12', 90, '', 'https://www.youtube.com/shorts/uXsHFdEiMH8')
              ]
            },
            {
              id: 'w_ama_ter',
              label: 'Terça',
              focus: 'Costas e Bíceps',
              exercises: [
                mkEx('ex_ama_7', 'Pulley frente pegada anatômica', 'Costas', '4', '10 a 12', 90, 'Aquecimento 50% da carga (não conta).', 'https://www.youtube.com/shorts/Oi1IXfh_UXo'),
                mkEx('ex_ama_8', 'Remada curvada máquina', 'Costas', '4', '10 a 12', 90, '', 'https://www.youtube.com/shorts/Mn6_dHO1ysM'),
                mkEx('ex_ama_9', 'Remada máquina neutra', 'Costas', '4', '10 a 12', 90, '', 'https://www.youtube.com/shorts/Sq7rWvJtzDY'),
                mkEx('ex_ama_10', 'Voador inverso', 'Posterior de Ombro', '4', '12 a 15', 60, '', 'https://www.youtube.com/shorts/K5T1YBbKEXI'),
                mkEx('ex_ama_11', 'Rosca martelo corda', 'Bíceps', '4', '10 a 12', 60, '', 'https://www.youtube.com/shorts/Z2u_WTbDlVc'),
                mkEx('ex_ama_12', 'Rosca direta barra W', 'Bíceps', '4', '10 a 15', 60, '', 'https://www.youtube.com/shorts/o6_vYIbPukI')
              ]
            },
            {
              id: 'w_ama_qua',
              label: 'Quarta',
              focus: 'Inferiores (Quadríceps e Panturrilha)',
              exercises: [
                mkEx('ex_ama_13', 'Banco Extensor', 'Quadríceps', '4', '12 a 15', 60, 'Aquecimento 50% da carga (não conta).', 'https://www.youtube.com/shorts/4fuLQhQD_X4'),
                mkEx('ex_ama_14', 'Agachamento pêndulo', 'Quadríceps', '4', '10 a 12', 90, '', 'https://www.youtube.com/shorts/JOWlDOtl5Fc'),
                mkEx('ex_ama_15', 'Leg press 45°', 'Quadríceps', '4', '10 a 12', 90, '', 'https://www.youtube.com/shorts/e9wrvK3kcQs'),
                mkEx('ex_ama_16', 'Agachamento sumô máquina', 'Quadríceps / Adutores', '4', '10 a 12', 90, '', 'https://www.youtube.com/watch?v=gRHzvySUYXM'),
                mkEx('ex_ama_17', 'Panturrilha máquina', 'Panturrilha', '4', '10 a 15', 60, '', 'https://www.youtube.com/shorts/ZmDiJvXx344'),
                mkEx('ex_ama_18', 'Banco adutor', 'Adutores', '4', '12 a 15', 60, '', 'https://www.youtube.com/shorts/aK7Xo_CqaV8')
              ]
            },
            {
              id: 'w_ama_qui',
              label: 'Quinta',
              focus: 'Peito, Ombros e Tríceps',
              exercises: [
                mkEx('ex_ama_19', 'Crucifixo máquina', 'Peito', '4', '10 a 12', 60, 'Aquecimento 50% da carga (não conta).', 'https://www.youtube.com/shorts/CcZtaPI9YEE'),
                mkEx('ex_ama_20', 'Tríceps corda polia', 'Tríceps', '4', '10 a 12', 60, '', 'https://www.youtube.com/shorts/MMc0xPdeuZI'),
                mkEx('ex_ama_21', 'Tríceps francês', 'Tríceps', '4', '10 a 12', 60, '', 'https://www.youtube.com/shorts/mfXokM_VnMY'),
                mkEx('ex_ama_22', 'Desenvolvimento máquina', 'Ombros', '4', '10 a 12', 60, '', 'https://www.youtube.com/shorts/JS7xFArLUo0'),
                mkEx('ex_ama_23', 'Elevação lateral', 'Ombros', '4', '10 a 12', 60, '', 'https://www.youtube.com/shorts/LKflJ7S7WfI')
              ]
            },
            {
              id: 'w_ama_sex',
              label: 'Sexta',
              focus: 'Glúteos e Posterior',
              exercises: [
                mkEx('ex_ama_24', 'RDL', 'Posterior / Glúteos', '4', '8 a 12', 90, 'Aquecimento 50% da carga (não conta).', 'https://www.youtube.com/shorts/vnEANU7BqqY'),
                mkEx('ex_ama_25', 'Mesa flexora', 'Posterior de Coxa', '4', '10 a 12', 90, 'Manter 1s no pico de contração.', 'https://www.youtube.com/shorts/IRz4e6uYAGU'),
                mkEx('ex_ama_26', 'Abdutora em pé', 'Glúteo Médio', '4', '10 a 12', 90, '', 'https://www.youtube.com/shorts/2FxSXz8SUOI'),
                mkEx('ex_ama_27', 'Coice máquina', 'Glúteos', '4', '10 a 12', 90, '', ''),
                mkEx('ex_ama_28', 'Elevação pélvica máquina', 'Glúteos', '4', '10 a 12', 90, '', 'https://www.youtube.com/watch?v=DnHjZpt76NU')
              ]
            },
            {
              id: 'w_ama_core',
              label: 'Core (3x/sem)',
              focus: 'Abdômen e Estabilização • 3 vezes na semana',
              exercises: [
                mkEx('ex_ama_29', 'Abdominal supra máquina', 'Abdômen', '4', '12 a 15', 90, '', 'https://www.youtube.com/shorts/D9nvaeELxb0'),
                mkEx('ex_ama_30', 'Abdominal infra com caneleira', 'Abdômen Infra', '4', '10 a 15', 90, '', 'https://www.youtube.com/shorts/neYQzepIfFE'),
                mkEx('ex_ama_31', 'Abdominal bicicleta', 'Oblíquos / Core', '4', 'MAX.', 60, '', 'https://www.youtube.com/shorts/zCaXnBA83Y0'),
                mkEx('ex_ama_32', 'Vacuum', 'Transverso Abdominal', '3', 'Controlado', 60, '3 vezes na semana.', '')
              ]
            }
          ]
        },

        /* ==================== 3. JOÃO VITOR ==================== */
        {
          id: 'stu_joaovitor',
          slug: 'joao-vitor',
          name: 'João Vitor',
          goal: 'Emagrecimento com manutenção de força e massa muscular',
          frequency: '5x/semana (ABCDE) + Boxe Seg/Qua/Sex',
          notes: 'RIR (Repetições na Reserva): ex. RIR 2 = parar estimando ainda conseguir mais 2 reps com boa técnica. Aquecimento: 5-8 min leves + 1-3 séries progressivas nos primeiros multiarticulares. ALERTA JOELHO ESQUERDO: flexão restrita a ≤90° (material de fixação) — NÃO forçar amplitude. Observar também histórico de ligamento e fratura no pé. Dias de boxe (seg/qua/sex): evitar HIIT extra.',
          updatedAt: today,
          workouts: [
            {
              id: 'w_jv_a',
              label: 'A - Segunda',
              focus: 'Superiores',
              exercises: [
                mkEx('ex_jv_1', 'Supino 30° com halteres', 'Peito Superior', '3', '6–10', 120, 'RIR 2; 1–2 séries de aquecimento.', 'https://www.youtube.com/watch?v=wX7htxoTerY'),
                mkEx('ex_jv_2', 'Remada articulada', 'Costas', '3', '8–12', 105, 'RIR 1–2; controlar a volta.', 'https://www.youtube.com/shorts/ysPmxFgoxy4'),
                mkEx('ex_jv_3', 'Supino reto com halter/barra', 'Peito', '3', '8–12', 90, '', 'https://youtube.com/shorts/mvu9lOQ1sHg'),
                mkEx('ex_jv_4', 'Pulley frente pronada', 'Costas', '3', '8–12', 90, 'Priorizar amplitude confortável.', 'https://www.youtube.com/shorts/wmG3Z7ekpVM'),
                mkEx('ex_jv_5', 'Elevação lateral', 'Ombros', '3', '12–15', 60, 'RIR 1–2; sem balançar o tronco.', 'https://www.youtube.com/shorts/LKflJ7S7WfI')
              ]
            },
            {
              id: 'w_jv_b',
              label: 'B - Terça',
              focus: 'Inferiores (Quadríceps)',
              exercises: [
                mkEx('ex_jv_6', 'Agachamento', 'Quadríceps', '3', '8–10', 120, 'Respeitar limite de flexão ≤90° no joelho esquerdo.', 'https://www.youtube.com/shorts/8pjN_4fkxgU'),
                mkEx('ex_jv_7', 'Leg press 45°', 'Quadríceps', '3', '10–12', 120, 'Executar somente dentro da amplitude segura e liberada.', 'https://www.youtube.com/shorts/e9wrvK3kcQs'),
                mkEx('ex_jv_8', 'Banco extensor', 'Quadríceps', '3', '10–15', 90, 'Respeitar conforto articular do joelho.', 'https://www.youtube.com/shorts/4fuLQhQD_X4'),
                mkEx('ex_jv_9', 'Panturrilha sóleo', 'Panturrilha', '3', '12–15', 75, 'Observar tolerância do pé.', 'https://www.youtube.com/shorts/VsFkpRULNwg'),
                mkEx('ex_jv_10', 'Panturrilha no leg horizontal', 'Panturrilha', '2', '12–15', 75, '', 'https://www.youtube.com/shorts/_DGnqYwb-Ro')
              ]
            },
            {
              id: 'w_jv_c',
              label: 'C - Quarta',
              focus: 'Costas e Braços',
              exercises: [
                mkEx('ex_jv_11', 'Pulley frente pronada aberta', 'Costas', '3', '8–12', 90, 'RIR 1–2.', 'https://www.youtube.com/shorts/wmG3Z7ekpVM'),
                mkEx('ex_jv_12', 'Remada baixa neutra', 'Costas', '3', '8–12', 90, 'Manter coluna e tronco estáveis.', 'https://www.youtube.com/shorts/ZWEsI23La34'),
                mkEx('ex_jv_13', 'Rosca direta com halteres', 'Bíceps', '3', '8–12', 75, 'Evitar impulso; RIR 1–2.', 'https://www.youtube.com/watch?v=s1vf8LEPpDA'),
                mkEx('ex_jv_14', 'Tríceps corda', 'Tríceps', '3', '10–12', 75, 'Cotovelo estável; RIR 1–2.', 'https://www.youtube.com/shorts/rhC2dgBnRRQ'),
                mkEx('ex_jv_15', 'Rosca martelo alternada', 'Bíceps / Antebraço', '2', '10–12', 60, '', 'https://www.youtube.com/shorts/W6npaNDw9cw')
              ]
            },
            {
              id: 'w_jv_d',
              label: 'D - Quinta',
              focus: 'Posteriores e Glúteos',
              exercises: [
                mkEx('ex_jv_16', 'Stiff', 'Posterior / Glúteos', '3', '8–10', 120, 'RIR 2; dobrar o quadril sem forçar a flexão do joelho.', 'https://www.youtube.com/shorts/w0bT2qDWJmw'),
                mkEx('ex_jv_17', 'Mesa flexora', 'Posterior de Coxa', '3', '10–12', 90, 'Respeitar amplitude confortável do joelho.', 'https://www.youtube.com/shorts/PcTCUdxywHo'),
                mkEx('ex_jv_18', 'Elevação pélvica', 'Glúteos', '3', '8–12', 105, '', 'https://www.youtube.com/watch?v=nwkXOSKGnQQ'),
                mkEx('ex_jv_19', 'Banco extensor', 'Quadríceps', '2', '12–15', 90, '', 'https://www.youtube.com/shorts/4fuLQhQD_X4'),
                mkEx('ex_jv_20', 'Panturrilha sóleo', 'Panturrilha', '2', '12–15', 75, '', 'https://www.youtube.com/shorts/VsFkpRULNwg')
              ]
            },
            {
              id: 'w_jv_e',
              label: 'E - Sexta',
              focus: 'Peito, Ombro e Braços',
              exercises: [
                mkEx('ex_jv_21', 'Supino reto com halteres', 'Peito', '3', '8–12', 90, 'RIR 1–2; aquecer antes do primeiro exercício.', 'https://youtube.com/shorts/mvu9lOQ1sHg'),
                mkEx('ex_jv_22', 'Crucifixo voador', 'Peito', '3', '10–12', 75, 'Controlar o movimento.', 'https://youtube.com/shorts/PThGpv4RCmM'),
                mkEx('ex_jv_23', 'Desenvolvimento com halteres', 'Ombros', '2', '8–12', 90, '', 'https://www.youtube.com/shorts/DFXtzdXN_iY'),
                mkEx('ex_jv_24', 'Elevação lateral', 'Ombros', '3', '12–15', 60, 'RIR 1–2; movimento controlado.', 'https://www.youtube.com/shorts/LKflJ7S7WfI'),
                mkEx('ex_jv_25', 'Rosca Scott máquina', 'Bíceps', '2', '10–12', 75, 'Evitar esticar com tranco.', 'https://www.youtube.com/shorts/Qj_3PXulKpM'),
                mkEx('ex_jv_26', 'Tríceps francês corda', 'Tríceps', '2', '10–12', 75, 'Execução controlada; sem falha forçada.', 'https://www.youtube.com/shorts/2OymsPc-9Tw')
              ]
            },
            {
              id: 'w_jv_abs',
              label: 'Abdominais (2x/sem)',
              focus: 'Core • Fazer 2×/semana (ex.: terça e quinta)',
              exercises: [
                mkEx('ex_jv_27', 'Abdominal supra', 'Abdômen', '2', '12–15', 60, 'Executar em controle, sem tração no pescoço.', 'https://www.youtube.com/shorts/MKq4WH-eBAQ'),
                mkEx('ex_jv_28', 'Abdominal infra', 'Abdômen Infra', '2', '10–15', 60, 'Não ultrapassar a flexão permitida do joelho.', 'https://www.youtube.com/shorts/Oe5fPcd6K0Q'),
                mkEx('ex_jv_29', 'Prancha abdominal', 'Core', '2', '30–45 s', 60, 'Manter quadril e tronco alinhados.', 'https://www.youtube.com/watch?v=qNRqGqESAWU')
              ]
            }
          ]
        },

        /* ==================== 4. JÚLIO ==================== */
        {
          id: 'stu_julio',
          slug: 'julio',
          name: 'Júlio',
          goal: 'Hipertrofia • Bloco Inicial 4 Semanas (foco braços e abdômen)',
          frequency: '5 dias fixos/semana (45–60 min • 73 séries)',
          notes: 'Sem. 1–2: 2–3 RIR. Sem. 3–4: 1–2 RIR se a recuperação estiver boa. Faça séries progressivas de aquecimento antes do primeiro exercício pesado (não contam). Aumente a carga gradualmente apenas quando alcançar o topo da faixa em todas as séries com boa execução. Sem obrigação de falha, drop sets ou rest-pause neste bloco.',
          updatedAt: today,
          workouts: [
            {
              id: 'w_jul_a',
              label: 'A - Segunda',
              focus: 'Superiores I • Peito e braços (13 séries)',
              exercises: [
                mkEx('ex_jul_1', 'Supino inclinado com halteres', 'Peito Superior', '3', '6–10', 150, 'Descanso 2–3 min. Banco inclinado; substitui o Smith para evitar troca de andar.', 'https://musclewiki.com/exercise/dumbbell-incline-bench-press'),
                mkEx('ex_jul_2', 'Crucifixo no peck deck', 'Peito', '3', '10–15', 90, 'Amplitude confortável e controle da fase excêntrica.', 'https://musclewiki.com/exercise/machine-pec-fly'),
                mkEx('ex_jul_3', 'Remada articulada com apoio', 'Costas', '3', '8–12', 120, 'Evite impulsionar o tronco.', 'https://musclewiki.com/exercise/machine-plate-loaded-row'),
                mkEx('ex_jul_4', 'Tríceps corda', 'Tríceps', '2', '10–15', 75, 'Cotovelos estáveis; extensão completa sem compensação.', 'https://musclewiki.com/exercise/cable-rope-pushdown'),
                mkEx('ex_jul_5', 'Rosca direta barra W', 'Bíceps', '2', '8–12', 75, 'Evite balançar o corpo.', 'https://musclewiki.com/exercise/barbell-curl')
              ]
            },
            {
              id: 'w_jul_b',
              label: 'B - Terça',
              focus: 'Inferiores I • Quadríceps + abdômen (15 séries)',
              exercises: [
                mkEx('ex_jul_6', 'Agachamento Hack', 'Quadríceps', '3', '6–10', 150, 'Descanso 2–3 min. Aquecimento progressivo; amplitude confortável.', 'https://musclewiki.com/exercise/machine-hack-squat'),
                mkEx('ex_jul_7', 'Leg press 45°', 'Quadríceps', '2', '10–12', 120, 'Controle a descida; não retire o quadril do banco.', 'https://musclewiki.com/exercise/machine-leg-press'),
                mkEx('ex_jul_8', 'Cadeira extensora', 'Quadríceps', '2', '12–15', 90, 'Movimento controlado, sem impulsos.', 'https://musclewiki.com/exercise/machine-leg-extension'),
                mkEx('ex_jul_9', 'Mesa flexora', 'Posterior de Coxa', '3', '10–15', 90, 'Controle excêntrico e quadril estável.', 'https://musclewiki.com/exercise/machine-hamstring-curl'),
                mkEx('ex_jul_10', 'Panturrilha em pé', 'Panturrilha', '3', '10–15', 75, 'Amplitude confortável, sem quicar.', 'https://musclewiki.com/exercise/machine-standing-calf-raises'),
                mkEx('ex_jul_11', 'Abdominal na máquina', 'Abdômen', '2', '10–15', 60, 'Priorize flexão do tronco, sem tracionar com braços.', 'https://musclewiki.com/pt-br/directory')
              ]
            },
            {
              id: 'w_jul_c',
              label: 'C - Quarta',
              focus: 'Superiores II • Costas e ombros (16 séries)',
              exercises: [
                mkEx('ex_jul_12', 'Puxada alta pronada', 'Costas', '3', '8–12', 120, 'Deixe escápulas se moverem de forma controlada.', 'https://musclewiki.com/exercise/machine-pulldown'),
                mkEx('ex_jul_13', 'Remada unilateral com halter', 'Costas', '2', '8–12', 120, 'Execute igualmente em ambos os lados.', 'https://musclewiki.com/exercise/dumbbell-row-unilateral'),
                mkEx('ex_jul_14', 'Supino reto na máquina', 'Peito', '2', '8–12', 120, 'Amplitude confortável, sem perder a estabilidade.', 'https://musclewiki.com/exercise/machine-chest-press'),
                mkEx('ex_jul_15', 'Elevação lateral com halteres', 'Ombro Lateral', '3', '12–20', 75, 'Sem balanço, mantenha controle do movimento.', 'https://musclewiki.com/exercise/dumbbell-lateral-raise'),
                mkEx('ex_jul_16', 'Crucifixo inverso', 'Posterior de Ombro', '2', '12–15', 75, 'Foque deltoide posterior; evite elevar os ombros.', 'https://musclewiki.com/pt-br/directory'),
                mkEx('ex_jul_17', 'Rosca Scott', 'Bíceps', '2', '8–12', 90, 'Não relaxe bruscamente no final da descida.', 'https://musclewiki.com/pt-br/directory'),
                mkEx('ex_jul_18', 'Tríceps francês na polia', 'Tríceps', '2', '10–15', 75, 'Mantenha cotovelos estáveis.', 'https://musclewiki.com/pt-br/directory')
              ]
            },
            {
              id: 'w_jul_d',
              label: 'D - Quinta',
              focus: 'Inferiores II • Posteriores, glúteos e abdômen (15 séries)',
              exercises: [
                mkEx('ex_jul_19', 'Stiff com barra', 'Posterior / Glúteos', '3', '6–10', 150, 'Descanso 2–3 min. Priorize movimento de quadril e coluna neutra.', 'https://musclewiki.com/exercise/dumbbell-romanian-deadlift'),
                mkEx('ex_jul_20', 'Cadeira flexora sentada', 'Posterior de Coxa', '3', '8–12', 90, 'Amplitude controlada, sem perder contato com banco.', 'https://musclewiki.com/exercise/machine-seated-leg-curl'),
                mkEx('ex_jul_21', 'Leg press 45°', 'Quadríceps', '2', '10–12', 120, 'Foco em execução consistente; sem precisar ir à falha.', 'https://musclewiki.com/exercise/machine-leg-press'),
                mkEx('ex_jul_22', 'Elevação pélvica', 'Glúteos', '2', '8–12', 120, 'Evite hiperextender a lombar no topo.', 'https://musclewiki.com/exercise/barbell-hip-thrust'),
                mkEx('ex_jul_23', 'Panturrilha sentada', 'Panturrilha', '3', '10–15', 75, 'Controle o início e o final da repetição.', 'https://musclewiki.com/exercise/machine-seated-calf-raises'),
                mkEx('ex_jul_24', 'Elevação de joelhos', 'Abdômen', '2', '10–15', 60, 'Não balance; controle a pelve.', 'https://musclewiki.com/pt-br/directory')
              ]
            },
            {
              id: 'w_jul_e',
              label: 'E - Sexta',
              focus: 'Superiores III • Braços em destaque (14 séries)',
              exercises: [
                mkEx('ex_jul_25', 'Supino máquina convergente', 'Peito', '2', '8–12', 120, 'Contração controlada, sem perder a posição.', 'https://musclewiki.com/exercise/machine-chest-press'),
                mkEx('ex_jul_26', 'Remada baixa com triângulo', 'Costas', '2', '8–12', 120, 'Tronco estável; cotovelos próximos ao corpo.', 'https://musclewiki.com/exercise/machine-seated-cable-row'),
                mkEx('ex_jul_27', 'Rosca inclinada com halteres', 'Bíceps', '3', '8–12', 90, 'Evite mover os ombros para ajudar a subida.', 'https://musclewiki.com/pt-br/directory'),
                mkEx('ex_jul_28', 'Tríceps barra reta na polia', 'Tríceps', '3', '8–12', 90, 'Punhos alinhados e cotovelos estáveis.', 'https://musclewiki.com/exercise/cable-rope-pushdown'),
                mkEx('ex_jul_29', 'Elevação lateral na polia', 'Ombro Lateral', '2', '12–20', 75, 'Movimento controlado, sem impulso.', 'https://musclewiki.com/exercise/dumbbell-lateral-raise'),
                mkEx('ex_jul_30', 'Abdominal na polia', 'Abdômen', '2', '10–15', 60, 'Flexione o tronco, não apenas os quadris.', 'https://musclewiki.com/pt-br/directory')
              ]
            }
          ]
        },

        /* ==================== 5. JHONATA ==================== */
        {
          id: 'stu_jhonata',
          slug: 'jhonata',
          name: 'Jhonata',
          goal: 'Hipertrofia',
          frequency: 'Divisão A / B / C1 / C2',
          notes: 'Priorizar execução controlada e amplitude completa. Anotar a carga utilizada em cada exercício para acompanhar sua evolução semana a semana.',
          updatedAt: today,
          workouts: [
            {
              id: 'w_jho_a',
              label: 'Ficha A',
              focus: 'Peito, Ombros e Tríceps',
              exercises: [
                mkEx('ex_jho_1', 'Supino inclinado 30° com halteres', 'Peito Superior', '4', '8 a 10', 90, '', 'https://musclewiki.com/exercise/dumbbell-incline-bench-press'),
                mkEx('ex_jho_2', 'Supino reto com halteres', 'Peito', '3', '8 a 12', 90, '', 'https://musclewiki.com/exercise/barbell-bench-press'),
                mkEx('ex_jho_3', 'Crucifixo inclinado 30°', 'Peito Superior', '3', '10 a 15', 75, '', 'https://musclewiki.com/exercise/machine-pec-fly'),
                mkEx('ex_jho_4', 'Voador', 'Peito', '3', '10 a 15', 60, '', 'https://musclewiki.com/exercise/machine-pec-fly'),
                mkEx('ex_jho_5', 'Desenvolvimento com halteres ou máquina', 'Ombros', '3', '8 a 12', 90, '', 'https://musclewiki.com/exercise/dumbbell-seated-overhead-press'),
                mkEx('ex_jho_6', 'Elevação lateral com halteres', 'Ombro Lateral', '4', '10 a 15', 60, '', 'https://musclewiki.com/exercise/dumbbell-lateral-raise'),
                mkEx('ex_jho_7', 'Tríceps testa na polia', 'Tríceps', '3', '10 a 12', 60, '', 'https://musclewiki.com/exercise/cable-rope-pushdown'),
                mkEx('ex_jho_8', 'Tríceps barra W', 'Tríceps', '3', '10 a 15', 60, '', 'https://musclewiki.com/exercise/cable-rope-pushdown')
              ]
            },
            {
              id: 'w_jho_b',
              label: 'Ficha B',
              focus: 'Costas, Bíceps e Abdômen',
              exercises: [
                mkEx('ex_jho_9', 'Pulley frontal pegada neutra', 'Costas', '4', '8 a 12', 90, '', 'https://musclewiki.com/exercise/neutral-pulldown'),
                mkEx('ex_jho_10', 'Remada curvada', 'Costas', '4', '8 a 10', 90, '', 'https://musclewiki.com/exercise/barbell-bent-over-row'),
                mkEx('ex_jho_11', 'Remada serrote', 'Costas', '3', '8 a 12', 75, '', 'https://musclewiki.com/exercise/dumbbell-row-unilateral'),
                mkEx('ex_jho_12', 'Crucifixo invertido', 'Posterior de Ombro', '3', '12 a 15', 60, '', 'https://musclewiki.com/pt-br/directory'),
                mkEx('ex_jho_13', 'Rosca direta', 'Bíceps', '4', '8 a 12', 60, '', 'https://musclewiki.com/exercise/barbell-curl'),
                mkEx('ex_jho_14', 'Rosca inclinada 45° com halteres', 'Bíceps', '3', '10 a 12', 60, '', 'https://musclewiki.com/pt-br/directory'),
                mkEx('ex_jho_15', 'Abdominal na polia', 'Abdômen', '4', '12 a 15', 60, '', 'https://musclewiki.com/pt-br/directory'),
                mkEx('ex_jho_16', 'Elevação de pernas', 'Abdômen Infra', '3', 'Até a falha', 60, '', 'https://musclewiki.com/pt-br/directory')
              ]
            },
            {
              id: 'w_jho_c1',
              label: 'Ficha C1',
              focus: 'Pernas • Ênfase em Quadríceps e Panturrilha',
              exercises: [
                mkEx('ex_jho_17', 'Agachamento livre ou Hack', 'Quadríceps', '4', '8 a 10', 120, '', 'https://musclewiki.com/exercise/barbell-squat'),
                mkEx('ex_jho_18', 'Leg press 45°', 'Quadríceps', '3', '10 a 12', 90, '', 'https://musclewiki.com/exercise/machine-leg-press'),
                mkEx('ex_jho_19', 'Cadeira extensora', 'Quadríceps', '4', '12 a 15', 75, '', 'https://musclewiki.com/exercise/machine-leg-extension'),
                mkEx('ex_jho_20', 'Stiff', 'Posterior / Glúteos', '4', '8 a 10', 90, '', 'https://musclewiki.com/exercise/dumbbell-romanian-deadlift'),
                mkEx('ex_jho_21', 'Mesa flexora', 'Posterior de Coxa', '4', '10 a 12', 75, '', 'https://musclewiki.com/exercise/machine-hamstring-curl'),
                mkEx('ex_jho_22', 'Panturrilha em pé', 'Panturrilha', '4', '10 a 12', 60, '', 'https://musclewiki.com/exercise/machine-standing-calf-raises'),
                mkEx('ex_jho_23', 'Panturrilha sentado', 'Panturrilha', '3', '10 a 12', 60, '', 'https://musclewiki.com/exercise/machine-seated-calf-raises')
              ]
            },
            {
              id: 'w_jho_c2',
              label: 'Ficha C2',
              focus: 'Pernas • Posteriores, Glúteos e Estabilizadores',
              exercises: [
                mkEx('ex_jho_24', 'Cadeira flexora', 'Posterior de Coxa', '4', '10 a 12', 75, '', 'https://musclewiki.com/exercise/machine-seated-leg-curl'),
                mkEx('ex_jho_25', 'RDL', 'Posterior / Glúteos', '4', '8 a 10', 90, '', 'https://musclewiki.com/exercise/dumbbell-romanian-deadlift'),
                mkEx('ex_jho_26', 'Elevação pélvica', 'Glúteos', '4', '10 a 12', 90, '', 'https://musclewiki.com/exercise/barbell-hip-thrust'),
                mkEx('ex_jho_27', 'Agachamento barra guiada ou livre', 'Quadríceps / Glúteos', '4', '10 a 12', 120, '', 'https://musclewiki.com/exercise/barbell-squat'),
                mkEx('ex_jho_28', 'Banco abdutor', 'Glúteo Médio', '3', '12 a 15', 60, '', 'https://musclewiki.com/exercise/machine-hip-abduction'),
                mkEx('ex_jho_29', 'Banco adutor', 'Adutores', '3', '12 a 15', 60, '', 'https://musclewiki.com/pt-br/directory')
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
