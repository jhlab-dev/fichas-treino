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
    },
    {
      name: 'Supino Reto na Máquina',
      enName: 'Machine Chest Press',
      muscle: 'Peito',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-chest-press',
      defaultRest: 90,
      tip: 'Escápulas estáveis e amplitude confortável sem desconforto articular.'
    },
    {
      name: 'Puxada à Frente Pegada Neutra',
      enName: 'Neutral Pulldown',
      muscle: 'Costas',
      equipment: 'Polia / Máquina',
      url: 'https://musclewiki.com/exercise/neutral-pulldown',
      defaultRest: 90,
      tip: 'Trazer à região alta do peito conduzindo os cotovelos para baixo.'
    },
    {
      name: 'Remada Articulada com Apoio',
      enName: 'Machine Plate Loaded Row',
      muscle: 'Costas',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-plate-loaded-row',
      defaultRest: 90,
      tip: 'Peito apoiado, evitando impulsionar o tronco.'
    },
    {
      name: 'Desenvolvimento de Ombros Máquina',
      enName: 'Machine Overhand Overhead Press',
      muscle: 'Ombros',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-overhand-overhead-press',
      defaultRest: 75,
      tip: 'Amplitude confortável sem elevar excessivamente os ombros.'
    },
    {
      name: 'Rosca na Polia com Barra W',
      enName: 'Cable Bar Curl',
      muscle: 'Bíceps',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-bar-curl',
      defaultRest: 60,
      tip: 'Cotovelos estáveis ao lado do tronco sem balançar o corpo.'
    },
    {
      name: 'Rosca Martelo na Polia',
      enName: 'Cable Rope Hammer Curl',
      muscle: 'Bíceps / Antebraço',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-rope-hammer-curl',
      defaultRest: 60,
      tip: 'Pegada neutra com corda, evitando compensação com o tronco.'
    },
    {
      name: 'Agachamento Hack',
      enName: 'Machine Hack Squat',
      muscle: 'Quadríceps',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-hack-squat',
      defaultRest: 120,
      tip: 'Costas apoiadas, joelhos alinhados e descida controlada.'
    },
    {
      name: 'Cadeira Extensora',
      enName: 'Machine Leg Extension',
      muscle: 'Quadríceps',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-leg-extension',
      defaultRest: 75,
      tip: 'Movimento controlado sem dar trancos na subida.'
    },
    {
      name: 'Flexora em Pé na Máquina',
      enName: 'Machine Standing Hamstring Curl',
      muscle: 'Posterior de Coxa',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-standing-hamstring-curl',
      defaultRest: 75,
      tip: 'Execução unilateral com apoio estável e retorno controlado.'
    },
    {
      name: 'Elevação Pélvica na Máquina',
      enName: 'Machine Hip Thrust',
      muscle: 'Glúteos',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-hip-thrust',
      defaultRest: 90,
      tip: 'Elevar o quadril sem hiperextender a lombar no topo.'
    },
    {
      name: 'Leg Press Unilateral',
      enName: 'Machine Single Leg Leg Press',
      muscle: 'Quadríceps / Glúteos',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-single-leg-leg-press',
      defaultRest: 75,
      tip: 'Mesma amplitude em ambos os lados sem inclinar a pelve.'
    },
    {
      name: 'Panturrilha Sentada',
      enName: 'Machine Seated Calf Raises',
      muscle: 'Panturrilha',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-seated-calf-raises',
      defaultRest: 60,
      tip: 'Controlar o início e o final de cada repetição sem quicar.'
    },
    {
      name: 'Supino Reto com Halteres',
      enName: 'Dumbbell Bench Press',
      muscle: 'Peito',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-bench-press',
      defaultRest: 90,
      tip: 'Escápulas retraídas, pés firmes no chão e descida controlada até a linha do peito.'
    },
    {
      name: 'Crucifixo Inclinado com Halteres',
      enName: 'Dumbbell Incline Chest Flys',
      muscle: 'Peito Superior',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-incline-chest-flys',
      defaultRest: 75,
      tip: 'Banco em 30 graus, leve flexão nos cotovelos e abertura controlada sem sobrecarregar os ombros.'
    },
    {
      name: 'Stiff com Barra',
      enName: 'Barbell Stiff Leg Deadlifts',
      muscle: 'Posterior / Glúteos',
      equipment: 'Barra',
      url: 'https://musclewiki.com/exercise/barbell-stiff-leg-deadlifts',
      defaultRest: 90,
      tip: 'Barra rente às pernas, quadril para trás e coluna sempre neutra.'
    },
    {
      name: 'Levantamento Terra Romeno / RDL com Barra',
      enName: 'Barbell Romanian Deadlift',
      muscle: 'Posterior / Glúteos',
      equipment: 'Barra',
      url: 'https://musclewiki.com/exercise/barbell-romanian-deadlift',
      defaultRest: 90,
      tip: 'Joelhos semiflexionados, quadril para trás com controle e coluna firme.'
    },
    {
      name: 'Tríceps Pulley na Barra',
      enName: 'Cable Bar Pushdown',
      muscle: 'Tríceps',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-bar-pushdown',
      defaultRest: 60,
      tip: 'Cotovelos fixos ao lado do tronco e punhos alinhados durante toda a extensão.'
    },
    {
      name: 'Tríceps Testa na Polia',
      enName: 'Cable Rope Skullcrusher',
      muscle: 'Tríceps',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-rope-skullcrusher',
      defaultRest: 60,
      tip: 'Cotovelos estáveis apontados para frente e extensão completa com controle.'
    },
    {
      name: 'Tríceps Francês na Polia',
      enName: 'Cable Rope Overhead Tricep Extension',
      muscle: 'Tríceps',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-rope-overhead-tricep-extension',
      defaultRest: 75,
      tip: 'Cotovelos próximos à cabeça, abdômen firme e extensão controlada acima da cabeça.'
    },
    {
      name: 'Elevação Lateral na Polia',
      enName: 'Cable Low Single Arm Lateral Raise',
      muscle: 'Ombro Lateral',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-low-single-arm-lateral-raise',
      defaultRest: 60,
      tip: 'Tensão constante no cabo; elevar até a linha do ombro sem balançar o tronco.'
    },
    {
      name: 'Crucifixo Inverso na Máquina',
      enName: 'Machine Reverse Fly',
      muscle: 'Posterior de Ombro',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-reverse-fly',
      defaultRest: 60,
      tip: 'Peito apoiado no encosto, focar deltoide posterior sem encolher os ombros.'
    },
    {
      name: 'Rosca Direta com Barra W',
      enName: 'EZ Bar Curl',
      muscle: 'Bíceps',
      equipment: 'Barra W',
      url: 'https://musclewiki.com/exercise/ez-bar-curl',
      defaultRest: 60,
      tip: 'Pegada confortável nos punhos, cotovelos estáveis e descida controlada.'
    },
    {
      name: 'Rosca Scott com Barra W',
      enName: 'EZ Bar Preacher Curl',
      muscle: 'Bíceps',
      equipment: 'Barra W',
      url: 'https://musclewiki.com/exercise/ez-bar-preacher-curl',
      defaultRest: 75,
      tip: 'Braços bem apoiados no banco Scott e controle total no final da descida.'
    },
    {
      name: 'Rosca Inclinada com Halteres',
      enName: 'Dumbbell Incline Curl',
      muscle: 'Bíceps',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-incline-curl',
      defaultRest: 75,
      tip: 'Banco inclinado a ~45°, cotovelos atrás da linha do tronco sem usar impulso dos ombros.'
    },
    {
      name: 'Abdominal na Máquina',
      enName: 'Machine Crunch',
      muscle: 'Abdômen',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-crunch',
      defaultRest: 60,
      tip: 'Priorizar a flexão da coluna torácica sem puxar o peso com os braços.'
    },
    {
      name: 'Abdominal na Polia',
      enName: 'Cable Rope Kneeling Crunch',
      muscle: 'Abdômen',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-rope-kneeling-crunch',
      defaultRest: 60,
      tip: 'Flexionar o tronco levando as costelas em direção à pelve, sem apenas dobrar o quadril.'
    },
    {
      name: 'Elevação de Joelhos na Barra',
      enName: 'Hanging Knee Raises',
      muscle: 'Abdômen',
      equipment: 'Peso Corporal',
      url: 'https://musclewiki.com/exercise/hanging-knee-raises',
      defaultRest: 60,
      tip: 'Evitar balanço e fazer leve retroversão pélvica no topo do movimento.'
    },
    {
      name: 'Elevação de Pernas',
      enName: 'Laying Leg Raises',
      muscle: 'Abdômen Infra',
      equipment: 'Peso Corporal',
      url: 'https://musclewiki.com/exercise/laying-leg-raises',
      defaultRest: 60,
      tip: 'Manter a lombar apoiada no colchonete e controlar a descida das pernas.'
    },
    {
      name: 'Cadeira Adutora',
      enName: 'Machine Hip Adduction',
      muscle: 'Adutores',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-hip-adduction',
      defaultRest: 60,
      tip: 'Lombar apoiada no banco, fechamento controlado com pausa de 1s e abertura lenta.'
    },
    {
      name: 'Coice na Máquina',
      enName: 'Machine Glute Kickback',
      muscle: 'Glúteos',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-glute-kickback',
      defaultRest: 75,
      tip: 'Estender o quadril com controle e segurar 1s no topo sem arquear a lombar.'
    },
    {
      name: 'Agachamento no Smith / Barra Guiada',
      enName: 'Smith Machine Squat',
      muscle: 'Quadríceps / Glúteos',
      equipment: 'Smith / Máquina',
      url: 'https://musclewiki.com/exercise/smith-machine-squat',
      defaultRest: 120,
      tip: 'Pés levemente à frente da linha da barra, tronco firme e amplitude confortável.'
    },
    {
      name: 'Coice na Polia',
      enName: 'Cable Standing Straight Leg Glute Kickback',
      muscle: 'Glúteos',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-standing-straight-leg-glute-kickback',
      defaultRest: 60,
      tip: 'Core travado para proteger a lombar; estender o quadril com pausa de 1s na contração.'
    },
    {
      name: 'Abdução de Quadril na Polia',
      enName: 'Cable Standing Hip Abduction',
      muscle: 'Glúteo Médio',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-standing-hip-abduction',
      defaultRest: 60,
      tip: 'Tronco ereto apoiado na polia; abrir a perna lateralmente sem inclinar o tronco.'
    },
    {
      name: 'Agachamento Búlgaro com Halteres',
      enName: 'Dumbbell Bulgarian Split Squat',
      muscle: 'Quadríceps / Glúteos',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-bulgarian-split-squat',
      defaultRest: 75,
      tip: 'Tronco firme com leve inclinação à frente, joelho alinhado ao pé e descida controlada.'
    },
    {
      name: 'Afundo Reverso Alternado com Halteres',
      enName: 'Dumbbell Alternating Reverse Lunge',
      muscle: 'Glúteos / Quadríceps',
      equipment: 'Halteres',
      url: 'https://musclewiki.com/exercise/dumbbell-alternating-reverse-lunge',
      defaultRest: 75,
      tip: 'Passo controlado para trás mantendo coluna neutra e empurrando pelo calcanhar da perna da frente.'
    },
    {
      name: 'Face Pull na Polia com Corda',
      enName: 'Cable Rope Face Pulls',
      muscle: 'Posterior de Ombro / Postura',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-rope-face-pulls',
      defaultRest: 60,
      tip: 'Puxar a corda em direção à testa abrindo os cotovelos e rodando externamente os ombros.'
    },
    {
      name: 'Dead Bug / Inseto Morto',
      enName: 'Dead Bug',
      muscle: 'Core / Abdômen',
      equipment: 'Peso Corporal',
      url: 'https://musclewiki.com/exercise/dead-bug',
      defaultRest: 45,
      tip: 'Lombar suavemente pressionada contra o colchonete ao estender braço e perna opostos.'
    },
    {
      name: 'Pallof Press na Polia',
      enName: 'Cable Pallof Press',
      muscle: 'Core / Oblíquos',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-pallof-press',
      defaultRest: 45,
      tip: 'Empurrar o pegador à frente resistindo à rotação do tronco; segurar 2s na extensão.'
    },
    {
      name: 'Perdigueiro / Bird Dog',
      enName: 'Bird Dog',
      muscle: 'Estabilidade Lombar / Core',
      equipment: 'Peso Corporal',
      url: 'https://musclewiki.com/exercise/bird-dog',
      defaultRest: 45,
      tip: 'Estender braço e perna opostos mantendo pelve nivelada e abdômen firme; pausa de 2s.'
    },
    {
      name: 'Ponte de Glúteos no Solo',
      enName: 'Glute Bridge',
      muscle: 'Glúteos / Mobilidade',
      equipment: 'Peso Corporal',
      url: 'https://musclewiki.com/exercise/glute-bridge',
      defaultRest: 45,
      tip: 'Empurrar pelos calcanhares e contrair os glúteos por 2s sem hiperextender a lombar.'
    },
    {
      name: 'Prancha Lateral',
      enName: 'Side Plank',
      muscle: 'Oblíquos / Core Lateral',
      equipment: 'Peso Corporal',
      url: 'https://musclewiki.com/exercise/side-plank',
      defaultRest: 45,
      tip: 'Cotovelo abaixo do ombro, quadril elevado e corpo alinhado durante toda a isometria.'
    },
    {
      name: 'Remada Cavalinho / Articulada com Apoio',
      enName: 'Machine Plate Loaded T-Bar Row',
      muscle: 'Costas',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-plate-loaded-t-bar-row',
      defaultRest: 105,
      tip: 'Peito apoiado no suporte, evitar impulso com a lombar e completar a retração escapular.'
    },
    {
      name: 'Coice na Polia — Extensão de Quadril',
      enName: 'Cable Standing Glute Kickback',
      muscle: 'Glúteos',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-standing-glute-kickback',
      defaultRest: 75,
      tip: 'Tornozeleira no cabo baixo, tronco firme e extensão controlada do quadril sem arquear a lombar.'
    },
    {
      name: 'Abdominal na Polia Alta com Barra',
      enName: 'Cable Row Bar Kneeling Crunch',
      muscle: 'Abdômen',
      equipment: 'Cabo / Polia',
      url: 'https://musclewiki.com/exercise/cable-row-bar-kneeling-crunch',
      defaultRest: 60,
      tip: 'Flexionar a coluna levando as costelas em direção à pelve sem puxar com os braços.'
    },
    {
      name: 'Panturrilha no Leg Press',
      enName: 'Machine Horizontal Leg Press Calf Raise',
      muscle: 'Panturrilha',
      equipment: 'Máquina',
      url: 'https://musclewiki.com/exercise/machine-horizontal-leg-press-calf-raise',
      defaultRest: 75,
      tip: 'Amplitude completa no tornozelo sem travar os joelhos e com pausa controlada.'
    },
    {
      name: 'Bicicleta Ergométrica',
      enName: 'Stationary Bike',
      muscle: 'Cardio / Baixo Impacto',
      equipment: 'Cardio',
      url: 'https://musclewiki.com/exercise/stationary-bike',
      defaultRest: 0,
      tip: 'Manter cadência estável em intensidade leve a moderada, ajustando o selim na altura do quadril.'
    },
    {
      name: 'Caminhada na Esteira',
      enName: 'Treadmill Walk',
      muscle: 'Cardio / Sustentável',
      equipment: 'Cardio',
      url: 'https://musclewiki.com/exercise/treadmill-walk',
      defaultRest: 0,
      tip: 'Postura ereta, passada natural e ritmo moderado sustentável.'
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
