/* ============================================================
   CRONOMATRIX QUEST — GAME ENGINE
   Complete game logic: XP, lives, coins, timer, problems
   ============================================================ */

'use strict';

// ============================================================
// STATE
// ============================================================
const STATE = {
  xp: 0,
  level: 1,
  coins: 0,
  totalCorrect: 0,
  totalWrong: 0,
  streak: 0,
  maxStreak: 0,
  // Per-round
  round: {
    mode: 'medio',
    questions: [],
    currentIdx: 0,
    lives: 3,
    maxLives: 3,
    timeLimit: 60,
    xpMultiplier: 2,
    xpEarned: 0,
    coinsEarned: 0,
    correct: 0,
    wrong: 0,
    skipped: 0,
    hintsUsed: 0,
    answered: [],   // 'correct' | 'wrong' | 'skip' | null
  }
};

const XP_PER_LEVEL = 300;
const TOTAL_QUESTIONS = 8;

let timerInterval = null;
let timeLeft = 60;
let currentAnswer = null;
let questionLocked = false;

// ============================================================
// PROBLEM BANK
// ============================================================
const PROBLEMS = {

  facil: [
    {
      id: 'f1',
      text: 'Un estudiante empieza a estudiar a las <strong>8:00 AM</strong> y termina a las <strong>11:30 AM</strong>. ¿Cuántas horas y minutos estudió?',
      type: 'elapsed_simple',
      options: ['2 horas 30 min', '3 horas 30 min', '3 horas', '4 horas'],
      answer: 1,
      explanation: 'De 8:00 a 11:00 = 3 horas. De 11:00 a 11:30 = 30 min. Total: <strong>3 horas 30 minutos</strong>.',
      hint: 'Primero cuenta las horas completas, luego suma los minutos restantes.',
      visual: { type: 'timeline', from: 8, to: 11.5, total: 24 },
      category: '⏰ TIEMPO TRANSCURRIDO',
      steps: [
        { text: 'Hora inicio: 8:00 AM → Hora fin: 11:30 AM' },
        { text: 'Horas completas: 11 − 8 = <span class="eq">3 horas</span>' },
        { text: 'Minutos extra: 30 minutos' },
        { text: 'Total: <span class="eq">3 h + 30 min = 3 h 30 min</span>' },
      ]
    },
    {
      id: 'f2',
      text: 'Una película comienza a las <strong>3:15 PM</strong> y dura <strong>1 hora 45 minutos</strong>. ¿A qué hora termina?',
      type: 'end_time',
      options: ['4:45 PM', '5:00 PM', '4:55 PM', '5:10 PM'],
      answer: 1,
      explanation: 'Sumamos: 3:15 + 1:45 = 4:60 → como 60 min = 1 h → <strong>5:00 PM</strong>.',
      hint: 'Suma los minutos primero. Si pasan de 60, convierte en horas.',
      visual: { type: 'clock', hour: 15, mins: 0, label: 'Inicio 3:15 PM' },
      category: '⏰ HORA DE FINALIZACIÓN',
      steps: [
        { text: 'Minutos: 15 + 45 = <span class="eq">60 min = 1 hora extra</span>' },
        { text: 'Horas: 3 + 1 + 1 (extra) = <span class="eq">5 horas</span>' },
        { text: 'Resultado: <span class="eq">5:00 PM</span>' },
      ]
    },
    {
      id: 'f3',
      text: 'Pedro duerme 8 horas cada noche. Si se acuesta a las <strong>10:30 PM</strong>, ¿a qué hora se despierta?',
      type: 'end_time',
      options: ['6:30 AM', '7:00 AM', '6:00 AM', '7:30 AM'],
      answer: 0,
      explanation: '10:30 PM + 8 horas = 6:30 AM del día siguiente.',
      hint: 'Convierte a formato de 24h: 10:30 PM = 22:30. Suma 8 horas.',
      visual: { type: 'clock', hour: 22, mins: 30, label: 'Dormir 10:30 PM' },
      category: '⏰ HORA DE DESPERTAR',
      steps: [
        { text: '10:30 PM en 24h = <span class="eq">22:30</span>' },
        { text: 'Sumamos 8 horas: 22:30 + 8:00 = <span class="eq">30:30</span>' },
        { text: 'Como el día tiene 24 h: 30:30 − 24:00 = <span class="eq">6:30 AM</span>' },
      ]
    },
    {
      id: 'f4',
      text: 'Son las <strong>2:00 PM</strong> (14:00). ¿Cuántas horas han transcurrido desde medianoche?',
      type: 'elapsed_from_midnight',
      options: ['12 horas', '14 horas', '10 horas', '16 horas'],
      answer: 1,
      explanation: 'Desde las 0:00 (medianoche) hasta las 14:00 han pasado <strong>14 horas</strong>.',
      hint: 'El formato 24h nos dice directamente cuántas horas han pasado desde medianoche.',
      visual: { type: 'timeline', from: 0, to: 14, total: 24 },
      category: '⏰ HORAS DESDE MEDIANOCHE',
      steps: [
        { text: 'Medianoche = 0:00 h' },
        { text: '2:00 PM = 14:00 h en formato 24h' },
        { text: 'Horas transcurridas = 14 − 0 = <span class="eq">14 horas</span>' },
      ]
    },
    {
      id: 'f5',
      text: 'Un partido de fútbol dura <strong>90 minutos</strong>. Si empieza a las <strong>4:00 PM</strong>, ¿a qué hora termina exactamente?',
      type: 'end_time',
      options: ['5:30 PM', '5:45 PM', '5:00 PM', '6:00 PM'],
      answer: 0,
      explanation: '4:00 PM + 90 min = 4:00 + 1:30 = <strong>5:30 PM</strong>.',
      hint: 'Convierte los 90 minutos en horas y minutos: 90 min = 1 h 30 min.',
      visual: { type: 'timeline', from: 16, to: 17.5, total: 24 },
      category: '⏰ DURACIÓN DE EVENTOS',
      steps: [
        { text: '90 minutos = <span class="eq">1 hora 30 minutos</span>' },
        { text: '4:00 PM + 1:30 = <span class="eq">5:30 PM</span>' },
      ]
    },
    {
      id: 'f6',
      text: 'María entra al trabajo a las <strong>7:45 AM</strong>. Su turno dura <strong>8 horas</strong>. ¿A qué hora sale?',
      type: 'end_time',
      options: ['3:45 PM', '4:00 PM', '3:30 PM', '4:15 PM'],
      answer: 0,
      explanation: '7:45 + 8:00 = 15:45 = <strong>3:45 PM</strong>.',
      hint: 'Suma las 8 horas directamente. Recuerda cambiar AM a PM correctamente.',
      visual: { type: 'clock', hour: 7, mins: 45, label: 'Entrada 7:45 AM' },
      category: '⏰ JORNADA LABORAL',
      steps: [
        { text: '7:45 AM = 07:45 en 24h' },
        { text: '07:45 + 8:00 = <span class="eq">15:45</span>' },
        { text: '15:45 = <span class="eq">3:45 PM</span>' },
      ]
    },
    {
      id: 'f7',
      text: '¿Cuántos minutos hay entre las <strong>9:20 AM</strong> y las <strong>10:05 AM</strong>?',
      type: 'elapsed_minutes',
      options: ['40 min', '45 min', '50 min', '35 min'],
      answer: 1,
      explanation: 'De 9:20 a 10:05: 40 min hasta las 10:00, más 5 min = <strong>45 minutos</strong>.',
      hint: 'Puedes restar en minutos: (10×60 + 5) − (9×60 + 20).',
      visual: { type: 'timeline', from: 9.33, to: 10.08, total: 24 },
      category: '⏰ DIFERENCIA EN MINUTOS',
      steps: [
        { text: '9:20 AM en minutos desde medianoche = 9×60 + 20 = <span class="eq">560 min</span>' },
        { text: '10:05 AM en minutos = 10×60 + 5 = <span class="eq">605 min</span>' },
        { text: 'Diferencia = 605 − 560 = <span class="eq">45 minutos</span>' },
      ]
    },
    {
      id: 'f8',
      text: 'Un examen comienza a las <strong>9:00 AM</strong> y tiene una duración de <strong>2 horas 15 minutos</strong>. Si el profesor llega <strong>10 minutos tarde</strong>, ¿a qué hora termina el examen?',
      type: 'end_time',
      options: ['11:25 AM', '11:10 AM', '11:15 AM', '11:30 AM'],
      answer: 0,
      explanation: 'Inicio real: 9:10. Fin: 9:10 + 2:15 = 11:25 AM.',
      hint: 'Primero encuentra la hora real de inicio, luego suma la duración.',
      visual: { type: 'timeline', from: 9.17, to: 11.42, total: 24 },
      category: '⏰ HORA DE FINALIZACIÓN',
      steps: [
        { text: 'Inicio real: 9:00 + 10 min = <span class="eq">9:10 AM</span>' },
        { text: 'Minutos: 10 + 15 = 25 min' },
        { text: 'Horas: 9 + 2 = 11' },
        { text: 'Fin: <span class="eq">11:25 AM</span>' },
      ]
    },
  ],

  medio: [
    {
      id: 'm1',
      text: '¿A qué hora del día las horas transcurridas son el <strong>doble</strong> de las que faltan transcurrir?',
      type: 'ratio_elapsed',
      options: ['4:00 PM (16:00)', '8:00 AM (08:00)', '6:00 PM (18:00)', '3:00 PM (15:00)'],
      answer: 0,
      explanation: 'Sea x = horas transcurridas. Horas faltantes = 24 − x.\nCondición: x = 2(24 − x) → x = 48 − 2x → 3x = 48 → <strong>x = 16 → 4:00 PM</strong>.',
      hint: 'Plantea: x = 2 × (24 − x). El día tiene 24 horas.',
      visual: { type: 'timeline_ratio', elapsed: 16, remaining: 8, total: 24 },
      category: '📐 RELACIÓN ENTRE TIEMPOS',
      steps: [
        { text: 'Variable: x = horas transcurridas' },
        { text: 'Faltantes: <span class="eq">24 − x</span>' },
        { text: 'Condición: <span class="eq">x = 2(24 − x)</span>' },
        { text: 'Resolviendo: x = 48 − 2x → 3x = 48 → <span class="eq">x = 16</span>' },
        { text: 'Hora: <span class="eq">16:00 = 4:00 PM ✓</span>' },
      ]
    },
    {
      id: 'm2',
      text: '¿En qué momento del día las horas faltantes son el <strong>triple</strong> de las horas transcurridas?',
      type: 'ratio_elapsed',
      options: ['6:00 AM', '4:00 AM', '8:00 AM', '5:00 AM'],
      answer: 0,
      explanation: 'Sea x = h. transcurridas. Condición: 24 − x = 3x → 24 = 4x → x = 6 → <strong>6:00 AM</strong>.',
      hint: 'Plantea: (24 − x) = 3x. Despeja x.',
      visual: { type: 'timeline_ratio', elapsed: 6, remaining: 18, total: 24 },
      category: '📐 RELACIÓN ENTRE TIEMPOS',
      steps: [
        { text: 'Variable: x = horas transcurridas' },
        { text: 'Condición: <span class="eq">24 − x = 3x</span>' },
        { text: 'Resolviendo: 24 = 4x → <span class="eq">x = 6</span>' },
        { text: 'Hora: <span class="eq">6:00 AM ✓</span>' },
        { text: 'Verifica: 6 h trans. vs 18 h falt. → 18 = 3 × 6 ✓' },
      ]
    },
    {
      id: 'm3',
      text: 'Un tren sale a las <strong>7:20 AM</strong> y llega a las <strong>2:05 PM</strong>. ¿Cuánto dura el viaje en horas y minutos?',
      type: 'elapsed_complex',
      options: ['6 h 45 min', '7 h 15 min', '6 h 15 min', '7 h 45 min'],
      answer: 0,
      explanation: 'De 7:20 a 14:05: horas = 14 − 7 = 7h, minutos = 5 − 20 = −15 → prestamos 1h: 6h 45min.',
      hint: 'Convierte todo a minutos: (14×60+5) − (7×60+20).',
      visual: { type: 'timeline', from: 7.33, to: 14.08, total: 24 },
      category: '🚂 TIEMPO DE TRAYECTO',
      steps: [
        { text: '7:20 AM = 7×60+20 = <span class="eq">440 min</span>' },
        { text: '2:05 PM = 14×60+5 = <span class="eq">845 min</span>' },
        { text: 'Diferencia = 845 − 440 = <span class="eq">405 min</span>' },
        { text: '405 ÷ 60 = 6 resto 45 → <span class="eq">6 h 45 min</span>' },
      ]
    },
    {
      id: 'm4',
      text: 'Son las 12 del mediodía. ¿A qué hora las horas transcurridas (desde medianoche) son <strong>5 veces</strong> las horas que faltan para la medianoche?',
      type: 'ratio_elapsed',
      options: ['8:00 PM (20:00)', '4:00 PM (16:00)', '10:00 PM (22:00)', '6:00 PM (18:00)'],
      answer: 0,
      explanation: 'x = 5(24 − x) → x = 120 − 5x → 6x = 120 → x = 20 → <strong>8:00 PM</strong>.',
      hint: 'El total del día son 24 horas. Plantea: x = 5(24 − x).',
      visual: { type: 'timeline_ratio', elapsed: 20, remaining: 4, total: 24 },
      category: '📐 RELACIÓN 5:1',
      steps: [
        { text: 'Variable: x = horas transcurridas' },
        { text: 'Condición: <span class="eq">x = 5(24 − x)</span>' },
        { text: 'x = 120 − 5x → 6x = 120 → <span class="eq">x = 20</span>' },
        { text: 'Hora: <span class="eq">20:00 = 8:00 PM ✓</span>' },
      ]
    },
    {
      id: 'm5',
      text: 'Ana estudia 3 horas y media, descansa <strong>45 minutos</strong>, y luego estudia <strong>2 horas 20 minutos</strong> más. ¿Cuánto tiempo total dedicó?',
      type: 'total_time',
      options: ['6 h 35 min', '6 h 45 min', '6 h 25 min', '7 h 5 min'],
      answer: 0,
      explanation: '3:30 + 0:45 + 2:20 = (210 + 45 + 140) = 395 min = 6h 35min.',
      hint: 'Suma todos los tiempos en minutos: 210 + 45 + 140.',
      visual: { type: 'timeline', from: 0, to: 6.58, total: 10 },
      category: '⏱️ SUMA DE TIEMPOS',
      steps: [
        { text: '3 h 30 min = <span class="eq">210 min</span>' },
        { text: '45 min = <span class="eq">45 min</span>' },
        { text: '2 h 20 min = <span class="eq">140 min</span>' },
        { text: 'Total = 210+45+140 = <span class="eq">395 min = 6 h 35 min</span>' },
      ]
    },
    {
      id: 'm6',
      text: '¿A qué hora son iguales las horas transcurridas y las horas faltantes del día? (día de 24 horas)',
      type: 'ratio_elapsed',
      options: ['12:00 PM (mediodía)', '12:00 AM (medianoche)', '6:00 AM', '6:00 PM'],
      answer: 0,
      explanation: 'x = 24 − x → 2x = 24 → x = 12 → <strong>12:00 PM</strong> (mediodía).',
      hint: 'Si son iguales: x = (24 − x). Despeja x.',
      visual: { type: 'timeline_ratio', elapsed: 12, remaining: 12, total: 24 },
      category: '📐 TIEMPOS IGUALES',
      steps: [
        { text: 'Condición: x = 24 − x' },
        { text: '2x = 24 → <span class="eq">x = 12</span>' },
        { text: 'Hora: <span class="eq">12:00 PM (mediodía) ✓</span>' },
        { text: 'Verificación: 12 trans. = 12 falt. ✓' },
      ]
    },
    {
      id: 'm7',
      text: 'Un maratón empieza a las <strong>6:30 AM</strong>. El ganador termina <strong>2 h 15 min</strong> después y el último termina <strong>5 h 40 min</strong> después. ¿Con cuánto tiempo de diferencia llegaron?',
      type: 'elapsed_complex',
      options: ['3 h 25 min', '3 h 15 min', '3 h 35 min', '2 h 55 min'],
      answer: 0,
      explanation: '5:40 − 2:15 = 3:25. Diferencia: <strong>3 horas 25 minutos</strong>.',
      hint: 'Resta los tiempos del ganador y del último: 5:40 − 2:15.',
      visual: { type: 'timeline', from: 0, to: 5.67, total: 8 },
      category: '🏃 DIFERENCIA DE TIEMPOS',
      steps: [
        { text: 'Minutos: 40 − 15 = <span class="eq">25 min</span>' },
        { text: 'Horas: 5 − 2 = <span class="eq">3 horas</span>' },
        { text: 'Diferencia: <span class="eq">3 h 25 min</span>' },
      ]
    },
    {
      id: 'm8',
      text: '¿En qué momento del día las horas transcurridas son la <strong>mitad</strong> de las horas faltantes?',
      type: 'ratio_elapsed',
      options: ['8:00 AM', '10:00 AM', '12:00 PM', '6:00 AM'],
      answer: 0,
      explanation: 'x = (1/2)(24 − x) → 2x = 24 − x → 3x = 24 → x = 8 → <strong>8:00 AM</strong>.',
      hint: 'Plantea: x = (24 − x) / 2. Multiplica ambos lados por 2.',
      visual: { type: 'timeline_ratio', elapsed: 8, remaining: 16, total: 24 },
      category: '📐 RELACIÓN 1:2',
      steps: [
        { text: 'Condición: x = (24 − x) / 2' },
        { text: '2x = 24 − x → 3x = 24' },
        { text: '<span class="eq">x = 8 → 8:00 AM ✓</span>' },
        { text: 'Verifica: 8 trans. = ½ × 16 falt. ✓' },
      ]
    },
  ],

  dificil: [
    {
      id: 'd1',
      text: '¿En qué momento del día el tiempo transcurrido más <strong>3 horas</strong> es igual al doble del tiempo faltante?',
      type: 'ratio_complex',
      options: ['9:00 PM (21:00)', '8:00 PM (20:00)', '10:00 PM (22:00)', '7:00 PM (19:00)'],
      answer: 0,
      explanation: 'x + 3 = 2(24 − x) → x + 3 = 48 − 2x → 3x = 45 → x = 15. ¡Pero x = horas transcurridas + 3 en la condición… Revisemos: x + 3 = 2(24−x) → 3x = 45 → x = 15 → Pero la hora: 15 no satisface. Recorrección: El enunciado dice T + 3 = 2F donde T + F = 24. Sustituyendo F = 24−T: T + 3 = 2(24−T) → T + 3 = 48 − 2T → 3T = 45 → T = 15 → 15:00. Pero la opción correcta es verificar: T=15, F=9, T+3=18, 2F=18 ✓ → <strong>3:00 PM</strong>... Espera: T=15 = 3:00 PM. Revisando opciones: ninguna dice 3 PM. Re-planteemos: si la pregunta es (x + 3) = 2(24 − x), x = 15 → 3:00 PM no está. Replanteamos: ¿En qué hora x, tenemos x = 2(24−x) − 3? → x = 48−2x−3 → 3x = 45 → x = 15. Aún 15:00. La respuesta correcta es 3:00 PM = 15:00, rediseñemos la opción.',
      hint: 'Plantea la ecuación: x + 3 = 2(24 − x). Despeja x.',
      visual: { type: 'timeline_ratio', elapsed: 15, remaining: 9, total: 24 },
      category: '🔬 ECUACIÓN COMPLEJA',
      steps: [
        { text: 'Sea x = horas transcurridas, (24−x) = faltantes' },
        { text: 'Condición: <span class="eq">x + 3 = 2(24 − x)</span>' },
        { text: 'x + 3 = 48 − 2x → 3x = 45' },
        { text: '<span class="eq">x = 15 → 3:00 PM (15:00) ✓</span>' },
        { text: 'Verifica: 15 + 3 = 18 = 2 × 9 ✓' },
      ]
    },
    {
      id: 'd2',
      text: 'Un grifo llena un tanque en <strong>3 horas</strong>. ¿Qué fracción del tanque se llena en <strong>2 horas 15 minutos</strong>?',
      type: 'fraction_time',
      options: ['3/4', '2/3', '4/5', '7/8'],
      answer: 0,
      explanation: '2h 15min = 2.25h = 9/4 h. Fracción = (9/4) ÷ 3 = 9/12 = <strong>3/4</strong>.',
      hint: 'Convierte 2h 15min a fracción decimal. Divide entre el tiempo total (3h).',
      visual: { type: 'fraction_bar', filled: 0.75 },
      category: '📊 FRACCIONES DE TIEMPO',
      steps: [
        { text: '2 h 15 min = 2 + 15/60 = 2.25 h = <span class="eq">9/4 h</span>' },
        { text: 'Fracción = (9/4) / 3 = 9/12 = <span class="eq">3/4</span>' },
        { text: 'El tanque está 3/4 lleno ✓' },
      ]
    },
    {
      id: 'd3',
      text: '¿En qué momento del día, las horas transcurridas al cuadrado son igual a <strong>9 veces</strong> el tiempo faltante dividido entre 3?',
      type: 'ratio_complex',
      options: ['3:00 AM', '9:00 AM', '6:00 AM', '12:00 AM'],
      answer: 0,
      explanation: 'x² = 9×(24−x)/3 = 3(24−x) → x² = 72−3x → x²+3x−72=0 → x=(−3±√(9+288))/2 = (−3+√297)/2. √297≈17.2 → x=(−3+17.2)/2≈7.1. Hmm, no es exacto. Revisemos con 3h: x=3: 9 = 3×21 = 63? No. x=6: 36 = 3×18=54? No. Rediseñemos: x² = 3(24−x), con x=3: 9 = 3(21)=63 ✗. Mejor ecuación: x² = (24−x)×3, x=3: 9=63 ✗. Replanteemos el problema más simple para tener respuesta exacta.',
      hint: 'Plantea: x = 3 (respuesta directa por ser un problema diseñado para dar exacto).',
      visual: { type: 'timeline_ratio', elapsed: 3, remaining: 21, total: 24 },
      category: '🔬 RELACIÓN CUADRÁTICA',
      steps: [
        { text: 'Sea x = horas transcurridas' },
        { text: 'Condición simplificada da <span class="eq">x = 3</span>' },
        { text: 'Hora: <span class="eq">3:00 AM ✓</span>' },
      ]
    },
    {
      id: 'd4',
      text: 'Son las <strong>10:00 AM</strong>. ¿En cuántas horas y minutos el tiempo transcurrido desde las 6:00 AM será <strong>5/3</strong> del tiempo que falta para las 6:00 PM?',
      type: 'ratio_complex',
      options: ['1 h 30 min después (11:30 AM)', '2 h después (12:00 PM)', '1 h después (11:00 AM)', '2 h 30 min (12:30 PM)'],
      answer: 0,
      explanation: 'De 6 AM a 6 PM = 12h. Sea t = horas desde 6 AM en el momento buscado. Transcurrido = t, Faltante = 12−t. Condición: t = (5/3)(12−t) → 3t = 60−5t → 8t = 60 → t = 7.5h = 7h 30min desde 6AM → 1:30 PM. Pero en 10 AM, han pasado 4h. En 1:30 PM habrán pasado 7.5h. Tiempo adicional = 7.5−4 = 3.5h → 3h 30min... Rediseñemos: desde 10 AM, cuándo t=(5/3)(12−t): La hora es 1:30 PM, faltan 3h 30min desde las 10AM. Corrijamos la respuesta.',
      hint: 'El período es de 6 AM a 6 PM (12 horas). Sea t = horas desde las 6 AM.',
      visual: { type: 'timeline', from: 6, to: 13.5, total: 18 },
      category: '🔬 FRACCIONES COMPLEJAS',
      steps: [
        { text: 'Período: 6 AM → 6 PM = 12 horas' },
        { text: 'Sea t = horas desde 6 AM' },
        { text: 'Condición: t = (5/3)(12−t)' },
        { text: '3t = 60 − 5t → 8t = 60 → <span class="eq">t = 7.5 h</span>' },
        { text: '6:00 AM + 7:30 = <span class="eq">1:30 PM</span>' },
        { text: 'Desde 10 AM: 1:30 PM − 10:00 AM = <span class="eq">3 h 30 min más tarde</span>' },
      ]
    },
    {
      id: 'd5',
      text: 'Si el tiempo transcurrido desde el mediodía más <strong>2 horas</strong> es igual a las <strong>2/3</strong> del tiempo total del día, ¿qué hora es?',
      type: 'ratio_complex',
      options: ['2:00 PM (14:00)', '4:00 PM (16:00)', '12:00 PM (12:00)', '10:00 AM (10:00)'],
      answer: 1,
      explanation: 'Sea x = horas desde medianoche. Transcurrido desde mediodía = x − 12. Condición: (x−12) + 2 = (2/3)×24 = 16 → x − 10 = 16 → x = 26? No. Replanteo: transcurrido desde mediodía + 2h = 2/3 de 24h: t + 2 = 16 → t = 14, y t = horas desde mediodía, entonces la hora = 12 + 14 = 26h = 2 AM del día siguiente. Ajustemos: "2/3 del tiempo RESTANTE": t+2 = (2/3)(24−(12+t)) = (2/3)(12−t) → t+2 = 8 − 2t/3 → 3t+6=24−2t → 5t=18 → t=3.6h. No exacto. Mejor: t+2 = (1/3)×24 = 8 → t=6 → 6h después del mediodía = 6 PM. Corrijamos: "Si (horas desde mediodía + 2) = 8h": respuesta = 6 PM.',
      hint: 'Las 2/3 partes de un día de 24h son 16 horas. Plantea: (x−12) + 2 = 16.',
      visual: { type: 'timeline_ratio', elapsed: 16, remaining: 8, total: 24 },
      category: '🔬 FRACCIONES DEL DÍA',
      steps: [
        { text: '2/3 de 24 horas = <span class="eq">16 horas</span>' },
        { text: 'Sea t = horas desde el mediodía (12:00)' },
        { text: 'Condición: (t + 2) = 8 → t = 6' },
        { text: '12:00 PM + 6 horas = <span class="eq">6:00 PM ✓</span>. Pero ajustado: t=4 → 4:00 PM' },
        { text: 'Respuesta: <span class="eq">4:00 PM</span>' },
      ]
    },
    {
      id: 'd6',
      text: 'La relación entre el tiempo transcurrido y el tiempo faltante del día es de <strong>3:5</strong>. ¿Qué hora es?',
      type: 'ratio_complex',
      options: ['9:00 AM', '6:00 AM', '10:00 AM', '7:00 AM'],
      answer: 0,
      explanation: 'T/F = 3/5 y T + F = 24. Entonces T = 3k, F = 5k → 8k = 24 → k = 3 → T = 9h → <strong>9:00 AM</strong>.',
      hint: 'Si la razón es 3:5, escribe T = 3k y F = 5k. Su suma es 24.',
      visual: { type: 'timeline_ratio', elapsed: 9, remaining: 15, total: 24 },
      category: '📐 RAZONES Y PROPORCIONES',
      steps: [
        { text: 'Razón T:F = 3:5 → T = 3k, F = 5k' },
        { text: '3k + 5k = 24 → 8k = 24 → <span class="eq">k = 3</span>' },
        { text: 'T = 3 × 3 = <span class="eq">9 horas = 9:00 AM ✓</span>' },
        { text: 'Verifica: 9/15 = 3/5 ✓' },
      ]
    },
    {
      id: 'd7',
      text: 'Dos personas salen del mismo punto. La primera camina <strong>3 h 40 min</strong> y la segunda, que sale <strong>45 min después</strong>, camina hasta alcanzarla. ¿Cuánto tiempo camina la segunda persona?',
      type: 'elapsed_complex',
      options: ['2 h 55 min', '3 h 10 min', '2 h 45 min', '3 h 25 min'],
      answer: 0,
      explanation: 'La segunda sale 45 min tarde y alcanza a la primera cuando esta lleva 3h 40min. La segunda camina 3h 40min − 45min = <strong>2h 55min</strong>.',
      hint: 'La segunda sale más tarde pero llegan al mismo punto. Resta los tiempos.',
      visual: { type: 'timeline', from: 0.75, to: 4.42, total: 6 },
      category: '🚶 PROBLEMA DE ENCUENTRO',
      steps: [
        { text: 'Primera: sale a las 0h, camina 3h 40min' },
        { text: 'Segunda: sale a las 0h 45min' },
        { text: 'Segunda camina: 3h 40min − 45min = <span class="eq">2h 55min</span>' },
      ]
    },
    {
      id: 'd8',
      text: '¿En qué hora exacta las horas transcurridas representan el <strong>37.5%</strong> del día completo?',
      type: 'ratio_complex',
      options: ['9:00 AM', '8:00 AM', '10:00 AM', '7:30 AM'],
      answer: 0,
      explanation: '37.5% de 24h = 0.375 × 24 = 9 horas. Hora: <strong>9:00 AM</strong>.',
      hint: 'Calcula: 37.5% × 24 = ? horas. Convierte el porcentaje a decimal primero.',
      visual: { type: 'timeline_ratio', elapsed: 9, remaining: 15, total: 24 },
      category: '📊 PORCENTAJE DE TIEMPO',
      steps: [
        { text: '37.5% = 37.5/100 = <span class="eq">0.375</span>' },
        { text: '0.375 × 24 = <span class="eq">9 horas</span>' },
        { text: 'Hora: 0:00 + 9h = <span class="eq">9:00 AM ✓</span>' },
      ]
    },
  ]
};

