/* Registro de apoyos para docentes
   App sin servidor: todos los datos se guardan en este dispositivo (localStorage). */
'use strict';

(function () {
  const KEY = 'registro-apoyos-v1';
  const APP_VERSION = '2.3.0';

  // ---------- Opciones de la pregunta (texto exacto) ----------
  const OPCIONES = [
    { v: 1, t: 'Sí, como siempre' },
    { v: 2, t: 'Sí, pero se ha hecho con otros alumnos' },
    { v: 3, t: 'Sí, pero con todos los alumnos en general' },
    { v: 4, t: 'No, he tenido que hacer una sustitución' },
    { v: 5, t: 'No, ha habido otra actividad organizada' },
    { v: 6, t: 'No, hoy he faltado' }
  ];
  const TIPO = { 1: 'ok', 2: 'ok', 3: 'ok', 4: 'sust', 5: 'act', 6: 'falta' };
  const CORTO = {
    1: 'Realizado', 2: 'Realizado con otros alumnos', 3: 'Realizado con todo el grupo',
    4: 'Sustitución', 5: 'Otra actividad', 6: 'Falta'
  };
  const CAMPOS = {
    1: [{ k: 'alumnos', l: 'Alumnos atendidos (opcional)', ph: 'Iniciales, p. ej.: M. G., A. R.', priv: true },
        { k: 'contenidos', l: 'Contenidos trabajados' }],
    2: [{ k: 'alumnos', l: 'Alumnos atendidos', req: true, ph: 'Iniciales, p. ej.: M. G., A. R.', priv: true },
        { k: 'contenidos', l: 'Contenidos trabajados (opcional)' }],
    3: [{ k: 'observaciones', l: 'Observaciones (opcional)' }],
    4: [{ k: 'clase', l: '¿En qué clase? (opcional)', ph: 'P. ej.: 3º EP' }],
    5: [{ k: 'actividad', l: '¿Qué actividad se ha hecho?', req: true, ph: 'P. ej.: ensayo de Navidad, excursión…' }],
    6: []
  };

  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
    'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // ---------- Fechas (siempre texto AAAA-MM-DD en hora local) ----------
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const wd = s => parse(s).getDay();
  const validISO = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  function today() {
    // ?hoy=AAAA-MM-DD solo sirve para pruebas
    const p = new URLSearchParams(location.search).get('hoy');
    return validISO(p) ? p : iso(new Date());
  }
  const fechaLarga = s => { const d = parse(s); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; };
  const fechaMedia = s => { const d = parse(s); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const fechaCorta = s => { const d = parse(s); return `${DIAS_C[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
  const fechaNum = s => { const d = parse(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const hora = t => (t || '').replace(/^0/, '');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const diasEntre = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- Calendario escolar oficial (Granada, curso 2026-2027, Ed. Primaria) ----------
  // Fuente: Calendario Escolar Provincial 2026-2027, Delegación Territorial de Granada.
  const CALENDARIO = {
    id: 'granada-2026-27',
    curso: '2026-2027',
    inicio: '2027-01-07',          // la app cuenta apoyos desde el 2.º trimestre
    fin: '2027-06-22',             // fin de días lectivos en Primaria
    trimestres: [
      { name: '1.er trimestre', from: '2026-09-10', to: '2026-12-22' },  // 70 días lectivos
      { name: '2.º trimestre', from: '2027-01-07', to: '2027-03-19' },   // 50 días lectivos
      { name: '3.er trimestre', from: '2027-03-29', to: '2027-06-22' }   // 61 días lectivos
    ],
    noLectivos: [
      { id: 'of-1012', from: '2026-10-12', to: '', label: 'Fiesta Nacional de España' },
      { id: 'of-1102', from: '2026-11-02', to: '', label: 'Todos los Santos (pasa al lunes 2)' },
      { id: 'of-1207', from: '2026-12-07', to: '', label: 'Día de la Constitución (pasa al lunes 7)' },
      { id: 'of-1208', from: '2026-12-08', to: '', label: 'Inmaculada Concepción' },
      { id: 'of-navidad', from: '2026-12-23', to: '2027-01-06', label: 'Vacaciones de Navidad' },
      { id: 'of-0226', from: '2027-02-26', to: '', label: 'Día de la Comunidad Educativa' },
      { id: 'of-0301', from: '2027-03-01', to: '', label: 'Día de Andalucía (pasa al lunes 1)' },
      { id: 'of-ssanta', from: '2027-03-22', to: '2027-03-28', label: 'Vacaciones de Semana Santa' },
      { id: 'of-0528', from: '2027-05-28', to: '', label: 'Día no lectivo provincial' }
    ]
  };

  // Solo para datos de versiones anteriores a la 2.0: añade el calendario oficial sin borrar nada
  function aplicarCalendario(st) {
    if (st.calendario === CALENDARIO.id) return false;
    if (!st.startDate || st.startDate < CALENDARIO.inicio) st.startDate = CALENDARIO.inicio;
    if (!st.endDate || st.endDate === '2027-06-30') st.endDate = CALENDARIO.fin;
    CALENDARIO.trimestres.forEach((t, i) => {
      const actual = st.trimesters[i];
      if (i === 1) actual.from = t.from;          // el 2.º trimestre empieza el 7 de enero
      if (!actual.from) actual.from = t.from;
      if (!actual.to) actual.to = t.to;
    });
    CALENDARIO.noLectivos.forEach(r => {
      const ya = st.noClass.some(x => x.id === r.id || (x.from === r.from && (x.to || '') === (r.to || '')));
      if (!ya) st.noClass.push(Object.assign({}, r));
    });
    st.calendario = CALENDARIO.id;
    return true;
  }

  // ---------- Curso escolar ----------
  // «2026-2027». A partir de julio se propone ya el curso siguiente.
  const cursoDe = date => { const d = parse(date), y = d.getFullYear() - (d.getMonth() >= 6 ? 0 : 1); return `${y}-${y + 1}`; };
  const cursoSiguiente = c => { const y = Number(c.slice(0, 4)) + 1; return `${y}-${y + 1}`; };

  // Fechas de partida de un curso, para revisarlas en la configuración
  function fechasIniciales(curso) {
    const [y1, y2] = curso.split('-');
    return {
      startDate: cursoDe(today()) === curso && today() > `${y1}-09-01` ? today() : `${y1}-09-01`,
      endDate: `${y2}-06-30`,
      trimesters: ['1.er trimestre', '2.º trimestre', '3.er trimestre'].map(name => ({ name, from: '', to: '' })),
      noClass: [], noSupport: [], calendario: null
    };
  }

  // ---------- Estado ----------
  // Lo que pertenece a cada curso. Los cursos que no están abiertos se guardan en state.archivo
  const DATOS_CURSO = ['curso', 'startDate', 'endDate', 'schedule', 'trimesters', 'noClass', 'noSupport', 'calendario', 'records', 'centro', 'maestra'];

  function defaultState(curso) {
    curso = curso || cursoDe(today());
    return Object.assign({
      version: 2,
      createdAt: today(),
      setup: false,       // pasa a true al terminar la configuración inicial
      paso: 0,
      curso,
      schedule: [],
      records: {},
      lastBackup: null,
      centro: '',
      maestra: '',
      archivo: []
    }, fechasIniciales(curso));
  }

  function normalize(s) {
    if (!s || typeof s !== 'object') return defaultState();
    const d = defaultState();
    const out = Object.assign({}, d, s);
    if (!Array.isArray(out.schedule)) out.schedule = [];
    if (!Array.isArray(out.trimesters) || out.trimesters.length !== 3) out.trimesters = d.trimesters;
    if (!Array.isArray(out.noClass)) out.noClass = [];
    if (!Array.isArray(out.noSupport)) out.noSupport = [];
    if (!Array.isArray(out.archivo)) out.archivo = [];
    if (!out.records || typeof out.records !== 'object') out.records = {};
    if (s.setup === undefined) { // datos de una versión anterior: ya estaban configurados
      out.version = 2;
      out.setup = true;
      out.curso = '2026-2027';
      out.calendario = s.calendario || null;
      aplicarCalendario(out);
    }
    return out;
  }

  let state, crudo = null;
  try { crudo = JSON.parse(localStorage.getItem(KEY)); state = normalize(crudo); } catch (e) { state = defaultState(); }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { alert('No se ha podido guardar en el móvil: ' + e.message); return false; }
  }
  if (!localStorage.getItem(KEY)) save();
  else if (crudo && crudo.setup === undefined) { save(); setTimeout(() => toast('✓ App actualizada. Tus datos siguen aquí.'), 400); }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ---------- Lógica del calendario ----------
  const enRango = (date, list) => list.find(r => date >= r.from && date <= (r.to || r.from));

  function bloqueo(date) {
    const w = wd(date);
    if (w === 0 || w === 6) return { tipo: 'finde', label: 'Fin de semana' };
    const c = enRango(date, state.noClass);
    if (c) return { tipo: 'noClass', label: c.label || 'Día sin clase' };
    const s = enRango(date, state.noSupport);
    if (s) return { tipo: 'noSupport', label: s.label || 'Día sin apoyos' };
    return null;
  }

  function sesionesDelHorario(date) {
    const w = wd(date);
    return state.schedule
      .filter(s => s.weekday === w && (!s.desde || date >= s.desde) && (!s.hasta || date <= s.hasta))
      .sort((a, b) => a.start.localeCompare(b.start));
  }

  // Apoyos que deberían darse ese día
  function previstos(date) {
    if (date < state.startDate || date > state.endDate) return [];
    if (bloqueo(date)) return [];
    return sesionesDelHorario(date);
  }

  const recKey = (date, sid) => date + '|' + sid;
  const recordsList = () => Object.values(state.records);

  function sesionDeRegistro(r) {
    return { id: r.sid, weekday: wd(r.date), start: r.start, end: r.end, group: r.group, usual: '' };
  }

  // Tarjetas de un día: lo previsto + lo registrado aunque ya no esté previsto
  function itemsDelDia(date) {
    const items = previstos(date).map(s => ({ date, s, rec: state.records[recKey(date, s.id)] || null }));
    const ids = new Set(items.map(i => i.s.id));
    recordsList().filter(r => r.date === date && !ids.has(r.sid)).forEach(r => {
      const s = state.schedule.find(x => x.id === r.sid) || sesionDeRegistro(r);
      items.push({ date, s, rec: r });
    });
    return items.sort((a, b) => a.s.start.localeCompare(b.s.start));
  }

  function pendientes() {
    const out = [];
    const fin = addDays(today(), -1) < state.endDate ? addDays(today(), -1) : state.endDate;
    for (let d = state.startDate; d <= fin; d = addDays(d, 1)) {
      for (const s of previstos(d)) if (!state.records[recKey(d, s.id)]) out.push({ date: d, s, rec: null });
    }
    return out;
  }

  function grupos() {
    const set = new Set(state.schedule.filter(s => !s.hasta || s.hasta >= today()).map(s => s.group));
    recordsList().forEach(r => set.add(r.group));
    state.schedule.forEach(s => set.add(s.group));
    return [...set].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  }

  function rangoTrimestre(val) {
    if (val === 'curso' || val === '' || val == null) return { from: state.startDate, to: state.endDate, name: 'Todo el curso' };
    const t = state.trimesters[Number(val)];
    if (!t || !t.from || !t.to) return null;
    return { from: t.from, to: t.to, name: t.name };
  }

  function trimestreActual() {
    const t = today();
    const i = state.trimesters.findIndex(x => x.from && x.to && t >= x.from && t <= x.to);
    if (i >= 0) return String(i);
    const j = state.trimesters.findIndex(x => x.from && x.to);
    return j >= 0 ? String(j) : 'curso';
  }

  // ---------- Interfaz ----------
  const ui = {
    tab: 'hoy', viewDate: today(),
    hist: { group: '', tri: 'curso' },
    res: { tri: null, group: '' },
    draft: null, ctx: null
  };
  const $app = document.getElementById('app');
  const $sheetBg = document.getElementById('sheet-bg');
  const $sheet = document.getElementById('sheet');

  function render() {
    document.body.classList.toggle('config', !state.setup);
    if (!state.setup) { renderConfig(); return; }
    document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === (ui.tab === 'informe' ? 'resumen' : ui.tab)));
    const n = pendientes().length;
    const badge = document.getElementById('badge');
    badge.hidden = !n; badge.textContent = n > 99 ? '99+' : n;
    if (ui.tab === 'hoy') renderHoy();
    else if (ui.tab === 'historial') renderHistorial();
    else if (ui.tab === 'resumen') renderResumen();
    else if (ui.tab === 'informe') renderInforme();
    else renderAjustes();
    if (!esUltimoCurso()) {
      $app.insertAdjacentHTML('afterbegin', `<div class="notice info no-print" style="margin:0 0 14px">📚 Estás viendo el curso <b>${esc(state.curso)}</b>.
        <br><button class="btn small primary" data-action="verCurso" data-curso="${esc(ultimoCurso())}">Volver al ${esc(ultimoCurso())}</button></div>`);
    }
  }

  function estadoTexto(r) {
    if (!r) return '';
    let extra = '';
    if (r.option === 2 && r.alumnos) extra = r.alumnos;
    else if ((r.option === 1 || r.option === 2) && r.contenidos) extra = r.contenidos;
    else if (r.option === 3 && r.observaciones) extra = r.observaciones;
    else if (r.option === 4 && r.clase) extra = 'en ' + r.clase;
    else if (r.option === 5 && r.actividad) extra = r.actividad;
    return CORTO[r.option] + (extra ? ' · ' + extra : '');
  }

  function cardHTML(it) {
    const r = it.rec;
    const cls = r ? TIPO[r.option] : (it.date < today() ? 'pending' : '');
    const status = r ? '✓ ' + esc(estadoTexto(r)) : (it.date < today() ? 'Sin registrar · toca para registrar' : 'Toca para registrar');
    return `<button class="card ${cls}" data-action="abrir" data-date="${it.date}" data-sid="${esc(it.s.id)}">
      <span class="card-time">${hora(it.s.start)}–${hora(it.s.end)}</span>
      <span class="card-group">${esc(it.s.group)}</span>
      <span class="card-status">${status}</span>
    </button>`;
  }

  function avisoBackup() {
    const hay = recordsList().length > 0 || state.archivo.length > 0;
    if (!hay) return '';
    const ref = state.lastBackup ? state.lastBackup.slice(0, 10) : state.createdAt;
    const dias = diasEntre(ref, today());
    if (dias <= 30) return '';
    const txt = state.lastBackup
      ? `Hace ${dias} días que no haces una copia de seguridad.`
      : 'Todavía no has hecho ninguna copia de seguridad.';
    return `<div class="notice">💾 <b>${txt}</b> Guárdala para no perder los registros si cambias de móvil.
      <button class="btn small primary" data-action="backup">Hacer copia ahora</button></div>`;
  }

  function renderHoy() {
    const t = today(), d = ui.viewDate;
    const pend = pendientes();
    const items = itemsDelDia(d);
    const bl = bloqueo(d);
    let h = `<header>
      <div class="date-nav">
        <button class="icon-btn" data-action="dia" data-n="-1" aria-label="Día anterior">‹</button>
        <div class="date-title">
          <div class="date-big">${cap(fechaLarga(d))}</div>
          ${d === t ? '<div class="date-sub">Hoy</div>' : '<button class="link" data-action="irHoy">Volver a hoy</button>'}
        </div>
        <button class="icon-btn" data-action="dia" data-n="1" aria-label="Día siguiente">›</button>
      </div>
      <button class="pend-counter ${pend.length ? '' : 'zero'}" data-action="verPendientes">
        ${pend.length ? `<b>${pend.length}</b> apoyo${pend.length > 1 ? 's' : ''} pendiente${pend.length > 1 ? 's' : ''} de registrar` : '✓ No tienes apoyos pendientes'}
      </button>
    </header>`;
    h += avisoBackup();
    if (t > state.endDate && esUltimoCurso()) {
      h += `<div class="notice info">🎒 <b>El curso ${esc(state.curso)} ha terminado.</b> Cuando tengas tu nuevo horario, prepara el curso siguiente. Lo de este curso se conserva.
        <button class="btn small primary" data-action="nuevoCurso">Preparar el curso nuevo</button></div>`;
    }

    h += `<h2>${d === t ? 'Apoyos de hoy' : 'Apoyos del día'}</h2>`;
    if (!items.length) {
      let msg;
      if (bl && bl.tipo === 'finde') msg = 'Fin de semana: no hay apoyos. 🌿';
      else if (bl && bl.tipo === 'noClass') msg = `Sin clase: ${esc(bl.label)}.`;
      else if (bl && bl.tipo === 'noSupport') msg = `Día sin apoyos: ${esc(bl.label)}.`;
      else if (d < state.startDate) msg = `El registro empieza el ${fechaLarga(state.startDate)}. Puedes cambiarlo en Ajustes.`;
      else if (d > state.endDate) msg = 'Fuera del periodo de registro del curso.';
      else msg = 'No tienes apoyos en el horario este día.';
      h += `<p class="empty">${msg}</p>`;
    } else {
      if (bl && bl.tipo !== 'finde') h += `<div class="notice info">Este día está marcado como «${esc(bl.label)}», pero tiene registros guardados.</div>`;
      h += `<div class="cards">${items.map(cardHTML).join('')}</div>`;
      if (items.length) h += `<div class="btn-row"><button class="btn full" data-action="todoDia" data-date="${d}">Marcar todo el día</button></div>`;
    }

    h += `<h2 id="pendientes">Pendientes <span class="count ${pend.length ? '' : 'zero'}">${pend.length}</span></h2>`;
    if (!pend.length) h += '<p class="empty">¡Estás al día! 🎉</p>';
    else {
      const porDia = {};
      pend.forEach(p => (porDia[p.date] = porDia[p.date] || []).push(p));
      Object.keys(porDia).sort().forEach(date => {
        const lista = porDia[date];
        h += `<div class="pend-day">
          <div class="pend-day-head"><span>${cap(fechaMedia(date))}</span>
          ${lista.length > 1 ? `<button class="btn small" data-action="todoDia" data-date="${date}">Todo el día</button>` : ''}</div>
          <div class="cards">${lista.map(cardHTML).join('')}</div></div>`;
      });
    }
    h += '<p class="privacy">🔒 Por protección de datos, escribe a los alumnos solo con iniciales.</p>';
    $app.innerHTML = h;
  }

  // ---------- Historial ----------
  function opcionesTrimestre(sel, conCurso) {
    let o = conCurso ? `<option value="curso" ${sel === 'curso' ? 'selected' : ''}>Todo el curso</option>` : '';
    state.trimesters.forEach((t, i) => {
      const ok = t.from && t.to;
      o += `<option value="${i}" ${String(sel) === String(i) ? 'selected' : ''} ${ok ? '' : 'disabled'}>${esc(t.name)}${ok ? '' : ' (sin fechas)'}</option>`;
    });
    return o;
  }

  function registrosFiltrados(group, tri) {
    const r = rangoTrimestre(tri);
    return recordsList()
      .filter(x => (!group || x.group === group) && (!r || tri === 'curso' || (x.date >= r.from && x.date <= r.to)))
      .sort((a, b) => b.date.localeCompare(a.date) || a.start.localeCompare(b.start));
  }

  function renderHistorial() {
    const f = ui.hist;
    const lista = registrosFiltrados(f.group, f.tri);
    let h = `<h1>Historial</h1>
      <div class="filters">
        <div><label for="hf-group">Grupo</label>
          <select id="hf-group" data-bind="hist.group"><option value="">Todos</option>
          ${grupos().map(g => `<option ${g === f.group ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
        <div><label for="hf-tri">Trimestre</label>
          <select id="hf-tri" data-bind="hist.tri">${opcionesTrimestre(f.tri, true)}</select></div>
      </div>
      <p class="muted small-text">${lista.length} sesi${lista.length === 1 ? 'ón' : 'ones'} registrada${lista.length === 1 ? '' : 's'}. Toca una para corregirla.</p>`;
    if (!lista.length) h += '<p class="empty">No hay sesiones registradas con estos filtros.</p>';
    else {
      h += '<div class="list">' + lista.map(r => `
        <button class="row" data-action="abrir" data-date="${r.date}" data-sid="${esc(r.sid)}">
          <span class="dot ${TIPO[r.option]}"></span>
          <span class="grow"><div class="t1">${cap(fechaCorta(r.date))} · ${hora(r.start)} · ${esc(r.group)}</div>
          <div class="t2">${esc(estadoTexto(r))}</div></span>
        </button>`).join('') + '</div>';
    }
    h += `<div class="btn-row"><button class="btn full primary" data-action="csv" ${lista.length ? '' : 'disabled'}>⬇️ Exportar a CSV (Excel / Google Sheets)</button></div>
      <p class="muted small-text">Se exportan las sesiones que ves con los filtros actuales.</p>`;
    $app.innerHTML = h;
  }

  // ---------- Resumen ----------
  function resumenGrupo(g, rango) {
    const a = rango.from > state.startDate ? rango.from : state.startDate;
    const b = rango.to < state.endDate ? rango.to : state.endDate;
    const t = today();
    const recPorDia = {};
    recordsList().filter(r => r.group === g).forEach(r => (recPorDia[r.date] = recPorDia[r.date] || []).push(r));
    const res = { prog: 0, ok: [], sust: [], act: [], falta: [], sin: [], fut: [], porOpcion: { 1: 0, 2: 0, 3: 0 }, contenidos: {} };
    for (let d = a; d <= b; d = addDays(d, 1)) {
      const vistos = new Set();
      previstos(d).filter(s => s.group === g).forEach(s => {
        vistos.add(s.id);
        const r = state.records[recKey(d, s.id)];
        res.prog++;
        clasificar(res, d, s, r, t);
      });
      (recPorDia[d] || []).filter(r => !vistos.has(r.sid)).forEach(r => { res.prog++; clasificar(res, d, sesionDeRegistro(r), r, t); });
    }
    res.a = a; res.b = b;
    return res;
  }

  function clasificar(res, d, s, r, t) {
    const item = { date: d, s, r };
    if (!r) { (d < t ? res.sin : res.fut).push(item); return; }
    const tipo = TIPO[r.option];
    if (tipo === 'ok') {
      res.ok.push(item); res.porOpcion[r.option]++;
      if (r.contenidos) { const c = r.contenidos.trim(); res.contenidos[c] = (res.contenidos[c] || 0) + 1; }
    } else res[tipo].push(item);
  }

  const listaFechas = (arr, fn) => arr.map(i => fechaCorta(i.date) + (fn ? fn(i) : '')).join(', ');

  function textoResumen(g, rango, res) {
    const horario = state.schedule.filter(s => s.group === g && (!s.hasta || s.hasta >= res.a) && (!s.desde || s.desde <= res.b))
      .sort((x, y) => x.weekday - y.weekday || x.start.localeCompare(y.start))
      .map(s => `${DIAS[s.weekday]} ${hora(s.start)}–${hora(s.end)}`).join('; ');
    const L = [];
    L.push(`SEGUIMIENTO DE APOYOS — ${g}`);
    L.push(`${rango.name} (del ${fechaNum(res.a)} al ${fechaNum(res.b)})`);
    if (horario) L.push(`Horario: ${horario}`);
    L.push('');
    L.push(`Sesiones programadas: ${res.prog}`);
    L.push(`Sesiones realizadas: ${res.ok.length}` +
      (res.ok.length ? ` (como siempre: ${res.porOpcion[1]}; con otros alumnos: ${res.porOpcion[2]}; con todo el grupo: ${res.porOpcion[3]})` : ''));
    L.push(`Sustituciones: ${res.sust.length}`);
    L.push(`Faltas: ${res.falta.length}`);
    L.push(`Otras actividades: ${res.act.length}`);
    if (res.sin.length) L.push(`Sin registrar: ${res.sin.length}`);
    if (res.fut.length) L.push(`Aún por realizar: ${res.fut.length}`);
    L.push('');
    if (res.ok.length) L.push('Fechas realizadas: ' + listaFechas(res.ok, i => i.r.option === 2 && i.r.alumnos ? ` (con ${i.r.alumnos})` : (i.r.option === 3 ? ' (todo el grupo)' : '')));
    if (res.sust.length) L.push('Fechas de sustitución: ' + listaFechas(res.sust, i => i.r.clase ? ` (${i.r.clase})` : ''));
    if (res.falta.length) L.push('Fechas de falta: ' + listaFechas(res.falta));
    if (res.act.length) L.push('Otras actividades: ' + listaFechas(res.act, i => i.r.actividad ? ` (${i.r.actividad})` : ''));
    if (res.sin.length) L.push('Sin registrar: ' + listaFechas(res.sin));
    const alum = [...new Set(res.ok.filter(i => i.r.option === 1 && i.r.alumnos).map(i => i.r.alumnos.trim()))];
    if (alum.length) L.push('Alumnado atendido: ' + alum.join(' / '));
    const cont = Object.keys(res.contenidos);
    if (cont.length) L.push('Contenidos trabajados: ' + cont.map(c => res.contenidos[c] > 1 ? `${c} (${res.contenidos[c]} sesiones)` : c).join('; '));
    return L.join('\n');
  }

  function renderResumen() {
    if (ui.res.tri == null) ui.res.tri = trimestreActual();
    const rango = rangoTrimestre(ui.res.tri) || rangoTrimestre('curso');
    const gs = ui.res.group ? [ui.res.group] : grupos();
    let h = `<h1>Resumen</h1>
      <div class="filters">
        <div><label for="rf-tri">Trimestre</label><select id="rf-tri" data-bind="res.tri">${opcionesTrimestre(ui.res.tri, true)}</select></div>
        <div><label for="rf-group">Grupo</label><select id="rf-group" data-bind="res.group"><option value="">Todos</option>
          ${grupos().map(g => `<option ${g === ui.res.group ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
      </div>`;
    if (state.trimesters.every(t => !t.from || !t.to)) {
      h += '<div class="notice info">Para ver el resumen por trimestre, escribe las fechas de cada trimestre en <b>Ajustes</b>.</div>';
    }
    const ini = rango.from > state.startDate ? rango.from : state.startDate;
    const fin = rango.to < state.endDate ? rango.to : state.endDate;
    if (ini > fin) {
      h += `<p class="empty">Este trimestre queda fuera del periodo de registro (empieza el ${fechaNum(state.startDate)}). Puedes cambiarlo en Ajustes.</p>`;
      $app.innerHTML = h; ui._resGrupos = []; ui._resRango = rango; return;
    }
    h += `<p class="muted small-text">Del ${fechaNum(ini)} al ${fechaNum(fin)}.</p>
      <div class="btn-row" style="margin-bottom:16px"><button class="btn full primary" data-action="informe">📄 Informe en PDF (eliges las fechas)</button></div>`;
    gs.forEach((g, idx) => {
      const r = resumenGrupo(g, rango);
      h += `<div class="sum-card">
        <h3>${esc(g)}</h3>
        <div class="stats">
          <div class="stat"><b>${r.prog}</b><span>programadas</span></div>
          <div class="stat ok"><b>${r.ok.length}</b><span>realizadas</span></div>
          <div class="stat warn"><b>${r.sust.length}</b><span>sustituciones</span></div>
          <div class="stat gray"><b>${r.falta.length}</b><span>faltas</span></div>
          <div class="stat warn"><b>${r.act.length}</b><span>otras actividades</span></div>
          <div class="stat pend"><b>${r.sin.length}</b><span>sin registrar${r.fut.length ? ` · ${r.fut.length} por llegar` : ''}</span></div>
        </div>
        ${r.ok.length ? `<p class="dates"><b>Realizadas</b>${esc(listaFechas(r.ok))}</p>` : ''}
        ${r.sust.length ? `<p class="dates"><b>Sustituciones</b>${esc(listaFechas(r.sust, i => i.r.clase ? ` (${i.r.clase})` : ''))}</p>` : ''}
        ${r.falta.length ? `<p class="dates"><b>Faltas</b>${esc(listaFechas(r.falta))}</p>` : ''}
        ${r.act.length ? `<p class="dates"><b>Otras actividades</b>${esc(listaFechas(r.act, i => i.r.actividad ? ` (${i.r.actividad})` : ''))}</p>` : ''}
        ${r.sin.length ? `<p class="dates"><b>Sin registrar</b>${esc(listaFechas(r.sin))}</p>` : ''}
        <button class="btn full" data-action="copiarResumen" data-idx="${idx}">📋 Copiar texto para la hoja de seguimiento</button>
      </div>`;
    });
    if (gs.length > 1) h += '<button class="btn full primary" data-action="copiarResumen" data-idx="all">📋 Copiar el resumen de todos los grupos</button>';
    $app.innerHTML = h;
    ui._resGrupos = gs; ui._resRango = rango;
  }

  // ---------- Informe completo ----------
  const INFORME_CSS = `
    .inf { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #222; font-size: 14px; line-height: 1.4; background: #fff; padding: 16px; border-radius: 12px; }
    .inf h1 { font-size: 20px; margin: 0 0 4px; }
    .inf h2 { font-size: 16px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #3f8f7a; display: block; }
    .inf h3 { font-size: 14px; margin: 14px 0 6px; }
    .inf .meta { color: #555; margin: 2px 0; }
    .inf table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 12.5px; }
    .inf th, .inf td { border: 1px solid #ccc; padding: 5px 6px; text-align: left; vertical-align: top; }
    .inf th { background: #e2f1ec; }
    .inf td.n, .inf th.n { text-align: center; }
    .inf tr.tot td { font-weight: 700; background: #f4f4f4; }
    .inf .r-ok { color: #2f7a4d; } .inf .r-no { color: #a15b14; } .inf .r-falta { color: #555; } .inf .r-sin { color: #b07d00; font-style: italic; }
    .inf .grupo { break-inside: auto; }
    .inf .tw { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .inf .tw table { min-width: 480px; }
    .inf .pie { color: #777; font-size: 11px; margin-top: 24px; }
    @media print { .inf { padding: 0; border-radius: 0; } .inf .grupo { break-before: page; } .inf tr { break-inside: avoid; } }`;

  function detalleRegistro(r) {
    const p = [];
    if (r.alumnos) p.push('Alumnos: ' + r.alumnos);
    if (r.contenidos) p.push('Contenidos: ' + r.contenidos);
    if (r.observaciones) p.push('Observaciones: ' + r.observaciones);
    if (r.clase) p.push('Sustitución en: ' + r.clase);
    if (r.actividad) p.push('Actividad: ' + r.actividad);
    return p.join(' · ');
  }

  // Periodo del informe: un trimestre, todo el curso o las fechas que se elijan
  function abrirInforme() {
    const tri = rangoTrimestre(ui.res.tri) ? String(ui.res.tri || 'curso') : 'curso';
    const r = rangoTrimestre(tri);
    ui.inf = { tri, from: r.from, to: r.to };
    ui.tab = 'informe'; render(); window.scrollTo(0, 0);
  }

  function rangoInforme() {
    const { tri, from, to } = ui.inf;
    return tri === 'fechas' ? { from, to, name: 'Fechas elegidas', archivo: `${from}-a-${to}` } : rangoTrimestre(tri);
  }

  function errorPeriodo() {
    const { from, to } = ui.inf;
    if (!validISO(from) || !validISO(to)) return 'Elige las dos fechas del periodo.';
    if (to < from) return 'La fecha «Hasta» debe ser igual o posterior a «Desde».';
    if (to < state.startDate || from > state.endDate) return `En estas fechas no hay apoyos: el registro va del ${fechaNum(state.startDate)} al ${fechaNum(state.endDate)}.`;
    return '';
  }

  function datosInforme() {
    const rango = rangoInforme();
    const gs = ui.res.group ? [ui.res.group] : grupos();
    return { rango, modelo: modeloInforme(rango, gs) };
  }

  // Todo el contenido del informe, igual para la pantalla y para el PDF
  function modeloInforme(rango, gs) {
    const lista = gs.map(g => ({ g, r: resumenGrupo(g, rango) })).filter(x => x.r.prog > 0);
    const a = rango.from > state.startDate ? rango.from : state.startDate;
    const b = rango.to < state.endDate ? rango.to : state.endDate;
    const m = {
      titulo: 'Informe de seguimiento de apoyos', nombre: rango.name,
      periodo: `${rango.name} · Curso ${state.curso} · Del ${fechaNum(a)} al ${fechaNum(b)}`,
      meta: [], cabResumen: [], resumen: [], total: null, porcentaje: '', dias: [], grupos: []
    };
    if (state.centro) m.meta.push(state.centro);
    if (state.maestra) m.meta.push('Docente: ' + state.maestra);
    m.meta.push('Informe generado el ' + fechaNum(today()) + '.');
    if (!lista.length) return m;

    const conFut = lista.some(x => x.r.fut.length);
    m.cabResumen = ['Grupo', 'Programadas', 'Realizadas', 'Sustituciones', 'Faltas', 'Otras actividades', 'Sin registrar'].concat(conFut ? ['Por realizar'] : []);
    const T = [0, 0, 0, 0, 0, 0, 0];
    lista.forEach(({ g, r }) => {
      const fila = [r.prog, r.ok.length, r.sust.length, r.falta.length, r.act.length, r.sin.length].concat(conFut ? [r.fut.length] : []);
      fila.forEach((v, i) => { T[i] += v; });
      m.resumen.push([g].concat(fila));
    });
    if (lista.length > 1) m.total = ['Total'].concat(T.slice(0, m.cabResumen.length - 1));
    if (T[0]) m.porcentaje = `Sesiones realizadas: ${Math.round(T[1] * 100 / T[0])} % de las programadas${conFut ? ' (incluidas las que aún no han llegado)' : ''}.`;

    m.dias = [].concat(
      state.noClass.map(r => Object.assign({ t: 'Sin clase' }, r)),
      state.noSupport.map(r => Object.assign({ t: 'Sin apoyos' }, r))
    ).filter(r => r.from <= b && (r.to || r.from) >= a).sort((x, y) => x.from.localeCompare(y.from))
      .map(r => [r.to && r.to !== r.from ? `${fechaNum(r.from)} – ${fechaNum(r.to)}` : fechaNum(r.from), r.t, r.label || '']);

    m.grupos = lista.map(({ g, r }) => {
      const horario = state.schedule.filter(s => s.group === g && (!s.hasta || s.hasta >= r.a) && (!s.desde || s.desde <= r.b))
        .sort((x, y) => x.weekday - y.weekday || x.start.localeCompare(y.start))
        .map(s => `${DIAS[s.weekday]} ${hora(s.start)}–${hora(s.end)}`).join('; ');
      const stats = `Programadas: ${r.prog} · Realizadas: ${r.ok.length}` +
        (r.ok.length ? ` (como siempre ${r.porOpcion[1]}, con otros alumnos ${r.porOpcion[2]}, con todo el grupo ${r.porOpcion[3]})` : '') +
        ` · Sustituciones: ${r.sust.length} · Faltas: ${r.falta.length} · Otras actividades: ${r.act.length}` +
        (r.sin.length ? ` · Sin registrar: ${r.sin.length}` : '') + (r.fut.length ? ` · Por realizar: ${r.fut.length}` : '');
      const filas = [].concat(r.ok, r.sust, r.act, r.falta, r.sin)
        .sort((x, y) => x.date.localeCompare(y.date) || x.s.start.localeCompare(y.s.start))
        .map(i => ({
          cls: !i.r ? 'sin' : TIPO[i.r.option] === 'ok' ? 'ok' : TIPO[i.r.option] === 'falta' ? 'falta' : 'no',
          celdas: [`${cap(fechaCorta(i.date))}/${parse(i.date).getFullYear()}`, `${hora(i.s.start)}–${hora(i.s.end)}`,
            i.r ? OPCIONES[i.r.option - 1].t : 'Sin registrar', i.r ? detalleRegistro(i.r) : '']
        }));
      const contenidos = Object.keys(r.contenidos).map(c => c + (r.contenidos[c] > 1 ? ` (${r.contenidos[c]} sesiones)` : ''));
      return { g, horario, stats, filas, contenidos };
    });
    return m;
  }

  function informeHTML(m) {
    let h = `<h1>${esc(m.titulo)}</h1><p class="meta"><b>${esc(m.periodo)}</b></p>` + m.meta.map(t => `<p class="meta">${esc(t)}</p>`).join('');
    if (!m.grupos.length) return h + '<p>No hay sesiones de apoyo programadas en este periodo.</p>';
    h += '<h2>Resumen general</h2><table><thead><tr>' + m.cabResumen.map((t, i) => `<th${i ? ' class="n"' : ''}>${t}</th>`).join('') + '</tr></thead><tbody>' +
      m.resumen.map(f => '<tr>' + f.map((c, i) => `<td${i ? ' class="n"' : ''}>${esc(c)}</td>`).join('') + '</tr>').join('') +
      (m.total ? '<tr class="tot">' + m.total.map((c, i) => `<td${i ? ' class="n"' : ''}>${c}</td>`).join('') + '</tr>' : '') + '</tbody></table>';
    if (m.porcentaje) h += `<p class="meta">${esc(m.porcentaje)}</p>`;
    if (m.dias.length) {
      h += '<h2>Días sin clase o sin apoyos en el periodo</h2><table><thead><tr><th>Fechas</th><th>Tipo</th><th>Motivo</th></tr></thead><tbody>' +
        m.dias.map(f => '<tr>' + f.map(c => `<td>${esc(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
    }
    m.grupos.forEach(G => {
      h += `<div class="grupo"><h2>${esc(G.g)}</h2>${G.horario ? `<p class="meta">Horario: ${esc(G.horario)}</p>` : ''}<p class="meta">${esc(G.stats)}</p>`;
      if (G.filas.length) {
        h += '<h3>Sesiones</h3><table><thead><tr><th>Fecha</th><th>Hora</th><th>Resultado</th><th>Detalle</th></tr></thead><tbody>' +
          G.filas.map(f => `<tr><td>${esc(f.celdas[0])}</td><td>${esc(f.celdas[1])}</td><td class="r-${f.cls}">${esc(f.celdas[2])}</td><td>${esc(f.celdas[3])}</td></tr>`).join('') +
          '</tbody></table>';
      }
      if (G.contenidos.length) h += '<h3>Contenidos trabajados</h3><ul>' + G.contenidos.map(c => `<li>${esc(c)}</li>`).join('') + '</ul>';
      h += '</div>';
    });
    return h + '<p class="pie">Por protección de datos, los alumnos figuran solo con iniciales.</p>';
  }

  // ---------- PDF (generado en el propio móvil, sin servicios externos) ----------
  // Anchos de letra de Helvetica y Helvetica-Bold (caracteres 32 a 126), en milésimas
  const W_R = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const W_B = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  const W_EXTRA = { 'º': 365, 'ª': 370, '¿': 611, '¡': 333, '·': 278, '–': 556, '—': 1000, '“': 333, '”': 333, '‘': 222, '’': 222, '…': 1000, '•': 350, '€': 556 };
  const WINANSI = { '€': 0x80, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };

  // Quita lo que la fuente del PDF no puede mostrar (emojis, etc.)
  function limpiar(s) {
    let out = '';
    for (const ch of String(s == null ? '' : s)) {
      const c = ch.codePointAt(0);
      if (ch === '\n' || (c >= 32 && c < 127) || (c >= 0xA0 && c <= 0xFF) || WINANSI[ch]) out += ch;
      else if (c === 9) out += ' ';
    }
    return out;
  }
  function anchoChar(ch, bold) {
    const t = bold ? W_B : W_R;
    let c = ch.charCodeAt(0);
    if (c >= 32 && c <= 126) return t[c - 32];
    const base = ch.normalize('NFD').charCodeAt(0);
    if (base >= 32 && base <= 126) return t[base - 32];
    return W_EXTRA[ch] || 556;
  }
  function anchoTexto(s, size, bold) { let w = 0; for (const ch of s) w += anchoChar(ch, bold); return w * size / 1000; }
  function pdfTexto(s) {
    let out = '';
    for (const ch of s) {
      const c = ch.codePointAt(0);
      const b = c < 128 ? c : (c >= 0xA0 && c <= 0xFF) ? c : WINANSI[ch];
      if (b == null || b < 32) continue;
      const x = String.fromCharCode(b);
      out += (x === '(' || x === ')' || x === '\\') ? '\\' + x : x;
    }
    return out;
  }
  function partir(s, maxW, size, bold) {
    const lineas = [];
    String(s).split('\n').forEach(par => {
      let lin = '';
      par.split(/\s+/).filter(Boolean).forEach(p => {
        const prueba = lin ? lin + ' ' + p : p;
        if (anchoTexto(prueba, size, bold) <= maxW) { lin = prueba; return; }
        if (lin) lineas.push(lin);
        let w = p;
        while (anchoTexto(w, size, bold) > maxW && w.length > 1) {
          let k = w.length - 1;
          while (k > 1 && anchoTexto(w.slice(0, k), size, bold) > maxW) k--;
          lineas.push(w.slice(0, k)); w = w.slice(k);
        }
        lin = w;
      });
      lineas.push(lin);
    });
    return lineas.length ? lineas : [''];
  }

  function crearPDF(m) {
    const PW = 595.28, PH = 841.89, ML = 42, MR = 42, MT = 46, MB = 54, CW = PW - ML - MR;
    const NEGRO = [0.13, 0.13, 0.13], GRIS = [0.42, 0.42, 0.42], VERDE = [0.247, 0.561, 0.478], BORDE = [0.75, 0.75, 0.75];
    const COLOR = { ok: [0.18, 0.48, 0.3], no: [0.63, 0.36, 0.08], falta: [0.35, 0.35, 0.35], sin: [0.69, 0.49, 0] };
    const paginas = [];
    let ops, y;
    const n = v => String(Math.round(v * 100) / 100);
    const rgb = c => c.map(n).join(' ');
    const nueva = () => { ops = []; paginas.push(ops); y = MT; };
    const txt = (s, x, yy, size, bold, color) => ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${n(x)} ${n(PH - yy)} Td (${pdfTexto(s)}) Tj ET`);
    const linea = (x1, y1, x2, y2, color, w) => ops.push(`${rgb(color)} RG ${w} w ${n(x1)} ${n(PH - y1)} m ${n(x2)} ${n(PH - y2)} l S`);
    const caja = (x, yy, w, h, color) => ops.push(`${rgb(color)} rg ${n(x)} ${n(PH - yy - h)} ${n(w)} ${n(h)} re f`);
    const parrafo = (s, size, bold, color, despues) => {
      const lh = size * 1.32;
      partir(limpiar(s), CW, size, bold).forEach(l => {
        if (y + lh > PH - MB) nueva();
        txt(l, ML, y + size, size, bold, color); y += lh;
      });
      y += despues || 0;
    };
    const titulo = (s, size) => {
      size = size || 12.5;
      if (y + size + 70 > PH - MB) nueva();
      y += 8; txt(limpiar(s), ML, y + size, size, true, NEGRO); y += size + 6;
      linea(ML, y, ML + CW, y, VERDE, 1.4); y += 8;
    };
    const tabla = (cols, filas, size) => {
      const lh = size * 1.25, pad = 4;
      const anchos = cols.map(c => c.w * CW);
      const medir = f => {
        const ls = f.celdas.map((c, i) => partir(limpiar(c), anchos[i] - 2 * pad, size, f.negrita));
        return { ls, h: Math.max.apply(null, ls.map(l => l.length)) * lh + 2 * pad };
      };
      const cab = { celdas: cols.map(c => c.t), negrita: true, fondo: [0.886, 0.945, 0.925] };
      const dibujar = (f, med) => {
        if (f.fondo) caja(ML, y, CW, med.h, f.fondo);
        let x = ML;
        med.ls.forEach((lineas, i) => {
          const color = (f.colores && f.colores[i]) || NEGRO;
          lineas.forEach((l, k) => {
            const tx = cols[i].c ? x + (anchos[i] - anchoTexto(l, size, f.negrita)) / 2 : x + pad;
            txt(l, tx, y + pad + size * 0.85 + k * lh, size, f.negrita, color);
          });
          x += anchos[i];
        });
        linea(ML, y, ML + CW, y, BORDE, 0.5); linea(ML, y + med.h, ML + CW, y + med.h, BORDE, 0.5);
        let xx = ML; linea(xx, y, xx, y + med.h, BORDE, 0.5);
        anchos.forEach(w => { xx += w; linea(xx, y, xx, y + med.h, BORDE, 0.5); });
        y += med.h;
      };
      const mCab = medir(cab);
      if (y + mCab.h + (filas[0] ? medir(filas[0]).h : 0) > PH - MB) nueva();
      dibujar(cab, mCab);
      filas.forEach(f => {
        const med = medir(f);
        if (y + med.h > PH - MB) { nueva(); dibujar(cab, mCab); }
        dibujar(f, med);
      });
      y += 8;
    };

    nueva();
    txt(limpiar(m.titulo), ML, y + 18, 18, true, NEGRO); y += 28;
    parrafo(m.periodo, 11, true, NEGRO, 2);
    m.meta.forEach(t => parrafo(t, 10, false, GRIS, 0));
    y += 6;
    if (!m.grupos.length) parrafo('No hay sesiones de apoyo programadas en este periodo.', 11, false, NEGRO, 0);
    else {
      titulo('Resumen general');
      const k = m.cabResumen.length - 1;
      const cols = [{ t: m.cabResumen[0], w: 0.16 }].concat(m.cabResumen.slice(1).map(t => ({ t, w: 0.84 / k, c: true })));
      const filas = m.resumen.map(f => ({ celdas: f.map(String) }));
      if (m.total) filas.push({ celdas: m.total.map(String), negrita: true, fondo: [0.95, 0.95, 0.95] });
      tabla(cols, filas, 8);
      if (m.porcentaje) parrafo(m.porcentaje, 10, false, NEGRO, 4);
      if (m.dias.length) {
        titulo('Días sin clase o sin apoyos en el periodo');
        tabla([{ t: 'Fechas', w: 0.32 }, { t: 'Tipo', w: 0.2 }, { t: 'Motivo', w: 0.48 }], m.dias.map(f => ({ celdas: f })), 9);
      }
      m.grupos.forEach(G => {
        nueva();
        txt(limpiar(G.g), ML, y + 16, 16, true, NEGRO); y += 22;
        linea(ML, y, ML + CW, y, VERDE, 1.4); y += 10;
        if (G.horario) parrafo('Horario: ' + G.horario, 10, false, GRIS, 2);
        parrafo(G.stats, 10, false, NEGRO, 4);
        if (G.filas.length) {
          titulo('Sesiones', 11.5);
          tabla([{ t: 'Fecha', w: 0.15 }, { t: 'Hora', w: 0.13 }, { t: 'Resultado', w: 0.3 }, { t: 'Detalle', w: 0.42 }],
            G.filas.map(f => ({ celdas: f.celdas, colores: [null, null, COLOR[f.cls], null] })), 8.5);
        }
        if (G.contenidos.length) {
          titulo('Contenidos trabajados', 11.5);
          G.contenidos.forEach(c => parrafo('•  ' + c, 10, false, NEGRO, 1));
        }
      });
      y += 10;
      parrafo('Por protección de datos, los alumnos figuran solo con iniciales.', 8.5, false, GRIS, 0);
    }

    // Pie de página con número
    const N = paginas.length;
    paginas.forEach((p, i) => {
      ops = p;
      const pie = `Página ${i + 1} de ${N}`;
      txt(limpiar(`${m.titulo} · ${m.nombre}`), ML, PH - 26, 8, false, GRIS);
      txt(pie, PW - MR - anchoTexto(pie, 8, false), PH - 26, 8, false, GRIS);
    });

    // Montaje del archivo PDF
    const objs = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      `<< /Title (${pdfTexto(limpiar(m.titulo + ' - ' + m.nombre))}) /Producer (Apoyos) >>`
    ];
    const kids = [];
    paginas.forEach(p => {
      const stream = p.join('\n');
      objs.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      const c = objs.length;
      objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${c} 0 R >>`);
      kids.push(objs.length + ' 0 R');
    });
    objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return { bytes, paginas: N };
  }

  function nombreInforme(rango, ext) {
    return 'informe-apoyos-' + state.curso + '-' + (rango.archivo || rango.name).normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() + '.' + ext;
  }

  function renderInforme() {
    const f = ui.inf;
    $app.innerHTML = `<style>${INFORME_CSS}</style><div class="no-print">
        <button class="btn" data-action="volverResumen">‹ Volver al resumen</button>
        <h2>¿De qué periodo quieres el informe?</h2>
        <div class="set-block">
          <select id="inf-tri" data-bind="inf.tri" aria-label="Periodo del informe">${opcionesTrimestre(f.tri, true)}
            <option value="fechas" ${f.tri === 'fechas' ? 'selected' : ''}>Elegir fechas</option></select>
          <div class="two" style="margin-top:12px"><div><label for="inf-from">Desde</label><input type="date" id="inf-from" value="${f.from}" data-bind="inf.from"></div>
          <div><label for="inf-to">Hasta</label><input type="date" id="inf-to" value="${f.to}" data-bind="inf.to"></div></div>
          <p class="err" id="inf-err" hidden></p>
        </div>
        <div class="btn-row">
          <button class="btn big primary" id="inf-pdf" data-action="pdf">📄 Exportar en PDF</button>
          <button class="btn full" id="inf-imp" data-action="imprimir">🖨️ Imprimir</button>
        </div>
        <p class="hint">Al exportar, el móvil te deja guardar el PDF, enviarlo por correo o imprimirlo. Cada grupo empieza en una página nueva.</p>
      </div>
      <div class="inf" id="inf-cuerpo" style="margin-top:14px"></div>`;
    pintarInforme();
  }

  // Solo se cambia el contenido del informe, para no cerrar el selector de fecha del móvil
  function pintarInforme() {
    const err = errorPeriodo(), e = document.getElementById('inf-err'), c = document.getElementById('inf-cuerpo');
    e.textContent = err; e.hidden = !err;
    document.getElementById('inf-pdf').disabled = document.getElementById('inf-imp').disabled = !!err;
    c.hidden = !!err;
    c.innerHTML = err ? '' : informeHTML(datosInforme().modelo).replace(/<table>/g, '<div class="tw"><table>').replace(/<\/table>/g, '</table></div>');
  }

  function cambiarPeriodo(campo, valor) {
    const f = ui.inf;
    f[campo] = valor;
    if (campo === 'tri') {
      const r = rangoTrimestre(valor);
      if (valor !== 'fechas' && r) { f.from = r.from; f.to = r.to; }
      document.getElementById('inf-from').value = f.from;
      document.getElementById('inf-to').value = f.to;
    } else {
      f.tri = 'fechas';
      document.getElementById('inf-tri').value = 'fechas';
    }
    pintarInforme();
  }

  // ---------- Ajustes ----------
  function rangoTexto(r) {
    return r.to && r.to !== r.from ? `Del ${fechaNum(r.from)} al ${fechaNum(r.to)}` : cap(fechaLarga(r.from));
  }

  function renderAjustes() {
    const activas = state.schedule.filter(s => !s.hasta || s.hasta >= today())
      .sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start));
    const lb = state.lastBackup;
    let h = `<h1>Ajustes</h1>
      <h2>🎒 Curso escolar</h2>
      <div class="set-block">
        <p style="margin:0">Curso abierto: <b>${esc(state.curso)}</b></p>
        ${esUltimoCurso() ? `<p class="hint">Cuando cambie tu horario el curso que viene, empieza un curso nuevo. Lo anotado en este se conserva.</p>
        <div class="btn-row"><button class="btn full primary" data-action="nuevoCurso">Empezar un curso nuevo</button></div>` : ''}
        ${state.archivo.length ? `<p class="hint" style="margin-top:14px">Otros cursos guardados:</p>
        <div class="btn-row" style="margin-top:6px">${cursosGuardados().map(c => `<button class="btn full" data-action="verCurso" data-curso="${esc(c)}">📚 Ver el curso ${esc(c)}</button>`).join('')}</div>` : ''}
      </div>

      <h2>🗓️ Horario de apoyos</h2>
      ${listaSesiones(activas)}
      <h3 style="margin:16px 0 8px">Añadir apoyos</h3>
      ${opcionesHorario()}

      <h2>📚 Trimestres (curso ${esc(state.curso)})</h2>
      <div class="set-block">${trimestresHTML()}</div>

      <h2>📍 Periodo de registro</h2>
      <div class="set-block">
        <div class="two"><div><label>Contar apoyos desde</label><input type="date" value="${state.startDate}" data-bind="startDate"></div>
        <div><label>Hasta</label><input type="date" value="${state.endDate}" data-bind="endDate"></div></div>
        <p class="hint">Antes de la primera fecha no aparecen apoyos pendientes.</p>
      </div>

      <h2>🎄 Días sin clase (festivos y vacaciones)</h2>
      ${listaRangos('noClass')}
      <div class="btn-row"><button class="btn full" data-action="addRango" data-list="noClass">＋ Añadir día o vacaciones</button></div>

      <h2>🚫 Días sin apoyos (aunque haya clase)</h2>
      ${listaRangos('noSupport')}
      <div class="btn-row"><button class="btn full" data-action="addRango" data-list="noSupport">＋ Añadir día sin apoyos</button></div>

      <h2>📄 Datos para el informe</h2>
      <div class="set-block">
        <label class="f" style="margin-top:0" for="a-centro">Centro</label>
        <input type="text" id="a-centro" value="${esc(state.centro)}" data-bind="centro">
        <label class="f" for="a-maestra">Tu nombre (opcional)</label>
        <input type="text" id="a-maestra" value="${esc(state.maestra)}" data-bind="maestra" placeholder="Si quieres que aparezca en el informe">
      </div>

      <h2>💾 Copia de seguridad</h2>
      <div class="set-block">
        <p style="margin-top:0">${lb ? `Última copia: <b>${fechaNum(lb.slice(0, 10))}</b>` : '<b>Aún no has hecho ninguna copia.</b>'}</p>
        <p class="hint">La copia es un archivo .json. Guárdalo en «Archivos», en la nube o envíatelo por correo. Incluye todos tus cursos y sirve para recuperarlo todo en otro móvil.</p>
        <div class="btn-row">
          <button class="btn full primary" data-action="backup">Hacer copia de seguridad</button>
          <button class="btn full" data-action="restore">Restaurar una copia</button>
        </div>
      </div>

      <h2>⬇️ Exportar</h2>
      <div class="btn-row">
        <button class="btn full" data-action="csvTodo">Exportar todo a CSV</button>
        <button class="btn full" data-action="tab" data-tab="resumen">Texto de resumen por grupo</button>
      </div>

      <h2>🤝 Compartir la app</h2>
      <div class="set-block">
        <p class="hint" style="margin-top:0">Envía la app a otros docentes. Reciben la app vacía, para poner su propio horario: tus registros no se envían.</p>
        <div class="btn-row"><button class="btn full" data-action="compartirApp">Enviar el enlace de la app</button></div>
      </div>

      <h2>ℹ️ Información</h2>
      <div class="set-block small-text">
        <p style="margin-top:0">🔒 <b>Protección de datos:</b> escribe a los alumnos solo con iniciales. Los datos se guardan únicamente en este móvil; la app no envía nada a ningún sitio.</p>
        <p>🔔 <b>Notificaciones:</b> no se incluyen porque no funcionan de forma fiable en una app sin servidor. El contador de pendientes te avisa al abrirla.</p>
        <p style="margin-bottom:0" class="muted">Registro de apoyos · versión ${APP_VERSION}</p>
      </div>
      <div class="btn-row"><button class="btn full danger" data-action="borrarTodo">Borrar todos los datos</button></div>`;
    $app.innerHTML = h;
  }

  function listaSesiones(lista) {
    if (!lista.length) return '<p class="empty">Aún no has añadido ningún apoyo.</p>';
    return `<div class="list">${lista.map(s => `
        <button class="row" data-action="editSesion" data-id="${esc(s.id)}">
          <span class="grow"><div class="t1">${cap(DIAS[s.weekday])} · ${hora(s.start)}–${hora(s.end)} · ${esc(s.group)}</div>
          <div class="t2">${esc([s.alumnos, s.usual].filter(Boolean).join(' · ') || 'Toca para añadir alumnado y contenidos')}${s.desde ? ' · desde ' + fechaNum(s.desde) : ''}${s.hasta ? ' · hasta ' + fechaNum(s.hasta) : ''}</div></span>
          <span class="muted">›</span>
        </button>`).join('')}</div>`;
  }

  function trimestresHTML() {
    return state.trimesters.map((t, i) => `
        <div class="tri"><b>${esc(t.name)}</b>
          <div class="two"><div><label>Empieza</label><input type="date" value="${t.from}" data-bind="tri.${i}.from"></div>
          <div><label>Termina</label><input type="date" value="${t.to}" data-bind="tri.${i}.to"></div></div></div>`).join('');
  }

  // ---------- Leer el horario de una foto o un archivo ----------
  function opcionesHorario() {
    const op = (accion, icono, titulo, sub) => `<button class="opcion" data-action="${accion}" data-id=""><span class="oi">${icono}</span>
      <span><b>${titulo}</b><small>${sub}</small></span></button>`;
    return `<div class="opciones">
      ${op('editSesion', '✍️', 'A mano', 'Escribes cada apoyo: día, hora y grupo')}
      ${op('leerFoto', '📷', 'Con una foto o imagen', 'Haz una foto al horario o elige una que ya tengas')}
      ${op('leerArchivo', '📄', 'Con un archivo', 'PDF, Word o Excel')}</div>`;
  }

  function pedirArchivo(accept) {
    const viejo = document.getElementById('file-horario');
    if (viejo) viejo.remove();
    const inp = document.createElement('input');
    inp.type = 'file'; inp.id = 'file-horario'; inp.accept = accept; inp.hidden = true;
    inp.addEventListener('change', e => { e.stopPropagation(); if (inp.files[0]) leerHorario(inp.files[0]); });
    document.body.appendChild(inp);
    inp.click();
  }

  function cargarLector() {
    if (window.Lector) return Promise.resolve();
    return new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = 'lector.js'; s.onload = ok; s.onerror = () => { s.remove(); mal(new Error()); };
      document.head.appendChild(s);
    });
  }

  async function leerHorario(file) {
    const turno = ui.lectura = {};
    abrirSheet(`${sheetHead('Leyendo tu horario', '')}
      <div class="leyendo"><div class="giro"></div><p id="progreso">Un momento…</p>
      <p class="hint">Se lee en tu propio móvil: el horario no se envía a ningún sitio. La primera vez puede tardar más.</p></div>`);
    try {
      await cargarLector();
      const res = await Lector.leer(file, m => { const p = document.getElementById('progreso'); if (p && ui.lectura === turno) p.textContent = m; });
      if (ui.lectura !== turno) { if (res.imagen) URL.revokeObjectURL(res.imagen); return; }
      revisarLectura(res);
    } catch (e) {
      if (ui.lectura !== turno) return;
      ui.lectura = null;
      const msg = e && e.aviso ? e.message : 'No se ha podido leer este archivo. Prueba con otro o ponlo a mano.';
      abrirSheet(`${sheetHead('No he podido leerlo', '')}
        <div class="notice">${esc(msg)}</div>
        <div class="set-block" style="margin-top:12px"><b>Para que la foto salga bien:</b>
          <ul class="pasos"><li>Pon el horario en una mesa, con buena luz y sin sombras.</li><li>Haz la foto de frente, sin inclinarla.</li><li>Que se vea la tabla entera, con los días y las horas.</li><li>Si lo tienes en el ordenador o en un PDF, el archivo se lee mejor.</li></ul></div>
        <h2>Prueba otra vez</h2>${opcionesHorario()}`);
    }
  }

  function revisarLectura(res) {
    const lista = res.sesiones.map(s => Object.assign({}, s, Lector.interpretar(s.text)));
    ui.lectura = { lista, imagen: res.imagen, revisando: true };
    const n = lista.filter(s => s.apoyo).length;
    let h = `${sheetHead('Revisa tu horario', '')}
      <p>He encontrado <b>${lista.length}</b> ${lista.length === 1 ? 'casilla' : 'casillas'}. ${n ? `He marcado ${n === 1 ? 'la que pone' : `las ${n} que ponen`} apoyo o refuerzo.` : ''} <b>Marca solo tus apoyos</b> y corrige lo que esté mal.</p>
      ${res.imagen ? `<details><summary>Ver la foto</summary><img class="foto-horario" src="${res.imagen}" alt="Foto de tu horario"></details>` : ''}`;
    [1, 2, 3, 4, 5].forEach(d => {
      const del = lista.map((s, i) => ({ s, i })).filter(x => x.s.weekday === d);
      if (!del.length) return;
      h += `<h2>${cap(DIAS[d])}</h2><div class="list">` + del.map(({ s, i }) => `
        <div class="leida"><label class="check"><input type="checkbox" id="l-${i}" data-leida="${i}" ${s.apoyo ? 'checked' : ''}>
          <span><b>${s.start ? `${hora(s.start)}–${hora(s.end)}` : 'Sin hora'}</b> · ${esc(s.text)}</span></label>
          <div id="lc-${i}" ${s.apoyo ? '' : 'hidden'}>
            <div class="two"><div><label for="li-${i}">Empieza</label><input type="time" id="li-${i}" value="${s.start}"></div>
            <div><label for="lf-${i}">Termina</label><input type="time" id="lf-${i}" value="${s.end}"></div></div>
            <label class="f" for="lg-${i}">Grupo</label><input type="text" id="lg-${i}" value="${esc(s.grupo)}" placeholder="P. ej.: 3º EP">
            <label class="f" for="la-${i}">Alumnado (opcional)</label><input type="text" id="la-${i}" data-iniciales placeholder="Iniciales, p. ej.: M. G., A. R.">
            <label class="f" for="lu-${i}">Lo que se trabaja (opcional)</label><input type="text" id="lu-${i}" value="${esc(s.usual)}"></div></div>`).join('') + '</div>';
    });
    h += `<p class="err" id="err" hidden></p>
      <div class="btn-row"><button class="btn big primary" data-action="guardarLectura">Añadir los marcados</button></div>
      <p class="hint">Si falta algún apoyo, después puedes añadirlo a mano.</p>`;
    abrirSheet(h);
  }

  function guardarLectura() {
    const v = id => document.getElementById(id).value.trim();
    const nuevas = [];
    for (let i = 0; i < ui.lectura.lista.length; i++) {
      if (!document.getElementById('l-' + i).checked) continue;
      const s = { id: 's' + uid(), weekday: ui.lectura.lista[i].weekday, start: v('li-' + i), end: v('lf-' + i), group: v('lg-' + i), alumnos: v('la-' + i), usual: v('lu-' + i) };
      const falla = !s.group ? 'Escribe el grupo' : !s.start || !s.end || s.end <= s.start ? 'Revisa las horas' : '';
      if (falla) {
        mostrarError(`${falla} del apoyo del ${DIAS[s.weekday]}${s.start ? ' a las ' + hora(s.start) : ''}.`);
        document.getElementById('lc-' + i).scrollIntoView({ block: 'center', behavior: 'smooth' });
        document.getElementById(!s.group ? 'lg-' + i : 'li-' + i).focus({ preventScroll: true });
        return;
      }
      if (state.setup && today() > state.startDate) s.desde = today();
      const ya = state.schedule.some(x => x.weekday === s.weekday && x.start === s.start && x.group === s.group && (!x.hasta || x.hasta >= today()));
      if (!ya) nuevas.push(s);
    }
    if (!ui.lectura.lista.some((s, i) => document.getElementById('l-' + i).checked)) return mostrarError('Marca al menos un apoyo.');
    state.schedule.push(...nuevas);
    if (save()) { cerrarSheet(); toast(nuevas.length ? `✓ ${nuevas.length} apoyo${nuevas.length > 1 ? 's' : ''} añadido${nuevas.length > 1 ? 's' : ''}` : 'Esos apoyos ya estaban en tu horario'); render(); }
  }

  // ---------- Cursos escolares ----------
  const cursosGuardados = () => state.archivo.map(c => c.curso).sort().reverse();
  const ultimoCurso = () => [state.curso].concat(cursosGuardados()).sort().pop();
  const esUltimoCurso = () => state.curso === ultimoCurso();

  function extraerCurso() {
    const c = {};
    DATOS_CURSO.forEach(k => { c[k] = state[k]; });
    return c;
  }

  function irAlInicio(tab) {
    ui.tab = tab || 'hoy';
    ui.viewDate = today();
    ui.hist = { group: '', tri: 'curso' };
    ui.res = { tri: null, group: '' };
    render(); window.scrollTo(0, 0);
  }

  // Abre otro curso guardado; el que estaba abierto pasa al archivo
  function verCurso(curso) {
    const i = state.archivo.findIndex(c => c.curso === curso);
    if (i < 0) return;
    const otro = state.archivo[i];
    state.archivo[i] = extraerCurso();
    Object.assign(state, otro);
    if (save()) irAlInicio(esUltimoCurso() ? 'hoy' : 'resumen');
  }

  function nuevoCurso() {
    const aviso = today() <= state.endDate ? `El curso ${state.curso} todavía no ha terminado (acaba el ${fechaNum(state.endDate)}).\n\n` : '';
    if (!confirm(`${aviso}¿Empezar un curso nuevo?\n\nTodo lo del curso ${state.curso} se guarda y podrás consultarlo en Ajustes. Después pondrás tu nuevo horario.`)) return;
    const viejo = extraerCurso();
    const sig = cursoSiguiente(state.curso), hoy = cursoDe(today());
    const nuevo = defaultState(hoy > sig ? hoy : sig);
    state.archivo.push(viejo);
    DATOS_CURSO.forEach(k => { state[k] = nuevo[k]; });
    state.centro = viejo.centro; state.maestra = viejo.maestra;
    state.anterior = viejo.curso;
    state.setup = false;
    if (save()) irAPaso(1);
  }

  function cancelarNuevoCurso() {
    if (!confirm(`¿Dejar el curso nuevo para más adelante?\n\nVolverás al curso ${state.anterior} tal como estaba.`)) return;
    const i = state.archivo.findIndex(c => c.curso === state.anterior);
    if (i < 0) return;
    Object.assign(state, state.archivo[i]);
    state.archivo.splice(i, 1);
    delete state.anterior;
    state.setup = true;
    if (save()) irAlInicio();
  }

  function cursosDisponibles() {
    const hoy = cursoDe(today());
    const out = [state.anterior ? cursoSiguiente(state.anterior) : hoy];
    const fin = cursoSiguiente(hoy);
    while (out[out.length - 1] < fin) out.push(cursoSiguiente(out[out.length - 1]));
    if (!out.includes(state.curso)) out.unshift(state.curso);
    return out;
  }

  // ---------- Configuración inicial (y de cada curso nuevo) ----------
  const instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  function irAPaso(n) {
    state.paso = n; save(); render(); window.scrollTo(0, 0);
  }

  function ayudaInstalar() {
    if (instalada()) return '';
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(navigator.userAgent);
    if (!ios && !android) {
      return '<div class="notice info" style="text-align:left">📱 <b>Esta app está pensada para el móvil.</b> Abre esta misma dirección en tu teléfono para instalarla.</div>';
    }
    const pasos = ios
      ? ['Abre esta página en <b>Safari</b> (no desde WhatsApp ni otra app).', 'Pulsa el botón <b>Compartir</b> (el cuadrado con la flecha hacia arriba).', 'Elige <b>Añadir a pantalla de inicio</b> y pulsa <b>Añadir</b>.', 'Abre la app desde el <b>icono del libro</b> y configúrala allí.']
      : ['Abre esta página en <b>Chrome</b>.', 'Pulsa el menú <b>⋮</b> (arriba a la derecha).', 'Elige <b>Añadir a pantalla de inicio</b> o <b>Instalar aplicación</b>.', 'Abre la app desde el <b>icono del libro</b>.'];
    return `<div class="notice" style="text-align:left">📲 <b>Primero, instala la app en tu móvil:</b>
      <ol class="pasos">${pasos.map(p => `<li>${p}</li>`).join('')}</ol>
      ${ui.instalar ? '<button class="btn small primary" data-action="instalar">Instalar ahora</button>' : ''}
      ${ios ? '<p class="hint">Si la configuras aquí, en el navegador, tendrás que repetirlo en la app instalada.</p>' : ''}</div>`;
  }

  function renderConfig() {
    const p = state.paso;
    if (!p) {
      const inst = instalada();
      $app.innerHTML = `<div class="bienvenida"><img src="icons/icon-192.png" alt="">
        <h1>Registro de apoyos</h1>
        <p>Anota cada día tus sesiones de apoyo en dos toques y saca el informe del trimestre en PDF.</p></div>
        ${ayudaInstalar()}
        <div class="set-block" style="margin-top:14px">
          <h3>Vas a configurarla en 3 pasos</h3>
          <ol class="pasos"><li>Curso y centro</li><li>Tu horario de apoyos</li><li>Calendario del curso</li></ol>
        </div>
        <div class="notice info">🔒 <b>Protección de datos.</b> Todo se guarda solo en este móvil: nadie más lo ve y la app no envía nada. Escribe a los alumnos <b>solo con iniciales</b> y sigue las normas de tu centro.</div>
        <div class="btn-row"><button class="btn big ${inst ? 'primary' : ''}" data-action="empezarConfig">${inst ? 'Empezar' : 'Continuar sin instalar'}</button>
        <button class="btn full" data-action="restore">Ya la usaba: restaurar una copia</button></div>`;
      return;
    }
    const titulos = ['', 'Curso y centro', 'Tu horario de apoyos', 'Calendario del curso'];
    let h = `<p class="paso">${state.anterior ? 'Curso nuevo · ' : ''}Paso ${p} de 3</p><div class="barra"><i style="width:${Math.round(p * 100 / 3)}%"></i></div><h1>${titulos[p]}</h1>`;
    if (p === 1) {
      h += `<div class="set-block">
        <label class="f" style="margin-top:0" for="c-curso">Curso escolar</label>
        <select id="c-curso" data-bind="curso">${cursosDisponibles().map(c => `<option ${c === state.curso ? 'selected' : ''}>${c}</option>`).join('')}</select>
        <label class="f" for="c-centro">Centro (opcional)</label>
        <input type="text" id="c-centro" value="${esc(state.centro)}" data-bind="centro" placeholder="P. ej.: CEIP…">
        <label class="f" for="c-maestra">Tu nombre (opcional)</label>
        <input type="text" id="c-maestra" value="${esc(state.maestra)}" data-bind="maestra">
        <p class="hint">El centro y tu nombre solo se usan en la cabecera del informe.</p></div>`;
    } else if (p === 2) {
      const lista = state.schedule.slice().sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start));
      const anterior = state.archivo.find(c => c.curso === state.anterior);
      const copiar = anterior && anterior.schedule.length && !lista.length
        ? `<button class="btn full" data-action="copiarHorario">Copiar el horario del ${esc(state.anterior)} y cambiarlo</button>` : '';
      h += lista.length
        ? `<p>Estos son tus apoyos. Toca uno para cambiarlo o quitarlo.</p>${listaSesiones(lista)}
          <h2>Añadir más</h2>${opcionesHorario()}`
        : `<p>¿Cómo quieres poner tu horario?</p>${opcionesHorario()}${copiar ? `<div class="btn-row">${copiar}</div>` : ''}`;
    } else {
      const hayOficial = CALENDARIO.curso === state.curso;
      if (hayOficial) {
        h += state.calendario === CALENDARIO.id
          ? '<div class="notice info" style="margin:0 0 14px">✓ Calendario de Granada cargado. Revisa las fechas y añade las fiestas locales.</div>'
          : `<div class="set-block" style="margin-bottom:14px"><b>¿Trabajas en la provincia de Granada?</b>
            <p class="hint">Carga los trimestres y festivos oficiales de Primaria. Si trabajas en otro sitio, escribe las fechas tú.</p>
            <div class="btn-row"><button class="btn full primary" data-action="cargarCalendario">Cargar el calendario de Granada</button></div></div>`;
      }
      h += `<h2>Trimestres</h2><div class="set-block">${trimestresHTML()}
          <p class="hint">Míralas en el calendario escolar de tu provincia. Hacen falta para el informe de cada trimestre; puedes dejarlas para después.</p></div>
        <h2>¿Desde cuándo cuentas los apoyos?</h2><div class="set-block">
          <div class="two"><div><label>Contar desde</label><input type="date" value="${state.startDate}" data-bind="startDate"></div>
          <div><label>Último día de clase</label><input type="date" value="${state.endDate}" data-bind="endDate"></div></div>
          <p class="hint">Antes de la primera fecha no aparecerá nada pendiente. Si quieres anotar también apoyos ya dados, pon una fecha anterior.</p></div>
        <h2>Festivos y vacaciones</h2>${listaRangos('noClass')}
        <div class="btn-row"><button class="btn full" data-action="addRango" data-list="noClass">＋ Añadir día o vacaciones</button></div>
        <p class="hint">También puedes añadirlos más adelante en Ajustes.</p>`;
    }
    h += `<p class="err" id="err-config" hidden></p>
      <div class="btn-row" style="margin-top:22px"><button class="btn big primary" data-action="pasoSiguiente">${p === 3 ? '✓ Terminar' : 'Siguiente'}</button>
      ${p > 1 || !state.anterior ? '<button class="btn full" data-action="pasoAtras">‹ Atrás</button>' : ''}
      ${state.anterior ? `<button class="link" data-action="cancelarNuevoCurso">Cancelar y volver al curso ${esc(state.anterior)}</button>` : ''}</div>`;
    $app.innerHTML = h;
  }

  function errorConfig(msg) {
    const e = document.getElementById('err-config');
    e.textContent = msg; e.hidden = false;
    e.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function pasoSiguiente() {
    if (state.paso === 2 && !state.schedule.length &&
      !confirm('No has añadido ningún apoyo. ¿Seguir de todos modos?\n\nPodrás añadirlos después en Ajustes.')) return;
    if (state.paso < 3) { irAPaso(state.paso + 1); return; }
    if (!state.startDate || !state.endDate) return errorConfig('Escribe desde qué día cuentas los apoyos y el último día de clase.');
    if (state.endDate < state.startDate) return errorConfig('El último día de clase debe ser posterior al día desde el que cuentas.');
    let previo = '';
    for (const t of state.trimesters) {
      if (!t.from !== !t.to) return errorConfig(`Al ${t.name} le falta una de las dos fechas.`);
      if (!t.from) continue;
      if (t.to < t.from || t.from <= previo) return errorConfig(`Revisa las fechas del ${t.name}: no están en orden.`);
      previo = t.to;
    }
    state.setup = true; state.paso = 0;
    delete state.anterior;
    if (save()) { irAlInicio(); toast('✓ ¡Todo listo!'); }
  }

  // Los campos se guardan al cambiar. No se vuelve a dibujar la pantalla, para no cerrar el selector de fecha
  function cambioEnConfig(b, el) {
    if (b === 'curso') {
      state.curso = el.value;
      Object.assign(state, fechasIniciales(el.value)); // el calendario depende del curso
    } else if (b.startsWith('tri.')) {
      const [, i, k] = b.split('.');
      state.trimesters[Number(i)][k] = el.value;
      const poner = (campo, v) => { state[campo] = v; const x = $app.querySelector(`[data-bind="${campo}"]`); if (x) x.value = v; };
      if (b === 'tri.0.from' && el.value && state.startDate < el.value) poner('startDate', el.value);
      if (b === 'tri.2.to' && el.value) poner('endDate', el.value);
    } else state[b] = el.value.trim();
    save();
  }

  function copiarHorario() {
    const c = state.archivo.find(x => x.curso === state.anterior);
    if (!c) return;
    // Solo el horario vigente al final del curso, sin las fechas de aquel curso
    state.schedule = c.schedule.filter(s => !s.hasta || s.hasta >= c.endDate)
      .map(s => ({ id: 's' + uid(), weekday: s.weekday, start: s.start, end: s.end, group: s.group, alumnos: s.alumnos || '', usual: s.usual }));
    save(); render(); toast('✓ Horario copiado. Toca cada apoyo para cambiarlo.');
  }

  function cargarCalendario() {
    state.trimesters = CALENDARIO.trimestres.map(t => Object.assign({}, t));
    CALENDARIO.noLectivos.forEach(r => {
      if (!state.noClass.some(x => x.from === r.from && (x.to || '') === r.to)) state.noClass.push(Object.assign({}, r));
    });
    const ini = CALENDARIO.trimestres[0].from;
    if (!state.startDate || state.startDate < ini) state.startDate = ini;
    state.endDate = CALENDARIO.fin;
    state.calendario = CALENDARIO.id;
    save(); render(); window.scrollTo(0, 0);
  }

  async function compartirApp() {
    const url = location.origin + location.pathname.replace(/index\.html$/, '');
    if (navigator.share) {
      try { await navigator.share({ title: 'Registro de apoyos', text: 'App para registrar tus sesiones de apoyo. Ábrela en el móvil y sigue los pasos para instalarla:', url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copiar(url, '✓ Enlace copiado. Pégalo en un mensaje.');
  }

  function listaRangos(list) {
    const arr = state[list].slice().sort((a, b) => a.from.localeCompare(b.from));
    if (!arr.length) return `<p class="empty">${list === 'noClass' ? 'Aún no has añadido festivos ni vacaciones.' : 'Ninguno por ahora.'}</p>`;
    return '<div class="list">' + arr.map(r => `
      <div class="row"><span class="grow"><div class="t1">${esc(r.label || (list === 'noClass' ? 'Sin clase' : 'Sin apoyos'))}</div>
      <div class="t2">${rangoTexto(r)}</div></span>
      <button class="del" data-action="delRango" data-list="${list}" data-id="${esc(r.id)}" aria-label="Quitar">✕</button></div>`).join('') + '</div>';
  }

  // ---------- Hoja inferior ----------
  function abrirSheet(html) {
    $sheet.innerHTML = html;
    $sheetBg.hidden = false;
    $sheet.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    ui.dirty = false;
  }
  function cerrarSheet() {
    $sheetBg.hidden = true;
    $sheet.innerHTML = '';
    document.body.style.overflow = '';
    if (ui.lectura && ui.lectura.imagen) URL.revokeObjectURL(ui.lectura.imagen);
    ui.lectura = null;
    ui.draft = null; ui.ctx = null; ui.dirty = false;
    try { localStorage.removeItem(KEY_BORRADOR); } catch (e) {}
  }

  // ---------- Guardado automático ----------
  // Lo que ya se ha guardado queda en el móvil al instante. Además, si cierras o
  // cambias de app con un formulario a medias, se guarda solo (si está completo)
  // o se conserva como borrador y se vuelve a abrir la próxima vez.
  const KEY_BORRADOR = 'registro-apoyos-borrador';
  const GUARDAR = { registro: () => guardarRegistro(), dia: () => guardarDia(), sesion: () => guardarSesion(), rango: () => guardarRango() };

  function guardarBorrador() {
    if (!ui.ctx || !ui.dirty) return;
    if (ui.draft) leerCampos();
    const c = ui.ctx;
    const campos = {};
    $sheet.querySelectorAll('input[id], select[id], textarea[id]').forEach(el => {
      if (el.id !== 'opt') campos[el.id] = el.type === 'checkbox' ? el.checked : el.value;
    });
    const b = { tipo: c.tipo, date: c.date, sid: c.s && c.s.id, id: c.id, list: c.list, draft: ui.draft, campos };
    try { localStorage.setItem(KEY_BORRADOR, JSON.stringify(b)); } catch (e) {}
  }

  function autoGuardar() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (!ui.ctx || !ui.dirty) return;
    GUARDAR[ui.ctx.tipo]();
    if (ui.ctx) guardarBorrador(); // incompleto: se queda como borrador
    else ui.autoGuardado = true;
  }

  function restaurarBorrador() {
    let b;
    try { b = JSON.parse(localStorage.getItem(KEY_BORRADOR)); } catch (e) { b = null; }
    if (!b || !b.tipo) return;
    if (b.tipo === 'registro') abrirRegistro(b.date, b.sid);
    else if (b.tipo === 'dia') abrirTodoDia(b.date);
    else if (b.tipo === 'sesion') abrirSesion(b.id || '');
    else if (b.tipo === 'rango') abrirRango(b.list);
    if (!ui.ctx) { localStorage.removeItem(KEY_BORRADOR); return; }
    if (b.draft && ui.draft) {
      ui.draft = b.draft;
      const opt = document.getElementById('opt');
      opt.value = String(b.draft.option);
      document.getElementById('campos').innerHTML = camposHTML(Number(b.draft.option), ui.draft, b.tipo === 'dia');
    }
    Object.keys(b.campos || {}).forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = !!b.campos[id]; else el.value = b.campos[id];
    });
    ui.dirty = true;
    const aviso = document.createElement('div');
    aviso.className = 'notice info';
    aviso.textContent = '✏️ Has recuperado lo que estabas escribiendo. Complétalo y pulsa Guardar.';
    $sheet.insertBefore(aviso, $sheet.children[1] || null);
  }

  // Cerrar el formulario con cambios sin guardar: se pregunta
  function cerrarConCambios() {
    if (ui.lectura && ui.lectura.revisando && !confirm('¿Cerrar sin añadir los apoyos?')) return;
    if (ui.ctx && ui.dirty && confirm('¿Guardar los cambios antes de cerrar?\n\nAceptar: guardar · Cancelar: descartar')) {
      GUARDAR[ui.ctx.tipo]();
      return;
    }
    cerrarSheet();
  }

  function sheetHead(titulo, sub) {
    return `<div class="sheet-head"><div class="grow"><div class="sheet-title">${titulo}</div>${sub ? `<div class="sheet-sub">${sub}</div>` : ''}</div>
      <button class="icon-btn" data-action="cerrar" aria-label="Cerrar">✕</button></div>`;
  }

  function selectOpciones(sel) {
    return `<select id="opt">${OPCIONES.map(o => `<option value="${o.v}" ${o.v === sel ? 'selected' : ''}>${o.t}</option>`).join('')}</select>`;
  }

  function camposHTML(option, draft, modoDia) {
    if (modoDia && option === 1) return '<p class="hint">Se guardarán el alumnado y los contenidos habituales de cada grupo.</p>';
    return CAMPOS[option].map(c => {
      return `<label class="f" for="f-${c.k}">${c.l}</label>
        <textarea id="f-${c.k}" data-k="${c.k}" ${c.priv ? 'data-iniciales' : ''} rows="2" ${c.ph ? `placeholder="${esc(c.ph)}"` : ''}>${esc(draft[c.k] || '')}</textarea>
        ${c.priv ? '<p class="hint">🔒 Usa solo iniciales.</p>' : ''}`;
    }).join('') || '<p class="hint">No hace falta escribir nada más.</p>';
  }

  function leerCampos() {
    $sheet.querySelectorAll('textarea[data-k]').forEach(t => { ui.draft[t.dataset.k] = t.value; });
  }

  function buscarSesion(date, sid) {
    const r = state.records[recKey(date, sid)];
    return state.schedule.find(x => x.id === sid) || (r && sesionDeRegistro(r));
  }

  function abrirRegistro(date, sid) {
    const s = buscarSesion(date, sid);
    if (!s) return;
    const rec = state.records[recKey(date, sid)];
    ui.ctx = { tipo: 'registro', date, s, rec };
    ui.draft = rec ? Object.assign({}, rec) : { option: 1, alumnos: s.alumnos || '', contenidos: s.usual || '' };
    abrirSheet(`${sheetHead(esc(s.group), `${cap(fechaMedia(date))} · ${hora(s.start)}–${hora(s.end)}`)}
      <label class="q" for="opt">¿Se ha realizado el apoyo como se esperaba?</label>
      ${selectOpciones(ui.draft.option)}
      <div id="campos">${camposHTML(ui.draft.option, ui.draft)}</div>
      <p class="err" id="err" hidden></p>
      <div class="btn-row"><button class="btn big primary" data-action="guardar">Guardar</button>
      ${rec ? '<button class="btn full danger" data-action="borrarRegistro">Borrar este registro</button>' : ''}</div>`);
  }

  function validar(option, draft) {
    for (const c of CAMPOS[option]) {
      if (c.req && !(draft[c.k] || '').trim()) return `Escribe «${c.l.replace(/ \(opcional\)/, '')}».`;
    }
    return '';
  }

  function construirRegistro(date, s, option, draft, usual) {
    const r = { date, sid: s.id, group: s.group, start: s.start, end: s.end, option, savedAt: new Date().toISOString() };
    CAMPOS[option].forEach(c => {
      const v = (usual && c.k in usual) ? usual[c.k] : (draft[c.k] || '').trim();
      if (v) r[c.k] = v;
    });
    return r;
  }

  function guardarRegistro() {
    leerCampos();
    const { date, s } = ui.ctx;
    const option = Number(ui.draft.option);
    const err = validar(option, ui.draft);
    if (err) { mostrarError(err); return; }
    state.records[recKey(date, s.id)] = construirRegistro(date, s, option, ui.draft);
    if (save()) { cerrarSheet(); toast('✓ Guardado'); render(); }
  }

  function mostrarError(msg) {
    const e = document.getElementById('err');
    e.textContent = msg; e.hidden = false;
    e.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function abrirTodoDia(date) {
    const items = itemsDelDia(date);
    if (!items.length) return;
    const yaReg = items.filter(i => i.rec).length;
    ui.ctx = { tipo: 'dia', date, items };
    ui.draft = { option: 6 };
    abrirSheet(`${sheetHead('Marcar todo el día', cap(fechaMedia(date)))}
      <p class="muted small-text">Se aplicará la misma respuesta a: ${items.map(i => esc(i.s.group) + ' (' + hora(i.s.start) + ')').join(', ')}.</p>
      <label class="q" for="opt">¿Se ha realizado el apoyo como se esperaba?</label>
      ${selectOpciones(6)}
      <div id="campos">${camposHTML(6, ui.draft, true)}</div>
      ${yaReg ? `<label class="check"><input type="checkbox" id="sobrescribir"> Cambiar también ${yaReg === 1 ? 'el que ya está registrado' : `los ${yaReg} que ya están registrados`}</label>` : ''}
      <p class="err" id="err" hidden></p>
      <div class="btn-row"><button class="btn big primary" data-action="guardarDia">Guardar</button></div>`);
  }

  function guardarDia() {
    leerCampos();
    const { date, items } = ui.ctx;
    const option = Number(ui.draft.option);
    const err = validar(option, ui.draft);
    if (err) { mostrarError(err); return; }
    const sobre = document.getElementById('sobrescribir');
    let n = 0;
    items.forEach(it => {
      if (it.rec && !(sobre && sobre.checked)) return;
      const usual = option === 1 ? {
        alumnos: it.s.alumnos || (it.rec && it.rec.option === 1 && it.rec.alumnos) || '',
        contenidos: it.s.usual || (it.rec && it.rec.contenidos) || ''
      } : null;
      state.records[recKey(date, it.s.id)] = construirRegistro(date, it.s, option, ui.draft, usual);
      n++;
    });
    if (save()) { cerrarSheet(); toast(n ? `✓ ${n} apoyo${n > 1 ? 's' : ''} guardado${n > 1 ? 's' : ''}` : 'No había nada que cambiar'); render(); }
  }

  // ---------- Editar horario ----------
  function abrirSesion(id) {
    const s = id ? state.schedule.find(x => x.id === id) : { id: '', weekday: 1, start: '09:00', end: '09:45', group: '', alumnos: '', usual: '' };
    if (!s) return;
    // Una sesión nueva empieza a contar desde hoy, para no crear pendientes en días ya pasados
    if (!id && state.setup && today() > state.startDate) s.desde = today();
    ui.ctx = { tipo: 'sesion', id };
    abrirSheet(`${sheetHead(id ? 'Editar sesión' : 'Nueva sesión', '')}
      ${id ? `<label class="f" for="s-dia">Día</label>
      <select id="s-dia">${[1, 2, 3, 4, 5].map(d => `<option value="${d}" ${d === s.weekday ? 'selected' : ''}>${cap(DIAS[d])}</option>`).join('')}</select>`
    : `<label class="f">¿Qué días? (puedes marcar varios)</label>
      <div class="dias">${[1, 2, 3, 4, 5].map(d => `<label><input type="checkbox" id="s-d${d}" aria-label="${cap(DIAS[d])}"><span>${cap(DIAS_C[d])}</span></label>`).join('')}</div>`}
      <div class="two"><div><label class="f" for="s-ini">Empieza</label><input type="time" id="s-ini" value="${s.start}"></div>
      <div><label class="f" for="s-fin">Termina</label><input type="time" id="s-fin" value="${s.end}"></div></div>
      <label class="f" for="s-grupo">Grupo</label>
      <input type="text" id="s-grupo" list="dl-grupos" value="${esc(s.group)}" placeholder="P. ej.: 3º EP">
      <datalist id="dl-grupos">${grupos().map(g => `<option value="${esc(g)}">`).join('')}</datalist>
      <label class="f" for="s-alumnos">Alumnado que atiendo normalmente (opcional)</label>
      <textarea id="s-alumnos" rows="2" data-iniciales placeholder="Iniciales, p. ej.: M. G., A. R.">${esc(s.alumnos || '')}</textarea>
      <p class="hint">🔒 Solo iniciales, por protección de datos.</p>
      <label class="f" for="s-usual">Lo que se trabaja en la sesión (opcional)</label>
      <textarea id="s-usual" rows="2" placeholder="P. ej.: Lectura individual">${esc(s.usual)}</textarea>
      <p class="hint">El alumnado y lo que se trabaja saldrán ya escritos al registrar cada apoyo. Podrás cambiarlos ese día.</p>
      <details ${s.desde || s.hasta ? 'open' : ''}><summary>Solo durante unas fechas (opcional)</summary>
        <p class="hint">Útil si el horario cambia en otro trimestre. Déjalo vacío si la sesión es para todo el curso.</p>
        <div class="two"><div><label class="f" for="s-desde">Desde</label><input type="date" id="s-desde" value="${s.desde || ''}"></div>
        <div><label class="f" for="s-hasta">Hasta</label><input type="date" id="s-hasta" value="${s.hasta || ''}"></div></div>
      </details>
      <p class="err" id="err" hidden></p>
      <div class="btn-row"><button class="btn big primary" data-action="guardarSesion">Guardar</button>
      ${id ? '<button class="btn full danger" data-action="quitarSesion">Quitar del horario</button>' : ''}</div>`);
  }

  function guardarSesion() {
    const v = id => document.getElementById(id).value.trim();
    const id = ui.ctx.id;
    const dias = id ? [Number(v('s-dia'))] : [1, 2, 3, 4, 5].filter(d => document.getElementById('s-d' + d).checked);
    const data = {
      start: v('s-ini'), end: v('s-fin'), group: v('s-grupo'), alumnos: v('s-alumnos'), usual: v('s-usual'),
      desde: v('s-desde') || undefined, hasta: v('s-hasta') || undefined
    };
    if (!dias.length) return mostrarError('Marca al menos un día.');
    if (!data.group) return mostrarError('Escribe el grupo.');
    if (!data.start || !data.end || data.end <= data.start) return mostrarError('Revisa las horas: la de fin debe ser posterior a la de inicio.');
    if (data.desde && data.hasta && data.hasta < data.desde) return mostrarError('La fecha «Hasta» debe ser posterior a «Desde».');
    if (id) {
      const s = state.schedule.find(x => x.id === id);
      Object.assign(s, data, { weekday: dias[0] });
      if (!data.desde) delete s.desde;
      if (!data.hasta) delete s.hasta;
    } else {
      dias.forEach(weekday => {
        const s = Object.assign({ id: 's' + uid(), weekday }, data);
        if (!data.desde) delete s.desde;
        if (!data.hasta) delete s.hasta;
        state.schedule.push(s);
      });
    }
    if (save()) { cerrarSheet(); toast('✓ Horario guardado'); render(); }
  }

  function quitarSesion() {
    const id = ui.ctx.id;
    const s = state.schedule.find(x => x.id === id);
    const t = today();
    const ayer = addDays(t, -1);
    const tienePasado = state.setup && state.startDate <= ayer && (!s.desde || s.desde <= ayer);
    if (!confirm(`¿Quitar la sesión de ${s.group} (${DIAS[s.weekday]} ${hora(s.start)}) del horario?` + (state.setup ? '\n\nLos registros ya guardados se conservan.' : ''))) return;
    if (tienePasado) s.hasta = ayer; // se conserva para los días ya pasados
    else state.schedule = state.schedule.filter(x => x.id !== id);
    if (save()) { cerrarSheet(); toast('Sesión quitada del horario'); render(); }
  }

  // ---------- Días sin clase / sin apoyos ----------
  function abrirRango(list) {
    ui.ctx = { tipo: 'rango', list };
    const titulo = list === 'noClass' ? 'Día sin clase' : 'Día sin apoyos';
    abrirSheet(`${sheetHead(titulo, list === 'noClass' ? 'Festivo o vacaciones' : 'Hay clase, pero no apoyos')}
      <label class="f" for="r-desde">Fecha (o primer día)</label><input type="date" id="r-desde" value="${state.setup ? today() : ''}">
      <label class="f" for="r-hasta">Último día (solo si es un intervalo)</label><input type="date" id="r-hasta">
      <label class="f" for="r-motivo">Motivo (opcional)</label>
      <input type="text" id="r-motivo" placeholder="${list === 'noClass' ? 'P. ej.: Semana Santa' : 'P. ej.: Final de trimestre'}">
      <p class="err" id="err" hidden></p>
      <div class="btn-row"><button class="btn big primary" data-action="guardarRango">Guardar</button></div>`);
  }

  function guardarRango() {
    const from = document.getElementById('r-desde').value;
    let to = document.getElementById('r-hasta').value;
    const label = document.getElementById('r-motivo').value.trim();
    if (!from) return mostrarError('Elige la fecha.');
    if (to && to < from) return mostrarError('El último día debe ser posterior al primero.');
    if (!to || to === from) to = '';
    state[ui.ctx.list].push({ id: uid(), from, to, label });
    if (save()) { cerrarSheet(); toast('✓ Guardado'); render(); }
  }

  // ---------- Exportar ----------
  function csvCampo(v) {
    const s = String(v == null ? '' : v);
    return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function generarCSV(lista) {
    const head = ['Fecha', 'Día', 'Hora', 'Grupo', 'Opción elegida', 'Contenidos', 'Alumnos', 'Actividad u observaciones'];
    const filas = lista.slice().sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)).map(r => {
      let extra = r.observaciones || '';
      if (r.option === 4) extra = r.clase ? 'Sustitución en ' + r.clase : '';
      if (r.option === 5) extra = r.actividad || '';
      return [fechaNum(r.date), DIAS[wd(r.date)], `${hora(r.start)}-${hora(r.end)}`, r.group,
        OPCIONES[r.option - 1].t, r.contenidos || '', r.alumnos || '', extra].map(csvCampo).join(';');
    });
    return '﻿' + [head.join(';')].concat(filas).join('\r\n') + '\r\n';
  }

  async function guardarArchivo(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    try {
      const file = new File([blob], nombre, { type: tipo });
      const esMovil = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      if (esMovil && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: nombre });
        return true;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return false;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
    return true;
  }

  async function exportarCSV(lista) {
    if (!lista.length) { toast('No hay sesiones para exportar'); return; }
    await guardarArchivo(`apoyos-${today()}.csv`, generarCSV(lista), 'text/csv;charset=utf-8');
  }

  async function hacerBackup() {
    const data = JSON.stringify({ app: 'registro-apoyos', exportedAt: new Date().toISOString(), data: state }, null, 2);
    const ok = await guardarArchivo(`apoyos-copia-${today()}.json`, data, 'application/json');
    if (ok) { state.lastBackup = new Date().toISOString(); save(); toast('✓ Copia creada. Guárdala en un lugar seguro.'); render(); }
  }

  function restaurar(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(reader.result);
        const data = obj && obj.data ? obj.data : obj;
        if (!data || !Array.isArray(data.schedule) || typeof data.records !== 'object') throw new Error('formato');
        const n = [data].concat(data.archivo || []).reduce((t, c) => t + Object.keys(c.records || {}).length, 0);
        if (!confirm(`Esta copia tiene ${n} registro${n === 1 ? '' : 's'}.\n\nSe sustituirán TODOS los datos actuales de la app. ¿Continuar?`)) return;
        state = normalize(data);
        save(); irAlInicio();
        toast('✓ Copia restaurada');
      } catch (e) {
        alert('Este archivo no es una copia de seguridad válida de la app.');
      }
    };
    reader.readAsText(file);
  }

  async function copiar(texto, aviso) {
    try { await navigator.clipboard.writeText(texto); }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = texto; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, texto.length);
      document.execCommand('copy'); ta.remove();
    }
    toast(aviso || '✓ Texto copiado. Pégalo en la hoja de seguimiento.');
  }

  // ---------- Avisos breves ----------
  let toastTimer;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // ---------- Acciones ----------
  const acciones = {
    tab: el => { ui.tab = el.dataset.tab; if (ui.tab === 'hoy') ui.viewDate = today(); render(); window.scrollTo(0, 0); },
    dia: el => { ui.viewDate = addDays(ui.viewDate, Number(el.dataset.n)); render(); },
    irHoy: () => { ui.viewDate = today(); render(); },
    verPendientes: () => { const p = document.getElementById('pendientes'); if (p) p.scrollIntoView({ behavior: 'smooth' }); },
    abrir: el => abrirRegistro(el.dataset.date, el.dataset.sid),
    cerrar: cerrarConCambios,
    guardar: guardarRegistro,
    borrarRegistro: () => {
      if (!confirm('¿Borrar este registro? El apoyo volverá a aparecer como pendiente.')) return;
      delete state.records[recKey(ui.ctx.date, ui.ctx.s.id)];
      if (save()) { cerrarSheet(); toast('Registro borrado'); render(); }
    },
    todoDia: el => abrirTodoDia(el.dataset.date),
    guardarDia,
    editSesion: el => { if (!$sheetBg.hidden) cerrarSheet(); abrirSesion(el.dataset.id); },
    leerFoto: () => pedirArchivo('image/*'),
    leerArchivo: () => pedirArchivo('.pdf,.docx,.xlsx,.csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv'),
    guardarLectura,
    guardarSesion,
    quitarSesion,
    addRango: el => abrirRango(el.dataset.list),
    guardarRango,
    delRango: el => {
      const list = el.dataset.list;
      if (!confirm('¿Quitar este día de la lista?')) return;
      state[list] = state[list].filter(r => r.id !== el.dataset.id);
      if (save()) render();
    },
    csv: () => exportarCSV(registrosFiltrados(ui.hist.group, ui.hist.tri)),
    csvTodo: () => exportarCSV(recordsList()),
    backup: hacerBackup,
    restore: () => document.getElementById('file-restore').click(),
    copiarResumen: el => {
      const gs = el.dataset.idx === 'all' ? ui._resGrupos : [ui._resGrupos[Number(el.dataset.idx)]];
      copiar(gs.map(g => textoResumen(g, ui._resRango, resumenGrupo(g, ui._resRango))).join('\n\n──────────\n\n'));
    },
    informe: abrirInforme,
    volverResumen: () => { ui.tab = 'resumen'; render(); window.scrollTo(0, 0); },
    imprimir: () => window.print(),
    pdf: async () => {
      const { rango, modelo } = datosInforme();
      const { bytes } = crearPDF(modelo);
      await guardarArchivo(nombreInforme(rango, 'pdf'), bytes, 'application/pdf');
    },
    borrarTodo: () => {
      if (!confirm('¿Borrar TODOS los datos de la app (registros, horario y ajustes)?')) return;
      if (!confirm('¿Seguro? Esto no se puede deshacer. Haz antes una copia de seguridad si la necesitas.')) return;
      state = defaultState(); save(); irAlInicio(); toast('Datos borrados');
    },
    empezarConfig: () => irAPaso(1),
    pasoAtras: () => irAPaso(state.paso - 1),
    pasoSiguiente,
    copiarHorario,
    cargarCalendario,
    nuevoCurso,
    cancelarNuevoCurso,
    verCurso: el => verCurso(el.dataset.curso),
    compartirApp,
    instalar: async () => { if (ui.instalar) { ui.instalar.prompt(); await ui.instalar.userChoice; ui.instalar = null; render(); } }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (el && !el.disabled && acciones[el.dataset.action]) { e.preventDefault(); acciones[el.dataset.action](el); }
  });

  // Cerrar la hoja tocando fuera
  $sheetBg.addEventListener('click', e => { if (e.target === $sheetBg) cerrarConCambios(); });

  // Cualquier cosa que se escribe en un formulario cuenta como cambio y se guarda como borrador
  $sheet.addEventListener('input', e => { ui.dirty = true; guardarBorrador(); avisoIniciales(e.target); });

  // Si parece un nombre completo, se recuerda que solo se usan iniciales (no impide guardar)
  function avisoIniciales(el) {
    if (!el.matches('[data-iniciales]')) return;
    const sig = el.nextElementSibling, hay = sig && sig.classList.contains('aviso-iniciales');
    const nombre = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{4,}/.test(el.value);
    if (nombre && !hay) el.insertAdjacentHTML('afterend', '<p class="aviso-iniciales">⚠️ Parece un nombre. Escribe solo las iniciales.</p>');
    else if (!nombre && hay) sig.remove();
  }
  $sheet.addEventListener('change', () => { ui.dirty = true; setTimeout(guardarBorrador, 0); });

  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'opt' && ui.draft) {
      leerCampos();
      const habitual = (ui.ctx && ui.ctx.s && ui.ctx.s.alumnos) || '', nueva = Number(el.value);
      // El alumnado habitual solo se propone en «como siempre»; con «otros alumnos» se escribe quiénes son
      if (nueva === 2 && ui.draft.alumnos === habitual) ui.draft.alumnos = '';
      else if (nueva === 1 && ui.draft.option !== 1) ui.draft.alumnos = habitual;
      ui.draft.option = nueva;
      document.getElementById('campos').innerHTML = camposHTML(ui.draft.option, ui.draft, ui.ctx && ui.ctx.tipo === 'dia');
      const err = document.getElementById('err'); if (err) err.hidden = true;
      return;
    }
    if (el.dataset.leida) { document.getElementById('lc-' + el.dataset.leida).hidden = !el.checked; return; }
    if (el.id === 'file-restore') { if (el.files[0]) restaurar(el.files[0]); el.value = ''; return; }
    const b = el.dataset.bind;
    if (!b) return;
    if (!state.setup) { cambioEnConfig(b, el); return; }
    if (b.startsWith('inf.')) { cambiarPeriodo(b.slice(4), el.value); return; }
    if (b === 'hist.group') ui.hist.group = el.value;
    else if (b === 'hist.tri') ui.hist.tri = el.value;
    else if (b === 'res.tri') ui.res.tri = el.value;
    else if (b === 'res.group') ui.res.group = el.value;
    else if (b.startsWith('tri.')) {
      const [, i, k] = b.split('.');
      state.trimesters[Number(i)][k] = el.value; save(); toast('✓ Guardado');
      return;
    } else if (b === 'centro' || b === 'maestra') {
      state[b] = el.value.trim(); save(); toast('✓ Guardado');
      return;
    } else if (b === 'startDate' || b === 'endDate') {
      if (!el.value) { el.value = state[b]; return; }
      state[b] = el.value; save(); toast('✓ Guardado');
    }
    render();
  });

  // Al volver a la app (p. ej. al día siguiente) se actualiza la fecha
  // Al salir de la app (cerrarla, bloquear el móvil o cambiar de app) se guarda todo
  let ultimoDia = today();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { autoGuardar(); return; }
    if (today() !== ultimoDia) { ultimoDia = today(); ui.viewDate = ultimoDia; render(); }
    if (ui.autoGuardado) { ui.autoGuardado = false; toast('✓ Se guardó automáticamente al salir'); }
  });
  window.addEventListener('pagehide', autoGuardar);

  // En Android, el navegador permite ofrecer un botón de instalar
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); ui.instalar = e; if (!state.setup && state.paso === 0) render(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // Acceso para pruebas automáticas
  window.__apoyos = { get state() { return state; }, pendientes, generarCSV, textoResumen, resumenGrupo, rangoTrimestre, crearPDF, modeloInforme };

  render();
  restaurarBorrador();
})();
