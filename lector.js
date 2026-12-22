/* Lector de horarios: saca las sesiones de una foto, un PDF, un Word, un Excel o un CSV.
   Todo se hace en el propio dispositivo; el archivo no se envía a ningún sitio. */
'use strict';

window.Lector = (function () {
  const BASE = new URL('lector/', document.baseURI).href;
  const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
  const aviso = msg => { const e = new Error(msg); e.aviso = true; return e; };
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

  function distancia(a, b) {
    let f = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const g = [i];
      for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      f = g;
    }
    return f[b.length];
  }
  // 1 a 5, o 0 si no es un día. Admite algún error de lectura
  function dia(s) {
    const t = norm(s);
    if (t.length < 4 || t.length > 11) return 0;
    let mejor = 0, dist = 3;
    DIAS.forEach((d, i) => { const x = distancia(t, d); if (x < dist && x <= (d.length > 6 ? 2 : 1)) { dist = x; mejor = i + 1; } });
    return mejor;
  }

  // ---------- Horas ----------
  const pad = n => String(n).padStart(2, '0');
  const aMin = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const aHora = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  function horas(s) {
    const out = [];
    const re = /(\d{1,2})\s*[:.,;'´’hH]\s*([0-5]\d)(?!\d)|(?:^|[^\d])(\d{1,2})([0-5][05])(?!\d)/g;
    let m;
    while ((m = re.exec(String(s)))) {
      let h = Number(m[1] || m[3]); const mi = Number(m[2] || m[4]);
      if (h >= 1 && h < 8) h += 12;
      if (h >= 8 && h <= 22) out.push(pad(h) + ':' + pad(mi));
    }
    return out;
  }

  // filas: [{ y, t: [horas] }] en orden → [{ y, start, end }]
  function tramos(filas) {
    filas = filas.filter(f => f.t.length);
    if (!filas.length) return [];
    let out = [];
    if (filas.filter(f => f.t.length >= 2).length * 2 >= filas.length) {
      out = filas.map(f => ({ y: f.y, start: f.t[0], end: f.t.length > 1 ? f.t[1] : '' }));
    } else {
      const rep = filas.filter((f, i) => i && f.t[0] === filas[i - 1].t[0]).length;
      if (rep && rep * 4 >= filas.length) { // inicio y fin uno encima del otro
        for (let i = 0; i < filas.length; i++) {
          const a = filas[i], b = filas[i + 1];
          if (b && b.t[0] > a.t[0]) { out.push({ y: (a.y + b.y) / 2, start: a.t[0], end: b.t[0] }); i++; }
          else out.push({ y: a.y, start: a.t[0], end: '' });
        }
      } else out = filas.map(f => ({ y: f.y, start: f.t[0], end: '' }));
    }
    const dur = out.filter(f => f.end > f.start).map(f => aMin(f.end) - aMin(f.start)).sort((a, b) => a - b);
    const huecos = out.slice(1).map((f, i) => aMin(f.start) - aMin(out[i].start)).filter(x => x > 0).sort((a, b) => a - b);
    const media = dur[dur.length >> 1] || huecos[huecos.length >> 1] || 60;
    out.forEach((f, i) => {
      if (f.end > f.start) return;
      const s = out[i + 1];
      f.end = s && s.start > f.start ? s.start : aHora(Math.min(aMin(f.start) + media, 1435));
    });
    return out;
  }

  const limpio = s => String(s || '').replace(/[|_\\{}[\]~=<>«»]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.,;:'"—–-]+|[\s,;:'"—–-]+$/g, '').trim();
  const sirve = s => (s.match(/[0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g) || []).length >= 2 && !/^recreo/i.test(s);

  // ---------- Tablas (Word, Excel, CSV) ----------
  const CONT = '\u0001'; // celda unida con la de arriba
  function deTabla(t) {
    const ancho = Math.max(0, ...t.map(f => f.length));
    const girada = Array.from({ length: ancho }, (_, c) => t.map(f => f[c] === CONT ? '' : f[c] || ''));
    return deTablaRecta(t) || deTablaRecta(girada) || [];
  }
  function deTablaRecta(t) {
    let cab = -1, cols = {};
    for (let i = 0; i < t.length && cab < 0; i++) {
      const c = {};
      t[i].forEach((v, j) => { const d = dia(v); if (d && !(d in c)) c[d] = j; });
      if (Object.keys(c).length < 3) { // iniciales: L M X J V o L M M J V
        const l = t[i].map((v, j) => [norm(v), j]).filter(x => x[0]);
        for (let k = 0; k + 5 <= l.length; k++) if (/^lm[xm]jv$/.test(l.slice(k, k + 5).map(x => x[0]).join(''))) l.slice(k, k + 5).forEach((x, d) => { c[d + 1] = x[1]; });
      }
      if (Object.keys(c).length >= 3) { cab = i; cols = c; }
    }
    if (cab < 0) return null;
    const deDia = new Set(Object.values(cols));
    const filas = [];
    for (let i = cab + 1; i < t.length; i++) {
      if (t[i].filter(dia).length >= 3) break; // empieza otro horario
      filas.push({ y: i, t: horas(t[i].filter((v, j) => !deDia.has(j) && v !== CONT).join(' \n ')) });
    }
    const conHora = tramos(filas);
    const lista = conHora.length ? conHora : filas.map(f => ({ y: f.y, start: '', end: '' }));
    const out = [];
    Object.keys(cols).forEach(d => {
      let ult = null;
      lista.forEach(f => {
        const v = (t[Math.round(f.y)] || [])[cols[d]];
        if (v === CONT) { if (ult) ult.end = f.end; return; }
        const txt = limpio(v); ult = null;
        if (sirve(txt)) { ult = { weekday: Number(d), start: f.start, end: f.end, text: txt }; out.push(ult); }
      });
    });
    return out.length ? out : null;
  }

  // ---------- Palabras colocadas en la página (PDF y fotos) ----------
  // palabras: [{ text, x0, y0, x1, y1 }]; rayas y rayasV: posición de las líneas horizontales y verticales de la tabla
  function dePalabras(palabras, rayas, rayasV) {
    const P = palabras.map(p => Object.assign({ x: (p.x0 + p.x1) / 2, y: (p.y0 + p.y1) / 2, h: p.y1 - p.y0 }, p));
    const dias = P.map(p => ({ d: dia(p.text), p })).filter(x => x.d);
    let mejor = {};
    dias.forEach(({ p }) => {
      const c = {};
      dias.forEach(o => { if (Math.abs(o.p.y - p.y) < Math.max(p.h, o.p.h) * 1.6 && (!c[o.d] || Math.abs(o.p.y - p.y) < Math.abs(c[o.d].y - p.y))) c[o.d] = o.p; });
      if (Object.keys(c).length > Object.keys(mejor).length) mejor = c;
    });
    const ds = Object.keys(mejor).map(Number).sort();
    if (ds.length < 2 || mejor[ds[ds.length - 1]].x <= mejor[ds[0]].x) return [];
    const paso = (mejor[ds[ds.length - 1]].x - mejor[ds[0]].x) / (ds[ds.length - 1] - ds[0]);
    const cx = [1, 2, 3, 4, 5].map(d => {
      if (mejor[d]) return mejor[d].x;
      const cerca = ds.slice().sort((a, b) => Math.abs(a - d) - Math.abs(b - d))[0];
      return mejor[cerca].x + (d - cerca) * paso;
    });
    const yCab = Math.max(...ds.map(d => mejor[d].y1));
    // límites de cada columna: las rayas verticales si se ven; si no, el punto medio entre los nombres de los días
    const limX = cx.map((x, i) => {
      const a = rayasV.filter(q => q < x).pop(), b = rayasV.find(q => q > x);
      return [a != null && a > x - paso ? a : x - paso / 2, b != null && b < x + paso ? b : x + paso / 2];
    });
    const izq = limX[0][0];

    // horas: palabras a la izquierda de la columna del lunes, agrupadas por renglones
    const lineas = [];
    P.filter(p => p.x < izq && p.y > yCab).sort((a, b) => a.y - b.y).forEach(p => {
      const l = lineas[lineas.length - 1];
      if (l && Math.abs(l.y - p.y) < Math.max(p.h, l.h) * 0.6) { l.p.push(p); l.y = l.p.reduce((s, q) => s + q.y, 0) / l.p.length; l.h = Math.max(l.h, p.h); }
      else lineas.push({ y: p.y, h: p.h, p: [p] });
    });
    const filas = tramos(lineas.map(l => ({ y: l.y, t: horas(l.p.sort((a, b) => a.x - b.x).map(p => p.text).join(' ')) })));
    if (!filas.length) return [];

    // límites de cada fila: las rayas de la tabla si se ven; si no, el punto medio
    const lim = filas.map((f, i) => {
      const arriba = rayas.filter(r => r < f.y).pop(), abajo = rayas.find(r => r > f.y);
      const a = i ? (filas[i - 1].y + f.y) / 2 : yCab, b = i < filas.length - 1 ? (f.y + filas[i + 1].y) / 2 : f.y + (f.y - a);
      const okA = arriba != null && (!i || arriba > filas[i - 1].y), okB = abajo != null && (i === filas.length - 1 || abajo < filas[i + 1].y);
      return [okA ? arriba : a, okB ? abajo : b];
    });
    const celdas = {};
    P.forEach(p => {
      if (p.y <= yCab) return;
      const f = lim.findIndex(l => p.y >= l[0] && p.y < l[1]);
      if (f < 0) return;
      const c = limX.findIndex(l => p.x >= l[0] && p.x < l[1]);
      if (c < 0) return;
      (celdas[c + '|' + f] = celdas[c + '|' + f] || []).push(p);
    });
    const out = [];
    for (let c = 0; c < 5; c++) filas.forEach((f, i) => {
      const ps = celdas[c + '|' + i];
      if (!ps) return;
      const rs = [];
      ps.sort((a, b) => a.y - b.y).forEach(p => { const r = rs[rs.length - 1]; if (r && Math.abs(r[0].y - p.y) < Math.max(p.h, r[0].h) * 0.6) r.push(p); else rs.push([p]); });
      const txt = limpio(rs.map(r => r.sort((a, b) => a.x - b.x).map(p => p.text).join(' ')).join(' '));
      if (sirve(txt)) out.push({ weekday: c + 1, start: f.start, end: f.end, text: txt });
    });
    return out;
  }

  // ---------- Imágenes ----------
  function script(src) {
    return new Promise((ok, mal) => {
      if (document.querySelector(`script[src="${src}"]`)) return ok();
      const s = document.createElement('script');
      s.src = src; s.onload = () => ok();
      s.onerror = () => { s.remove(); mal(aviso('No se ha podido cargar el lector. La primera vez necesita internet: comprueba la conexión y vuelve a probar.')); };
      document.head.appendChild(s);
    });
  }

  function lienzo(fuente, w, h) {
    const esc = Math.min(3, 2400 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * esc); c.height = Math.round(h * esc);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(fuente, 0, 0, c.width, c.height);
    return c;
  }

  // Quita sombras y rayas de la tabla, que confunden al lector. Devuelve también la altura de las rayas
  function preparar(c) {
    const w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true });
    const im = g.getImageData(0, 0, w, h), d = im.data;
    const gris = new Uint8Array(w * h);
    for (let i = 0; i < gris.length; i++) gris[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
    const S = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let f = 0; for (let x = 0; x < w; x++) { f += gris[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + f; } }
    const R = Math.round(Math.max(w, h) / 50);
    const osc = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1);
        const m = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
        gris[y * w + x] = Math.min(255, gris[y * w + x] * 235 / Math.max(m, 1));
        osc[y * w + x] = gris[y * w + x] < 190 ? 1 : 0;
      }
    }
    const quitar = new Uint8Array(w * h), porFila = new Uint32Array(h), porCol = new Uint32Array(w);
    const largoH = Math.round(w / 22), largoV = Math.round(h / 16);
    for (let y = 0; y < h; y++) for (let x = 0, r = 0; x <= w; x++) {
      if (x < w && osc[y * w + x]) { r++; continue; }
      if (r > largoH) { porFila[y] += r; for (let k = x - r; k < x; k++) quitar[y * w + k] = 1; }
      r = 0;
    }
    for (let x = 0; x < w; x++) for (let y = 0, r = 0; y <= h; y++) {
      if (y < h && osc[y * w + x]) { r++; continue; }
      if (r > largoV) porCol[x] += r;
      if (r > largoV) for (let k = y - r; k < y; k++) quitar[k * w + x] = 1;
      r = 0;
    }
    for (let i = 0; i < gris.length; i++) {
      const v = quitar[i] || (i % w && quitar[i - 1]) || quitar[i + 1] || quitar[i - w] || quitar[i + w] ? 255 : gris[i];
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
    }
    const s = document.createElement('canvas'); s.width = w; s.height = h;
    s.getContext('2d').putImageData(im, 0, 0);
    const lineas = (v, min) => { const o = []; v.forEach((n, i) => { if (n > min && (!o.length || i - o[o.length - 1] > 8)) o.push(i); }); return o; };
    return { canvas: s, rayas: lineas(porFila, w * 0.4), rayasV: lineas(porCol, h * 0.35) };
  }

  // Errores típicos al leer fotos: «2%» o «29 EP» en lugar de «2º», y restos de las rayas
  function arreglar(ses) {
    ses.forEach(s => {
      s.text = limpio(s.text.replace(/\b([1-6])\s*[%*?"”']/g, '$1º').replace(/\b([1-6])9(?=\s*(?:e\.?p|eso|prim|[A-D]\b))/gi, '$1º')
        .replace(/^[A-Za-z]\s*[—–-]?\s+(?=\S{3})/, ''));
    });
    return ses.filter(s => sirve(s.text));
  }

  // Inclinación de la foto, en radianes: el giro con el que las rayas y los renglones quedan más alineados
  function inclinacion(c) {
    const k = 700 / Math.max(c.width, c.height), w = Math.round(c.width * k), h = Math.round(c.height * k);
    const m = document.createElement('canvas'); m.width = w; m.height = h;
    const g = m.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h), px = [], py = [];
    for (let q = 0; q < L.length; q++) L[q] = (d[q * 4] + d[q * 4 + 1] + d[q * 4 + 2]) / 3;
    // puntos más oscuros que lo que tienen 4 píxeles arriba y abajo: rayas horizontales y letras
    const mx = w * 0.06, my = h * 0.06;
    for (let y = Math.ceil(my); y < h - my; y++) for (let x = Math.ceil(mx); x < w - mx; x++) {
      const q = y * w + x;
      if (L[q] < L[q - 4 * w] - 22 && L[q] < L[q + 4 * w] - 22) { px.push(x - w / 2); py.push(y - h / 2); }
    }
    if (px.length < 200) return 0;
    const nota = a => {
      const b = new Float32Array(w + h), s = Math.sin(a), co = Math.cos(a);
      for (let q = 0; q < px.length; q++) b[Math.round(py[q] * co - px[q] * s + (w + h) / 2)]++;
      return b.reduce((t, v) => t + v * v, 0);
    };
    let mejor = 0, max = nota(0) * 1.02;
    const busca = (de, a, paso) => { for (let x = de; x <= a; x += paso) { const n = nota(x * Math.PI / 180); if (n > max) { max = n; mejor = x; } } };
    busca(-15, 15, 0.5); busca(mejor - 0.4, mejor + 0.4, 0.1);
    return mejor * Math.PI / 180;
  }
  function girar(c, ang) {
    const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
    const g = o.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height);
    g.translate(o.width / 2, o.height / 2); g.rotate(-ang); g.drawImage(c, -c.width / 2, -c.height / 2);
    return o;
  }

  async function deCanvas(c, progreso) {
    progreso('Preparando el lector…');
    await script(BASE + 'tesseract.min.js');
    let worker;
    try {
      worker = await Tesseract.createWorker('spa', 1, {
        workerPath: BASE + 'worker.min.js', corePath: BASE.replace(/\/$/, ''), langPath: BASE.replace(/\/$/, ''),
        gzip: true, cacheMethod: 'none', workerBlobURL: false, errorHandler: () => {},
        logger: m => { if (m.status === 'recognizing text') progreso(`Leyendo el horario… ${Math.round(m.progress * 100)} %`); }
      });
    } catch (e) { throw aviso('No se ha podido cargar el lector. La primera vez necesita internet: comprueba la conexión y vuelve a probar.'); }
    try {
      const ang = inclinacion(c);
      if (Math.abs(ang) > 0.006) c = girar(c, ang);
      const prep = preparar(c);
      let mejor = [];
      // Varios intentos: imagen limpia y, si no basta, la original
      for (const [img, modo] of [[prep.canvas, '11'], [c, '11'], [prep.canvas, '6']]) {
        await worker.setParameters({ tessedit_pageseg_mode: modo, user_defined_dpi: '200' });
        const r = await worker.recognize(img);
        const ps = r.data.words.filter(p => p.confidence > 25).map(p => ({ text: p.text, x0: p.bbox.x0, y0: p.bbox.y0, x1: p.bbox.x1, y1: p.bbox.y1 }));
        api.ultimo = ps;
        const s = arreglar(dePalabras(ps, prep.rayas, prep.rayasV));
        if (s.length > mejor.length) mejor = s;
        if (mejor.length >= 5) break;
      }
      return mejor;
    } finally { worker.terminate(); }
  }

  function cargarImagen(file) {
    return new Promise((ok, mal) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => ok({ im, url });
      im.onerror = () => mal(aviso('No se puede abrir esta imagen. Prueba con una foto o una captura de pantalla.'));
      im.src = url;
    });
  }

  // ---------- PDF ----------
  async function dePDF(file, progreso) {
    progreso('Abriendo el PDF…');
    await script(BASE + 'pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.js';
    let doc;
    try { doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise; }
    catch (e) { throw aviso(e && e.name === 'PasswordException' ? 'Este PDF tiene contraseña. Prueba con una captura de pantalla del horario.' : 'No se puede abrir este PDF. Prueba con una foto del horario.'); }
    for (let n = 1; n <= Math.min(doc.numPages, 3); n++) {
      const pag = await doc.getPage(n);
      const vp1 = pag.getViewport({ scale: 1 });
      const vp = pag.getViewport({ scale: 2000 / Math.max(vp1.width, vp1.height) });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      await pag.render({ canvasContext: c.getContext('2d', { willReadFrequently: true }), viewport: vp }).promise;
      const ps = [];
      (await pag.getTextContent()).items.forEach(it => {
        if (!it.str || !it.str.trim()) return;
        const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
        const an = it.width * vp.scale, al = (it.height || Math.abs(it.transform[3]) || 10) * vp.scale, car = an / it.str.length;
        const re = /\S+/g; let m;
        while ((m = re.exec(it.str))) ps.push({ text: m[0], x0: x + m.index * car, x1: x + (m.index + m[0].length) * car, y0: y - al, y1: y });
      });
      const pr = preparar(c);
      let s = ps.length > 10 ? dePalabras(ps, pr.rayas, pr.rayasV) : [];
      if (!s.length) s = await deCanvas(c, progreso);
      if (s.length) return s;
    }
    return [];
  }

  // ---------- Word y Excel (son archivos zip con XML dentro) ----------
  async function abrirZip(file) {
    const buf = await file.arrayBuffer(), v = new DataView(buf);
    let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw aviso('No se puede abrir este archivo. Guárdalo como PDF o hazle una foto.');
    if (typeof DecompressionStream === 'undefined') throw aviso('Tu móvil no puede abrir archivos de Word o Excel. Guárdalo como PDF o hazle una foto.');
    const dir = {};
    for (let i = 0, p = v.getUint32(e + 16, true); i < v.getUint16(e + 10, true); i++) {
      const ln = v.getUint16(p + 28, true);
      dir[new TextDecoder().decode(new Uint8Array(buf, p + 46, ln))] = { met: v.getUint16(p + 10, true), tam: v.getUint32(p + 20, true), pos: v.getUint32(p + 42, true) };
      p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return {
      nombres: Object.keys(dir),
      async xml(n) {
        const f = dir[n]; if (!f) return null;
        const ini = f.pos + 30 + v.getUint16(f.pos + 26, true) + v.getUint16(f.pos + 28, true);
        const datos = new Uint8Array(buf, ini, f.tam);
        const txt = f.met ? await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(datos);
        return new DOMParser().parseFromString(txt, 'application/xml');
      }
    };
  }
  const hijos = (n, tag) => [...n.children].filter(x => x.localName === tag);
  const todos = (n, tag) => [...n.getElementsByTagNameNS('*', tag)];
  const attr = (n, a) => { const x = [...n.attributes].find(y => y.localName === a); return x ? x.value : null; };

  async function deWord(file) {
    const x = await (await abrirZip(file)).xml('word/document.xml');
    if (!x) throw aviso('No se puede abrir este documento. Guárdalo como PDF o hazle una foto.');
    for (const tb of todos(x, 'tbl')) {
      const t = hijos(tb, 'tr').map(tr => {
        const f = [];
        hijos(tr, 'tc').forEach(tc => {
          const pr = hijos(tc, 'tcPr')[0], sp = pr && hijos(pr, 'gridSpan')[0], vm = pr && hijos(pr, 'vMerge')[0];
          const txt = vm && attr(vm, 'val') !== 'restart' ? CONT
            : todos(tc, 'p').map(p => todos(p, 't').map(q => q.textContent).join('')).join(' ');
          f.push(txt);
          for (let k = 1; k < (sp ? Number(attr(sp, 'val')) : 1); k++) f.push(txt === CONT ? CONT : '');
        });
        return f;
      });
      const s = deTabla(t);
      if (s.length) return s;
    }
    return [];
  }

  async function deExcel(file) {
    const z = await abrirZip(file);
    const ss = await z.xml('xl/sharedStrings.xml');
    const cad = ss ? todos(ss, 'si').map(si => todos(si, 't').filter(q => q.parentNode.localName !== 'rPh').map(q => q.textContent).join('')) : [];
    const col = r => r.replace(/\d+/, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    for (const n of z.nombres.filter(q => /^xl\/worksheets\/[^/]+\.xml$/.test(q)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
      const x = await z.xml(n), t = [];
      todos(x, 'c').forEach(c => {
        const r = attr(c, 'r'); if (!r) return;
        const vv = hijos(c, 'v')[0], tipo = attr(c, 't');
        let v = tipo === 'inlineStr' ? todos(c, 't').map(q => q.textContent).join('') : vv ? vv.textContent : '';
        if (tipo === 's') v = cad[Number(v)] || '';
        else if (!tipo && v && Number(v) > 0 && Number(v) < 1) v = aHora(Math.round(Number(v) * 1440) % 1440); // las horas son fracciones de día
        const f = Number(r.replace(/\D+/, '')) - 1;
        (t[f] = t[f] || [])[col(r)] = v;
      });
      todos(x, 'mergeCell').forEach(m => {
        const [a, b] = attr(m, 'ref').split(':'); if (!b) return;
        const f0 = Number(a.replace(/\D+/, '')) - 1, f1 = Number(b.replace(/\D+/, '')) - 1;
        for (let f = f0 + 1; f <= Math.min(f1, f0 + 200); f++) (t[f] = t[f] || [])[col(a)] = CONT;
      });
      const s = deTabla(Array.from(t, f => Array.from(f || [], v => v || '')));
      if (s.length) return s;
    }
    return [];
  }

  function deCSV(txt) {
    const sep = [';', '\t', ','].sort((a, b) => txt.split(b).length - txt.split(a).length)[0];
    const t = [['']]; let com = false;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i], f = t[t.length - 1];
      if (com) { if (ch !== '"') f[f.length - 1] += ch; else if (txt[i + 1] === '"') { f[f.length - 1] += '"'; i++; } else com = false; }
      else if (ch === '"') com = true;
      else if (ch === sep) f.push('');
      else if (ch === '\n') t.push(['']);
      else if (ch !== '\r') f[f.length - 1] += ch;
    }
    return deTabla(t);
  }

  // ---------- Entrada ----------
  async function leer(file, progreso) {
    const n = file.name.toLowerCase();
    let sesiones = [], imagen = null;
    if (/\.pdf$/.test(n) || file.type === 'application/pdf') sesiones = await dePDF(file, progreso);
    else if (/\.docx$/.test(n)) sesiones = await deWord(file);
    else if (/\.xlsx$/.test(n)) sesiones = await deExcel(file);
    else if (/\.(csv|tsv|txt)$/.test(n)) sesiones = deCSV(await file.text());
    else if (/^image\//.test(file.type) || /\.(jpe?g|png|heic|heif|webp)$/.test(n)) {
      const { im, url } = await cargarImagen(file);
      imagen = url;
      try { sesiones = await deCanvas(lienzo(im, im.naturalWidth, im.naturalHeight), progreso); }
      catch (e) { URL.revokeObjectURL(url); throw e; }
    } else throw aviso('Este tipo de archivo no se puede leer. Sirven fotos, PDF, Word (.docx) y Excel (.xlsx). Si es un Word o Excel antiguo, guárdalo como PDF.');
    if (!sesiones.length) {
      if (imagen) URL.revokeObjectURL(imagen);
      throw aviso('No he podido entender el horario. Hace falta una tabla con los días (lunes a viernes) arriba y las horas a la izquierda.');
    }
    return { sesiones: sesiones.sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start)), imagen };
  }

  // Del texto de una casilla saca el grupo y lo que se trabaja
  function interpretar(texto) {
    // Reconoce «apoyo» y «refuerzo» en mayúsculas, en plural, pegadas a otra cosa o con una letra mal leída
    let apoyo = false;
    let resto = texto.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:0[A-Za-z]*)*/g, w => {
      const n = norm(w.replace(/0/g, 'o'));
      if (/^(desdobles?|ref)$/.test(n) || ['apoyo', 'apoyos', 'refuerzo', 'refuerzos'].some(p => distancia(n, p) <= 1)) { apoyo = true; return ' '; }
      return w;
    }), grupo = '';
    const prueba = (re, fn) => { if (grupo) return; const m = re.exec(resto); if (m) { grupo = fn(m); resto = resto.replace(m[0], ' '); } };
    prueba(/\b([1-6])\s*[ºª°]?\s*(?:y|-|\/|,)\s*([1-6])\s*[ºª°]\s*(?:e\.?\s?p\.?o?\b\.?|(?:de\s+)?primaria)?/i, m => `${m[1]}º y ${m[2]}º EP`);
    prueba(/\b(?:infantil|inf\.?|e\.?\s?i\.?)\s*(?:de\s*)?([345])\s*(?:años|a\b)?(?:\s*([A-D])(?![A-Za-zÀ-ÿ]))?/i, m => `Infantil ${m[1]} años${m[2] ? ' ' + m[2].toUpperCase() : ''}`);
    prueba(/\b([345])\s*años(?:\s*([A-D])(?![A-Za-zÀ-ÿ]))?/i, m => `Infantil ${m[1]} años${m[2] ? ' ' + m[2] : ''}`);
    prueba(/\b([1-4])\s*[ºª°*o"'.]*\s*(?:de\s+)?e\.?s\.?o\b\.?(?:\s*([A-D])(?![A-Za-zÀ-ÿ]))?/i, m => `${m[1]}º ESO${m[2] ? ' ' + m[2] : ''}`);
    prueba(/\b([1-6])\s*[ºª°*o"'.9]*\s*(?:de\s+)?(?:e\.?\s?p\.?o?\b\.?|primaria|prim\.?)(?:\s*([A-D])(?![A-Za-zÀ-ÿ]))?/i, m => `${m[1]}º EP${m[2] ? ' ' + m[2] : ''}`);
    prueba(/\b([1-6])\s*[ºª°*]\s*-?\s*([A-D])?(?![a-záéíóúñ])/i, m => `${m[1]}º${m[2] ? ' ' + m[2].toUpperCase() : ' EP'}`);
    resto = limpio(resto.replace(/\(\s*\)/g, ' ').replace(/^\s*(de|en|a|con)\b/i, ' '));
    if (!grupo) return { apoyo, grupo: apoyo ? '' : limpio(texto).slice(0, 40), usual: apoyo ? resto : '' };
    return { apoyo, grupo, usual: (resto.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g) || []).length >= 3 ? resto : '' };
  }

  const api = { inclinacion, leer, interpretar, dePalabras, deTabla };
  return api;
})();