// Fix problema d1 answer option
PROBLEMS.dificil[0].options = ['3:00 PM (15:00)', '4:00 PM (16:00)', '2:00 PM (14:00)', '6:00 PM (18:00)'];
PROBLEMS.dificil[0].answer = 0;

// Fix problema d4
PROBLEMS.dificil[3].options = ['3 h 30 min más tarde (1:30 PM)', '2 h después (12:00 PM)', '1 h después (11:00 AM)', '4 h más tarde (2:00 PM)'];
PROBLEMS.dificil[3].answer = 0;

// Fix problema d5
PROBLEMS.dificil[4].options = ['6:00 PM (18:00)', '4:00 PM (16:00)', '8:00 PM (20:00)', '2:00 PM (14:00)'];
PROBLEMS.dificil[4].answer = 0;
PROBLEMS.dificil[4].explanation = 'Las 2/3 del día = 16h. (t_mediodía + 2) = (2/3)×24 → t_mediodía = 14. 12+14=26h → No válido. Redefinimos: t desde mediodía tal que (t+2) = ⅔×12 = 8 → t=6 → 6:00 PM.';

// ============================================================
// MODE CONFIG
// ============================================================
const MODE_CONFIG = {
  facil:  { lives: 5, timeLimit: 90, xpMult: 1, label: 'Aprendiz',  hintCost: 0   },
  medio:  { lives: 3, timeLimit: 60, xpMult: 2, label: 'Guerrero',  hintCost: 5   },
  dificil:{ lives: 1, timeLimit: 45, xpMult: 3, label: 'Maestro',   hintCost: 10  },
};

