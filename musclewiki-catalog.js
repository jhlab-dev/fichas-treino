/* ==========================================================================
   TreinoPro — Catálogo Verificado de Exercícios do MuscleWiki (PT-BR)
   ========================================================================== */

(function (global) {
  'use strict';

  const MUSCLEWIKI_DIRECTORY_PT = 'https://musclewiki.com/pt-br/directory';
  const MUSCLEWIKI_HOME_PT = 'https://musclewiki.com/pt-br';

  const CATALOG = [
    {
      name: 'Supino Reto com Barra',
      enName: 'Barbell Bench Press',
      muscle: 'Peito',
      equipment: 'Barra',
      url: 'https://musclewiki.com/exercise/barbell-bench-press',
      defaultRest: 90,
      tip: 'Escápulas retraídas, pés firmes no chão e descida controlada até o peito.'
    },
    {
      name: 'Supino Inclinado com Halteres',
      enName: 'Dumbbell Incline Bench Press',
      muscle: 'Peito Superior',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-incline-bench-press',
      defaultRest: 75,
      tip: 'Banco em 30 graus, alongar bem na descida sem perder a estabilidade dos ombros.'
    },
    {
      name: 'Crucifixo na Máquina (Peck Deck)',
      enName: 'Machine Pec Fly',
      muscle: 'Peito',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-pec-fly',
      defaultRest: 60,
      tip: 'Manter leve flexão dos cotovelos e segurar 1 segundo na contração máxima.'
    },
    {
      name: 'Elevação Lateral com Halteres',
      enName: 'Dumbbell Lateral Raise',
      muscle: 'Ombro Lateral',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-lateral-raise',
      defaultRest: 60,
      tip: 'Subir até a linha dos ombros com controle, evitando balançar o tronco.'
    },
    {
      name: 'Desenvolvimento com Halteres Sentado',
      enName: 'Dumbbell Seated Overhead Press',
      muscle: 'Ombros',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-seated-overhead-press',
      defaultRest: 75,
      tip: 'Abdômen firme para não arquear a lombar durante a subida.'
    },
    {
      name: 'Tríceps Pulley com Corda',
      enName: 'Cable Rope Pushdown',
      muscle: 'Tríceps',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-rope-pushdown',
      defaultRest: 60,
      tip: 'Cotovelos fixos junto ao tronco e abrir a corda no final da extensão.'
    },
    {
      name: 'Puxada Frontal Aberta',
      enName: 'Machine Pulldown',
      muscle: 'Costas',
      equipment: 'Polia / Máquina',
      url: 'https://musclewiki.com/exercise/machine-pulldown',
      defaultRest: 90,
      tip: 'Puxar trazendo os cotovelos para baixo com peito aberto.'
    },
    {
      name: 'Puxada Supinada',
      enName: 'Underhand Pulldown',
      muscle: 'Costas / Bíceps',
      equipment: 'Polia / Máquina',
      url: 'https://musclewiki.com/exercise/underhand-pulldown',
      defaultRest: 75,
      tip: 'Pegada na largura dos ombros com palmas voltadas para você.'
    },
    {
      name: 'Remada Curvada com Barra',
      enName: 'Barbell Bent Over Row',
      muscle: 'Costas',
      equipment: 'Barra',
      url: 'https://musclewiki.com/exercise/barbell-bent-over-row',
      defaultRest: 90,
      tip: 'Coluna neutra, core travado e puxar a barra em direção ao umbigo.'
    },
    {
      name: 'Remada Baixa Triângulo',
      enName: 'Machine Seated Cable Row',
      muscle: 'Dorsais',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/machine-seated-cable-row',
      defaultRest: 75,
      tip: 'Fechar bem as escápulas sem jogar o tronco excessivamente para trás.'
    },
    {
      name: 'Remada Unilateral com Halter',
      enName: 'Dumbbell Row Unilateral',
      muscle: 'Costas',
      equipment: 'Halter',
      url: 'https://musclewiki.com/exercise/dumbbell-row-unilateral',
      defaultRest: 60,
      tip: 'Trazer o halter em direção ao quadril mantendo o ombro estável.'
    },
    {
      name: 'Rosca Direta com Barra',
      enName: 'Barbell Curl',
      muscle: 'Bíceps',
      equipment: 'Barra',
      url: 'https://musclewiki.com/exercise/barbell-curl',
      defaultRest: 60,
      tip: 'Cotovelos fixos ao lado do corpo e descida lenta.'
    },
    {
      name: 'Rosca Martelo com Halteres',
      enName: 'Dumbbell Hammer Curl',
      muscle: 'Bíceps / Antebraço',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-hammer-curl',
      defaultRest: 60,
      tip: 'Pegada neutra (palmas frente a frente) sem roubar com a lombar.'
    },
    {
      name: 'Agachamento Livre com Barra',
      enName: 'Barbell Squat',
      muscle: 'Quadríceps / Glúteos',
      equipment: 'Barra',
      url: 'https://musclewiki.com/exercise/barbell-squat',
      defaultRest: 120,
      tip: 'Joelhos alinhados à ponta dos pés e coluna firme em toda a amplitude.'
    },
    {
      name: 'Leg Press 45°',
      enName: 'Machine Leg Press',
      muscle: 'Quadríceps',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-leg-press',
      defaultRest: 90,
      tip: 'Não travar os joelhos no topo e manter o quadril colado no encosto.'
    },
    {
      name: 'Mesa Flexora',
      enName: 'Machine Hamstring Curl',
      muscle: 'Posterior de Coxa',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-hamstring-curl',
      defaultRest: 75,
      tip: 'Quadril pressionado contra o banco durante toda a flexão.'
    },
    {
      name: 'Cadeira Flexora',
      enName: 'Machine Seated Leg Curl',
      muscle: 'Posterior de Coxa',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-seated-leg-curl',
      defaultRest: 60,
      tip: 'Retorno controlado em 3 segundos para maximizar o estímulo.'
    },
    {
      name: 'Elevação Pélvica com Barra',
      enName: 'Barbell Hip Thrust',
      muscle: 'Glúteos',
      equipment: 'Barra',
      url: 'https://musclewiki.com/exercise/barbell-hip-thrust',
      defaultRest: 90,
      tip: 'Queixo próximo ao peito e pausa de 1 a 2 segundos na contração máxima.'
    },
    {
      name: 'Stiff com Halteres',
      enName: 'Dumbbell Romanian Deadlift',
      muscle: 'Posterior / Glúteos',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-romanian-deadlift',
      defaultRest: 75,
      tip: 'Halteres rentes às pernas, quadril para trás e coluna sempre neutra.'
    },
    {
      name: 'Cadeira Abdutora',
      enName: 'Machine Hip Abduction',
      muscle: 'Glúteo Médio',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-hip-abduction',
      defaultRest: 60,
      tip: 'Abrir de forma controlada segurando brevemente no pico.'
    },
    {
      name: 'Panturrilha em Pé na Máquina',
      enName: 'Machine Standing Calf Raises',
      muscle: 'Panturrilha',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-standing-calf-raises',
      defaultRest: 45,
      tip: 'Amplitude completa com pausa de 1s embaixo e 1s em cima.'
    },
    {
      name: 'Prancha Isométrica',
      enName: 'Forearm Plank',
      muscle: 'Core / Abdômen',
      equipment: 'Peso Corporal',
      url: 'https://musclewiki.com/exercise/forearm-plank',
      defaultRest: 45,
      tip: 'Quadril alinhado com os ombros, glúteos e abdômen bem contraídos.'
    }
  ];

  function classifyVideoUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return { type: 'none', url: '' };

    // YouTube (watch, youtu.be, shorts, embed, live — suporta parâmetros antes de v=)
    const ytMatch = raw.match(
      /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
    );
    if (ytMatch) {
      return {
        type: 'youtube',
        url: raw,
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0`
      };
    }

    // Vimeo
    const vimeoMatch = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
    if (vimeoMatch) {
      return {
        type: 'vimeo',
        url: raw,
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`
      };
    }

    // Direct HTML5 video file
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(raw)) {
      return {
        type: 'mp4',
        url: raw
      };
    }

    // MuscleWiki page (verifica hostname real e normaliza barra final/parâmetros)
    let isMuscleWikiHost = false;
    let pathname = '';
    try {
      const parsed = new URL(raw);
      const host = parsed.hostname.toLowerCase();
      isMuscleWikiHost = host === 'musclewiki.com' || host.endsWith('.musclewiki.com');
      pathname = parsed.pathname.toLowerCase().replace(/\/+$/, '');
    } catch (e) {
      isMuscleWikiHost = /^https?:\/\/(?:www\.)?musclewiki\.com(?:\/|$)/i.test(raw);
    }

    if (isMuscleWikiHost) {
      const cleanRaw = raw.toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '');
      const slugMatch = pathname.match(/\/exercise\/([^/]+)$/i);
      const item =
        CATALOG.find(c => c.url.toLowerCase().replace(/\/+$/, '') === cleanRaw) ||
        (slugMatch
          ? CATALOG.find(c => c.url.toLowerCase().endsWith('/exercise/' + slugMatch[1]))
          : null) ||
        null;
      return {
        type: 'musclewiki',
        url: raw,
        catalogItem: item
      };
    }

    return {
      type: 'external',
      url: raw
    };
  }

  function findMatchByName(exerciseName) {
    const norm = String(exerciseName || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!norm) return null;
    return (
      CATALOG.find(item => {
        const n = item.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        return n === norm || n.includes(norm) || norm.includes(n);
      }) || null
    );
  }

  global.MuscleWikiCatalog = {
    DIRECTORY_PT: MUSCLEWIKI_DIRECTORY_PT,
    HOME_PT: MUSCLEWIKI_HOME_PT,
    CATALOG,
    classifyVideoUrl,
    findMatchByName
  };
})(window);