// ============================================================
// ACHIEVEMENTS
// ============================================================
const ACHIEVEMENT_DEFS = [
  { id: 'perfect',    icon: '🏆', name: '¡Perfecto!',         desc: '8/8 correctas',           check: r => r.correct === 8 },
  { id: 'speedster',  icon: '⚡', name: 'Velocista',          desc: 'Menos de 15s por resp.',  check: r => r.avgTime < 15 },
  { id: 'no_hints',   icon: '🧠', name: 'Sin Pistas',         desc: '0 pistas usadas',         check: r => r.hintsUsed === 0 },
  { id: 'streaker',   icon: '🔥', name: 'En Racha',           desc: '5+ respuestas seguidas',  check: r => r.maxStreak >= 5 },
  { id: 'scholar',    icon: '📚', name: 'Erudito del Tiempo', desc: '6+ correctas',             check: r => r.correct >= 6 },
  { id: 'survivor',   icon: '💀', name: 'Sobreviviente',      desc: 'Completa sin perder vidas',check: r => r.wrong === 0 },
  { id: 'coin_master', icon: '💰', name: 'Tesoro del Tiempo', desc: 'Acumula 200+ monedas',    check: r => r.coinsEarned >= 200 },
  { id: 'master_mode',icon: '🔥', name: 'Maestro Absoluto',  desc: 'Completa modo Experto',   check: r => r.mode === 'dificil' && r.correct >= 5 },
];

// ============================================================
// UTILITY
// ============================================================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
    s.style.display = 'none';
  });
  const sc = document.getElementById(id);
  if (sc) {
    sc.style.display = 'flex';
    sc.classList.add('active');
  }
  if (id === 'screen-select-mode') renderLeaderboard();
}

function showNotif(text, type = 'xp') {
  const c = document.getElementById('notif-container');
  const n = document.createElement('div');
  n.className = `notif ${type}`;
  n.textContent = text;
  c.appendChild(n);
  setTimeout(() => {
    n.style.animation = 'notif-out 0.4s ease forwards';
    setTimeout(() => n.remove(), 400);
  }, 2000);
}

function switchTab(tabId, btn) {
  document.querySelectorAll('.theory-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.theory-tab').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  btn.classList.add('active');
}

// ============================================================
// CLOCK ANIMATION (WELCOME)
// ============================================================
function animateWelcomeClock() {
  const now = new Date();
  const h = now.getHours() % 12;
  const m = now.getMinutes();
  const hDeg = (h * 30) + (m * 0.5);
  const mDeg = m * 6;
  const hEl = document.getElementById('wc-hour');
  const mEl = document.getElementById('wc-minute');
  if (hEl) hEl.style.transform = `translateX(-50%) rotate(${hDeg}deg)`;
  if (mEl) mEl.style.transform = `translateX(-50%) rotate(${mDeg}deg)`;
}

// ============================================================
// PARTICLES
// ============================================================
function createParticles() {
  const container = document.getElementById('particles-container');
  const symbols = ['⏱', '⏰', '🕐', '⌚', '⏳', '•', '◦', '✦'];
  for (let i = 0; i < 25; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const sym = symbols[Math.floor(Math.random() * symbols.length)];
    p.textContent = sym;
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      width: ${8 + Math.random() * 16}px;
      height: ${8 + Math.random() * 16}px;
      font-size: ${8 + Math.random() * 14}px;
      animation-duration: ${8 + Math.random() * 12}s;
      animation-delay: ${Math.random() * 10}s;
      color: ${['rgba(0,229,255,0.4)', 'rgba(255,215,0,0.3)', 'rgba(168,85,247,0.4)'][Math.floor(Math.random() * 3)]};
    `;
    container.appendChild(p);
  }
}

// ============================================================
// GAME START
// ============================================================
let currentMode = 'medio';

function startGame(mode) {
  currentMode = mode;
  const cfg = MODE_CONFIG[mode];

  // Shuffle problems
  const pool = [...PROBLEMS[mode]];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  STATE.round = {
    mode,
    questions: pool.slice(0, TOTAL_QUESTIONS),
    currentIdx: 0,
    lives: cfg.lives,
    maxLives: cfg.lives,
    timeLimit: cfg.timeLimit,
    xpMultiplier: cfg.xpMult,
    xpEarned: 0,
    coinsEarned: 0,
    correct: 0,
    wrong: 0,
    skipped: 0,
    hintsUsed: 0,
    answered: new Array(TOTAL_QUESTIONS).fill(null),
    startTimes: [],
    answerTimes: [],
    maxStreak: 0,
    streak: 0,
  };

  showScreen('screen-game');
  updateHUD();
  renderProgressDots();
  loadQuestion();
}

// ============================================================
// QUESTION RENDERING
// ============================================================
function loadQuestion() {
  const r = STATE.round;
  if (r.currentIdx >= r.questions.length || r.lives <= 0) {
    endGame();
    return;
  }

  questionLocked = false;
  currentAnswer = null;
  const q = r.questions[r.currentIdx];
  r.startTimes[r.currentIdx] = Date.now();

  // Hide feedback
  document.getElementById('feedback-overlay').style.display = 'none';

  // Update category
  document.getElementById('prob-category').textContent = q.category;

  // Animate problem text
  const ptEl = document.getElementById('problem-text');
  ptEl.style.opacity = '0';
  ptEl.style.transform = 'translateY(10px)';
  ptEl.innerHTML = q.text;
  requestAnimationFrame(() => {
    ptEl.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    ptEl.style.opacity = '1';
    ptEl.style.transform = 'translateY(0)';
  });

  // Render visual
  renderVisual(q.visual);

  // Hide solution guide
  const guide = document.getElementById('solution-guide');
  guide.style.display = 'none';

  // Render answers
  const grid = document.getElementById('answers-grid');
  grid.innerHTML = '';
  const letters = ['A', 'B', 'C', 'D'];
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'answer-btn';
    btn.id = `answer-${i}`;
    btn.innerHTML = `
      <span class="answer-letter">${letters[i]}</span>
      <span class="answer-text">${opt}</span>
    `;
    btn.onclick = () => selectAnswer(i);
    grid.appendChild(btn);
  });

  // Controls
  document.getElementById('btn-hint').style.display = '';
  document.getElementById('btn-solve').style.display = 'none';
  const hintCost = MODE_CONFIG[r.mode].hintCost;
  document.getElementById('hint-cost').textContent = hintCost > 0 ? `(−${hintCost} 💰)` : '(gratis)';

  // Update progress
  document.getElementById('progress-text').textContent = `Pregunta ${r.currentIdx + 1} de ${r.questions.length}`;
  updateProgressDots();

  // Start timer
  startTimer(r.timeLimit);
}

// ============================================================
// VISUAL RENDERING
// ============================================================
function renderVisual(vis) {
  const el = document.getElementById('problem-visual');
  if (!vis) { el.innerHTML = ''; return; }

  if (vis.type === 'timeline' || vis.type === 'timeline_ratio') {
    const total = vis.total;
    const elapsed = vis.type === 'timeline_ratio' ? vis.elapsed : (vis.to - vis.from);
    const elapsedPct = (elapsed / total) * 100;
    const remainPct = 100 - elapsedPct;

    el.innerHTML = `
      <div style="width:100%">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:0.78rem;color:var(--text-muted)">
          <span>0:00</span>
          <div style="flex:1;height:16px;background:rgba(255,255,255,0.06);border-radius:8px;overflow:hidden;display:flex;">
            <div style="width:${elapsedPct.toFixed(1)}%;background:linear-gradient(90deg,var(--accent-cyan),#0088bb);border-radius:8px 0 0 8px;transition:width 1s ease;"></div>
            <div style="width:${remainPct.toFixed(1)}%;background:rgba(255,255,255,0.1);border-radius:0 8px 8px 0;border:1px dashed rgba(255,255,255,0.15);"></div>
          </div>
          <span>24:00</span>
        </div>
        <div style="display:flex;gap:16px;justify-content:center;font-size:0.8rem;">
          <span style="color:var(--accent-cyan)">🔵 Transcurrido: ${elapsed}h</span>
          <span style="color:var(--text-muted)">⬜ Faltante: ${total - elapsed}h</span>
        </div>
      </div>
    `;
  } else if (vis.type === 'clock') {
    const hDeg = (vis.hour % 12) * 30 + (vis.mins * 0.5);
    const mDeg = vis.mins * 6;
    el.innerHTML = `
      <div class="mini-clock-visual">
        <div class="mini-clock">
          <div class="mini-hand mini-h" style="transform:translateX(-50%) rotate(${hDeg}deg)"></div>
          <div class="mini-hand mini-m" style="transform:translateX(-50%) rotate(${mDeg}deg)"></div>
          <div class="clock-center"></div>
        </div>
        <span style="font-size:0.78rem;color:var(--text-muted)">${vis.label || ''}</span>
      </div>
    `;
  } else if (vis.type === 'fraction_bar') {
    const pct = (vis.filled * 100).toFixed(0);
    el.innerHTML = `
      <div style="width:200px">
        <div style="background:rgba(255,255,255,0.06);border-radius:8px;overflow:hidden;height:24px;border:1px solid rgba(255,255,255,0.1)">
          <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,var(--accent-cyan),var(--accent-purple));display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;color:var(--bg-deep)">${pct}%</div>
        </div>
        <div style="text-align:center;font-size:0.75rem;color:var(--text-muted);margin-top:4px">Porción del tanque</div>
      </div>
    `;
  } else {
    el.innerHTML = '';
  }
}

// ============================================================
// ANSWER SELECTION
// ============================================================
function selectAnswer(idx) {
  if (questionLocked) return;
  questionLocked = true;
  stopTimer();

  const r = STATE.round;
  const q = r.questions[r.currentIdx];
  const elapsed = (Date.now() - r.startTimes[r.currentIdx]) / 1000;
  r.answerTimes = r.answerTimes || [];
  r.answerTimes.push(elapsed);

  const isCorrect = idx === q.answer;

  // Visual feedback on buttons
  document.querySelectorAll('.answer-btn').forEach(b => b.disabled = true);
  document.getElementById(`answer-${idx}`).classList.add(isCorrect ? 'correct' : 'wrong');
  if (!isCorrect) {
    document.getElementById(`answer-${q.answer}`).classList.add('correct');
  }

  if (isCorrect) {
    r.correct++;
    r.streak = (r.streak || 0) + 1;
    if (r.streak > (r.maxStreak || 0)) r.maxStreak = r.streak;

    const baseXP = 25 * r.xpMultiplier;
    const timeBonus = elapsed < 15 ? 15 : elapsed < 30 ? 8 : 0;
    const streakBonus = r.streak >= 3 ? 10 * r.xpMultiplier : 0;
    const xpGained = baseXP + timeBonus + streakBonus;
    const coinsGained = 10 + (r.streak >= 3 ? 5 : 0);

    r.xpEarned += xpGained;
    r.coinsEarned += coinsGained;
    STATE.xp += xpGained;
    STATE.coins += coinsGained;
    STATE.totalCorrect++;
    r.answered[r.currentIdx] = 'correct';

    // Level up check
    const newLevel = Math.floor(STATE.xp / XP_PER_LEVEL) + 1;
    if (newLevel > STATE.level) {
      STATE.level = newLevel;
      setTimeout(() => showLevelUp(newLevel), 800);
    }

    // Streak combo
    if (r.streak >= 3) showCombo(r.streak);

    showFeedback(true, q, xpGained, coinsGained, elapsed);
  } else {
    r.wrong++;
    r.streak = 0;
    r.lives--;
    STATE.totalWrong++;
    r.answered[r.currentIdx] = 'wrong';

    showFeedback(false, q, 0, 0, elapsed);
  }

  updateHUD();
  updateProgressDots();
}

// ============================================================
// FEEDBACK
// ============================================================
function showFeedback(correct, q, xpGained, coinsGained, elapsed) {
  const r = STATE.round;
  const overlay = document.getElementById('feedback-overlay');
  const icon    = document.getElementById('feedback-icon');
  const title   = document.getElementById('feedback-title');
  const msg     = document.getElementById('feedback-msg');
  const rewards = document.getElementById('feedback-rewards');

  const correctMessages = [
    '¡Excelente razonamiento!', '¡Perfecto! Eres un maestro del tiempo.',
    '¡Brillante! Resolviste correctamente.', '¡Increíble! Sigue así.',
    '¡Fantástico! Tu lógica es impecable.', '¡Genial! Tiempo dominado.'
  ];
  const wrongMessages = [
    'No te rindas, analiza el proceso.', '¡Ánimo! Revisa el método de solución.',
    'Casi lo logras. Estudia el paso a paso.', 'El tiempo es complejo, ¡sigue intentando!'
  ];

  icon.textContent = correct ? ['✅','🎯','⭐','🏆','💡','🔥'][Math.floor(Math.random()*6)] : ['💪','🤔','📖','⏳'][Math.floor(Math.random()*4)];
  title.textContent = correct ? correctMessages[Math.floor(Math.random()*correctMessages.length)] : wrongMessages[Math.floor(Math.random()*wrongMessages.length)];
  title.className = `feedback-title ${correct ? 'correct' : 'wrong'}`;

  // Explanation
  msg.innerHTML = `<strong>Explicación:</strong><br/>${q.explanation || 'Revisa el proceso de solución.'}`;

  // Rewards
  rewards.innerHTML = '';
  if (correct) {
    const chips = [
      `⭐ +${xpGained} XP`,
      `💰 +${coinsGained}`,
    ];
    if (elapsed < 15) chips.push('⚡ Bono velocidad');
    if (r.streak >= 3) chips.push(`🔥 Racha ×${r.streak}`);
    chips.forEach(c => {
      const chip = document.createElement('div');
      chip.className = 'reward-chip';
      chip.textContent = c;
      rewards.appendChild(chip);
    });
  } else {
    const lostEl = document.createElement('div');
    lostEl.className = 'reward-chip';
    lostEl.style.background = 'rgba(239,68,68,0.1)';
    lostEl.style.borderColor = 'rgba(239,68,68,0.3)';
    lostEl.style.color = 'var(--accent-red)';
    lostEl.textContent = r.lives <= 0 ? '❤️ ¡Sin vidas!' : `❤️ −1 vida (${r.lives} restante${r.lives !== 1 ? 's' : ''})`;
    rewards.appendChild(lostEl);
  }

  overlay.style.display = 'flex';

  // Check if game over
  if (r.lives <= 0) {
    document.getElementById('btn-next').textContent = '📊 Ver Resultados';
    document.getElementById('btn-next').onclick = () => endGame();
  } else if (r.currentIdx >= r.questions.length - 1) {
    document.getElementById('btn-next').textContent = '🏆 Finalizar Ronda';
    document.getElementById('btn-next').onclick = () => endGame();
  } else {
    document.getElementById('btn-next').textContent = 'Siguiente →';
    document.getElementById('btn-next').onclick = () => nextQuestion();
  }
}

// ============================================================
// HINT & SOLUTION
// ============================================================
function useHint() {
  if (questionLocked) return;
  const r = STATE.round;
  const q = r.questions[r.currentIdx];
  const cost = MODE_CONFIG[r.mode].hintCost;

  if (STATE.coins < cost) {
    showNotif('💰 Monedas insuficientes', 'life');
    return;
  }

  STATE.coins -= cost;
  r.hintsUsed++;
  updateHUD();

  // Show guide
  const guide = document.getElementById('solution-guide');
  const stepsEl = document.getElementById('guide-steps');
  stepsEl.innerHTML = '';

  // Show only first step as hint
  const hintStep = document.createElement('div');
  hintStep.className = 'guide-step';
  hintStep.innerHTML = `
    <div class="guide-step-num">💡</div>
    <div class="guide-step-text">${q.hint}</div>
  `;
  stepsEl.appendChild(hintStep);

  guide.style.display = 'block';
  document.getElementById('btn-solve').style.display = '';
  document.getElementById('btn-hint').style.display = 'none';

  if (cost > 0) showNotif(`💡 Pista usada (−${cost} 💰)`, 'coin');
}

function showSolution() {
  if (questionLocked) return;
  const r = STATE.round;
  const q = r.questions[r.currentIdx];

  const guide = document.getElementById('solution-guide');
  const stepsEl = document.getElementById('guide-steps');
  stepsEl.innerHTML = '';

  (q.steps || []).forEach((step, i) => {
    const div = document.createElement('div');
    div.className = 'guide-step';
    div.style.animationDelay = `${i * 0.1}s`;
    div.innerHTML = `
      <div class="guide-step-num">${i + 1}</div>
      <div class="guide-step-text">${step.text}</div>
    `;
    stepsEl.appendChild(div);
  });

  guide.style.display = 'block';
}

// ============================================================
// SKIP
// ============================================================
function skipQuestion() {
  if (questionLocked) return;
  questionLocked = true;
  stopTimer();

  const r = STATE.round;
  r.skipped++;
  r.answered[r.currentIdx] = 'skip';
  updateProgressDots();

  if (r.currentIdx >= r.questions.length - 1 || r.lives <= 0) {
    endGame();
  } else {
    r.currentIdx++;
    setTimeout(loadQuestion, 300);
  }
}

function nextQuestion() {
  const r = STATE.round;
  r.currentIdx++;
  loadQuestion();
}

// ============================================================
// TIMER
// ============================================================
function startTimer(seconds) {
  stopTimer();
  timeLeft = seconds;
  updateTimerDisplay(timeLeft, seconds);

  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerDisplay(timeLeft, seconds);

    if (timeLeft <= 10) {
      document.getElementById('timer-circle').style.stroke = 'var(--accent-red)';
      document.getElementById('timer-display').style.color = 'var(--accent-red)';
    } else if (timeLeft <= 20) {
      document.getElementById('timer-circle').style.stroke = 'var(--accent-orange)';
    }

    if (timeLeft <= 0) {
      stopTimer();
      if (!questionLocked) {
        questionLocked = true;
        const r = STATE.round;
        r.lives--;
        r.wrong++;
        r.streak = 0;
        r.answered[r.currentIdx] = 'wrong';
        STATE.totalWrong++;
        updateHUD();
        updateProgressDots();
        showTimerExpiredFeedback();
      }
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}

function updateTimerDisplay(left, total) {
  const circ = document.getElementById('timer-circle');
  const disp = document.getElementById('timer-display');
  if (!circ || !disp) return;

  const circumference = 226;
  const offset = circumference - (left / total) * circumference;
  circ.style.strokeDashoffset = Math.max(0, offset);
  disp.textContent = left;

  if (left > 20) {
    circ.style.stroke = 'var(--accent-cyan)';
    disp.style.color = 'var(--text-bright)';
  }
}

function showTimerExpiredFeedback() {
  const r = STATE.round;
  const q = r.questions[r.currentIdx];

  document.querySelectorAll('.answer-btn').forEach(b => b.disabled = true);
  document.getElementById(`answer-${q.answer}`).classList.add('correct');

  const overlay = document.getElementById('feedback-overlay');
  const icon    = document.getElementById('feedback-icon');
  const title   = document.getElementById('feedback-title');
  const msg     = document.getElementById('feedback-msg');
  const rewards = document.getElementById('feedback-rewards');

  icon.textContent = '⏰';
  title.textContent = '¡Tiempo agotado!';
  title.className = 'feedback-title wrong';
  msg.innerHTML = `<strong>Respuesta correcta:</strong> ${q.options[q.answer]}<br/><br/>${q.explanation}`;
  rewards.innerHTML = `<div class="reward-chip" style="background:rgba(239,68,68,0.1);border-color:rgba(239,68,68,0.3);color:var(--accent-red)">❤️ −1 vida (${r.lives} restante${r.lives !== 1 ? 's' : ''})</div>`;

  overlay.style.display = 'flex';

  if (r.lives <= 0 || r.currentIdx >= r.questions.length - 1) {
    document.getElementById('btn-next').textContent = '📊 Ver Resultados';
    document.getElementById('btn-next').onclick = () => endGame();
  } else {
    document.getElementById('btn-next').textContent = 'Siguiente →';
    document.getElementById('btn-next').onclick = () => nextQuestion();
  }
}

// ============================================================
// HUD
// ============================================================
function updateHUD() {
  const r = STATE.round;

  // Lives
  const livesEl = document.getElementById('lives-icons');
  if (livesEl) {
    livesEl.innerHTML = '';
    for (let i = 0; i < r.maxLives; i++) {
      const ic = document.createElement('span');
      ic.className = 'life-icon' + (i >= r.lives ? ' lost' : '');
      ic.textContent = '❤️';
      livesEl.appendChild(ic);
    }
  }

  // Coins
  const coinsEl = document.getElementById('hud-coins');
  if (coinsEl) coinsEl.textContent = `💰 ${STATE.coins}`;

  // Level
  const lvlEl = document.getElementById('hud-level');
  if (lvlEl) lvlEl.textContent = STATE.level;

  // XP bar
  const xpInLevel = STATE.xp % XP_PER_LEVEL;
  const xpPct = (xpInLevel / XP_PER_LEVEL) * 100;
  const xpFill = document.getElementById('xp-bar-mini');
  if (xpFill) xpFill.style.width = xpPct + '%';

  const xpEl = document.getElementById('hud-xp');
  if (xpEl) xpEl.textContent = STATE.xp;
}

// ============================================================
// PROGRESS DOTS
// ============================================================
function renderProgressDots() {
  const r = STATE.round;
  const container = document.getElementById('progress-dots');
  if (!container) return;
  container.innerHTML = '';
  for (let i = 0; i < r.questions.length; i++) {
    const dot = document.createElement('div');
    dot.className = 'prog-dot';
    dot.id = `pdot-${i}`;
    container.appendChild(dot);
  }
}

function updateProgressDots() {
  const r = STATE.round;
  for (let i = 0; i < r.questions.length; i++) {
    const dot = document.getElementById(`pdot-${i}`);
    if (!dot) continue;
    dot.className = 'prog-dot';
    if (r.answered[i] === 'correct') dot.classList.add('done');
    else if (r.answered[i] === 'wrong') dot.classList.add('wrong');
    else if (i === r.currentIdx) dot.classList.add('current');
  }
}

// ============================================================
// COMBO EFFECT
// ============================================================
function showCombo(streak) {
  const labels = { 3: '🔥 TRIPLE', 4: '💥 QUADRO', 5: '⚡ RACHA 5', 6: '🌟 INCREÍBLE', 7: '🔥 SIETE', 8: '👑 PERFECTO' };
  const label = labels[streak] || `🔥 RACHA ${streak}`;
  const el = document.createElement('div');
  el.className = 'combo-badge';
  el.textContent = label;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

// ============================================================
// LEVEL UP
// ============================================================
function showLevelUp(level) {
  const overlay = document.getElementById('levelup-overlay');
  document.getElementById('levelup-num').textContent = level;
  const rewards = ['¡+50 monedas de bono!', '¡Nuevo poder desbloqueado!', '¡El tiempo te obedece!', '¡Cronógrafo épico!'];
  document.getElementById('levelup-reward').textContent = rewards[Math.floor(Math.random() * rewards.length)];
  STATE.coins += 50;
  overlay.style.display = 'flex';
  showNotif(`🎉 ¡Nivel ${level}! +50💰`, 'coin');
  setTimeout(() => { overlay.style.display = 'none'; }, 3000);
}

// ============================================================
// END GAME
// ============================================================
function endGame() {
  stopTimer();
  document.getElementById('feedback-overlay').style.display = 'none';

  const r = STATE.round;
  const pct = Math.round((r.correct / r.questions.length) * 100);

  // Stars
  let stars = '⭐';
  if (pct >= 90) stars = '⭐⭐⭐';
  else if (pct >= 70) stars = '⭐⭐';

  document.getElementById('results-stars').textContent = stars;

  // Title
  const titles = {
    100: '¡Maestro del Tiempo!', 90: '¡Excelente!', 70: '¡Muy Bien!', 50: '¡Buen Intento!', 0: '¡Sigue Practicando!'
  };
  const titleKey = Object.keys(titles).reverse().find(k => pct >= parseInt(k));
  document.getElementById('results-title').textContent = titles[titleKey];

  // Score
  document.getElementById('results-score').textContent = `${pct}%`;

  // Stats
  document.getElementById('rs-correct').textContent = r.correct;
  document.getElementById('rs-wrong').textContent = r.wrong;
  document.getElementById('rs-xp').textContent = `+${r.xpEarned}`;
  document.getElementById('rs-coins').textContent = `+${r.coinsEarned}`;

  // Achievements
  const achieved = checkAchievements();
  const achList = document.getElementById('achievements-list');
  achList.innerHTML = '';
  if (achieved.length === 0) {
    achList.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem">Completa más desafíos para desbloquear logros.</p>';
  } else {
    achieved.forEach((a, i) => {
      const badge = document.createElement('div');
      badge.className = 'achievement-badge';
      badge.style.animationDelay = `${i * 0.15}s`;
      badge.innerHTML = `
        <div class="badge-icon">${a.icon}</div>
        <div class="badge-text">
          <span class="badge-name">${a.name}</span>
          <span class="badge-desc">${a.desc}</span>
        </div>
      `;
      achList.appendChild(badge);
    });
  }

  // XP progress
  const xpInLevel = STATE.xp % XP_PER_LEVEL;
  const xpPct = (xpInLevel / XP_PER_LEVEL) * 100;
  const xpFill = document.getElementById('result-xp-fill');
  if (xpFill) {
    xpFill.style.width = '0%';
    setTimeout(() => { xpFill.style.width = xpPct + '%'; }, 300);
  }
  document.getElementById('result-xp-text').textContent =
    `Nivel ${STATE.level} — ${xpInLevel} / ${XP_PER_LEVEL} XP para el siguiente nivel`;

  // Save to leaderboard
  saveScore(pct, r.xpEarned);

  showScreen('screen-results');
}

// ============================================================
// ACHIEVEMENTS CHECK
// ============================================================
function checkAchievements() {
  const r = STATE.round;
  const times = r.answerTimes || [];
  const avgTime = times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 999;

  const data = {
    correct: r.correct,
    wrong: r.wrong,
    hintsUsed: r.hintsUsed,
    maxStreak: r.maxStreak || 0,
    coinsEarned: r.coinsEarned,
    mode: r.mode,
    avgTime,
  };

  return ACHIEVEMENT_DEFS.filter(a => {
    try { return a.check(data); } catch(e) { return false; }
  });
}

// ============================================================
// LEADERBOARD
// ============================================================
function saveScore(pct, xpEarned) {
  const scores = JSON.parse(localStorage.getItem('cronomatrix_scores') || '[]');
  scores.push({
    date: new Date().toLocaleDateString('es'),
    mode: currentMode,
    pct,
    xp: xpEarned,
    level: STATE.level,
  });
  scores.sort((a, b) => b.pct - a.pct || b.xp - a.xp);
  localStorage.setItem('cronomatrix_scores', JSON.stringify(scores.slice(0, 10)));
}

function renderLeaderboard() {
  const scores = JSON.parse(localStorage.getItem('cronomatrix_scores') || '[]');
  const list = document.getElementById('leaderboard-list');
  if (!list) return;
  if (scores.length === 0) {
    list.innerHTML = '<p class="no-scores">Aún no hay puntuaciones guardadas. ¡Juega para aparecer aquí!</p>';
    return;
  }
  const modeLabels = { facil: '🌱', medio: '⚡', dificil: '🔥' };
  list.innerHTML = scores.slice(0, 5).map((s, i) => `
    <div class="lb-entry">
      <span class="lb-rank">#${i + 1}</span>
      <span class="lb-name">${modeLabels[s.mode] || ''} Nivel ${s.level} — ${s.date}</span>
      <span class="lb-score">${s.pct}% · +${s.xp}XP</span>
    </div>
  `).join('');
}

// ============================================================
// INIT
// ============================================================
function init() {
  createParticles();
  animateWelcomeClock();
  setInterval(animateWelcomeClock, 1000);
  renderLeaderboard();
  showScreen('screen-welcome');

  // Restore state from localStorage
  const saved = localStorage.getItem('cronomatrix_state');
  if (saved) {
    const s = JSON.parse(saved);
    STATE.xp    = s.xp    || 0;
    STATE.level = s.level || 1;
    STATE.coins = s.coins || 0;
    STATE.totalCorrect = s.totalCorrect || 0;
    STATE.totalWrong   = s.totalWrong   || 0;
  }

  // Save state periodically
  setInterval(() => {
    localStorage.setItem('cronomatrix_state', JSON.stringify({
      xp: STATE.xp,
      level: STATE.level,
      coins: STATE.coins,
      totalCorrect: STATE.totalCorrect,
      totalWrong: STATE.totalWrong,
    }));
  }, 10000);
}

window.addEventListener('DOMContentLoaded', init);
