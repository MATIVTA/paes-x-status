/* Panel PAES X. Lee solo ./resumen.json: ningun token ni llamada a GitHub desde aca. */
(() => {
  'use strict';

  const COLORES = ['#00E1CD', '#12a89b', '#0c7a71', '#0a504b'];
  const estado = { datos: null, tab: 'todo', graficos: {} };

  const $ = (sel) => document.querySelector(sel);
  const nf = new Intl.NumberFormat('es-CL');
  const nf1 = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });
  const fmtHora = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Punta_Arenas' });
  const fmtDia = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', timeZone: 'America/Punta_Arenas' });

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fechaCorta(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : fmtHora.format(d);
  }
  function diaCorto(dia) {
    const d = new Date(dia + 'T12:00:00');
    return Number.isNaN(d.getTime()) ? dia : fmtDia.format(d);
  }
  function hace(iso) {
    if (!iso) return '';
    const ms = Date.now() - new Date(iso).getTime();
    if (Number.isNaN(ms)) return '';
    const min = Math.round(ms / 60000);
    if (min < 1) return 'recién';
    if (min < 60) return 'hace ' + min + ' min';
    const h = Math.round(min / 60);
    if (h < 24) return 'hace ' + h + ' h';
    const d = Math.round(h / 24);
    return 'hace ' + d + (d === 1 ? ' día' : ' días');
  }
  function segundos(seg) {
    if (!seg && seg !== 0) return '—';
    if (seg < 60) return seg + ' s';
    const m = Math.floor(seg / 60);
    const s = seg % 60;
    return m + ' min' + (s ? ' ' + s + ' s' : '');
  }

  const ICONOS = {
    ojo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1.5 12S5 5.5 12 5.5 22.5 12 22.5 12 19 18.5 12 18.5 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.5" y="3.5" width="19" height="13" rx="2"/><path d="M8 20.5h8M12 16.5v4"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.5" y="3.5" width="19" height="17" rx="2"/><path d="M6.5 9.5 9.5 12l-3 2.5M12.5 15h5"/></svg>',
    base: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
    reloj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.3l3.5 2"/></svg>',
    rayos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z"/></svg>'
  };

  function montarGrafico(id, opciones) {
    const caja = document.getElementById(id);
    if (!caja) return;
    if (typeof echarts === 'undefined') {
      caja.innerHTML = '<p class="pie">ECharts no cargó (CDN bloqueado). Los números están en las tarjetas.</p>';
      return;
    }
    if (!estado.graficos[id]) estado.graficos[id] = echarts.init(caja, null, { renderer: 'canvas' });
    estado.graficos[id].setOption(opciones, true);
  }

  const ejeBase = {
    axisLine: { lineStyle: { color: 'rgba(255,255,255,.10)' } },
    axisTick: { show: false },
    axisLabel: { color: '#7e858e', fontSize: 10.5 },
    splitLine: { lineStyle: { color: 'rgba(255,255,255,.05)', type: 'dashed' } },
  };

  /* ---------- dona ---------- */
  function areasDe(tab) {
    const d = estado.datos;
    if (!d) return [];
    if (tab === 'todo') return d.avance.areas;
    const p = d.proyectos.find((x) => x.id === tab);
    if (!p) return [];
    if (p.milestones.length) return p.milestones.map((m) => ({ ...m, proyecto: p.nombre }));
    const total = p.issues.cerradas + p.issues.abiertas;
    if (!total) return [];
    return [{ nombre: p.nombre, cerradas: p.issues.cerradas, total, pct: Math.round((p.issues.cerradas / total) * 1000) / 10 }];
  }

  function dibujarDona() {
    const areas = areasDe(estado.tab);
    const cerradas = areas.reduce((a, m) => a + m.cerradas, 0);
    const total = areas.reduce((a, m) => a + m.total, 0);
    const pct = total ? Math.round((cerradas / total) * 100) : 0;

    const centro = $('#dona-centro');
    centro.innerHTML = total
      ? '<strong>' + pct + '%</strong><span>' + cerradas + ' de ' + total + ' cerradas</span>'
      : '<strong>—</strong><span>sin tareas</span>';

    // Un frente sin issues no se pinta en cero: se marca "sin issues" y queda
    // fuera de la dona, pero visible en la leyenda con su estado real.
    const conIssues = areas.filter((a) => a.total > 0);
    const leyenda = $('#dona-leyenda');
    leyenda.innerHTML = areas.length
      ? areas.map((a) => {
          const i = conIssues.indexOf(a);
          const punto = a.total > 0 ? '<i style="background:' + COLORES[i % COLORES.length] + '"></i>' : '<i class="vacio"></i>';
          const valor = a.total > 0 ? nf1.format(a.pct) + '%' : 'sin issues';
          const detalle = a.total > 0 ? '<small>' + a.cerradas + '/' + a.total + '</small>' : '';
          return '<li' + (a.total > 0 ? '' : ' class="sin"') + '>' + punto + esc(a.nombre) + detalle + '<b>' + valor + '</b></li>';
        }).join('')
      : '<li>Sin milestones en este proyecto.</li>';

    const pie = $('#dona-pie');
    if (pie) {
      if (estado.tab !== 'todo') {
        pie.textContent = '';
      } else {
        const vacios = areas.filter((a) => !a.total).map((a) => a.nombre);
        const t = (estado.datos && estado.datos.tallas) || null;
        const cortes = t && t.cortes ? t.cortes : null;
        const tallaTxt = cortes && cortes.dias[0] != null
          ? ' Talla: S hasta ' + nf1.format(cortes.dias[0]) + (cortes.dias[0] === 1 ? ' día' : ' días') +
            ' · M hasta ' + nf1.format(cortes.dias[1]) + ' días · L el resto.' +
            (cortes.manual
              ? ' Cortes fijados a mano, no medidos: con ' + t.muestra + ' issues cerrados la historia todavía no alcanza para sacarlos.'
              : ' Medidos sobre ' + t.muestra + ' issues cerrados.')
          : '';
        pie.innerHTML = 'Cada número sale de los issues reales del repo Arcade, agrupados por su etiqueta de prioridad ' +
          '(P0 lanzamiento, P1 producto, P2 soporte y pulido). Porcentaje = cerradas sobre total de la prioridad.' +
          (vacios.length ? ' Sin issues todavía: ' + esc(vacios.join(', ')) + '.' : '') + tallaTxt;
      }
    }

    montarGrafico('dona', {
      tooltip: {
        backgroundColor: '#0f1416', borderColor: 'rgba(255,255,255,.12)', borderWidth: 1,
        textStyle: { color: '#fff', fontSize: 12 },
        formatter: (p) => {
          const a = areas.find((x) => x.nombre === p.name);
          if (!a) return p.name;
          return p.name + '<br>' + a.cerradas + ' cerradas de ' + a.total + ' · ' + nf1.format(a.pct) + '% del frente';
        },
      },
      series: [{
        type: 'pie',
        radius: ['62%', '86%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: '#050505', borderWidth: 2, borderRadius: 3 },
        label: { show: false },
        labelLine: { show: false },
        emphasis: { scale: false, itemStyle: { shadowBlur: 0 } },
        data: conIssues.map((a, i) => ({ name: a.nombre, value: a.total, itemStyle: { color: COLORES[i % COLORES.length] } })),
      }],
    });
  }


  /* ---------- hardware ---------- */
  function tarjetaHardware(k, hw) {
    const vivo = hw && hw.laptop && hw.laptop.conectada;
    if (!vivo) {
      return kpiHTML({
        icono: 'monitor', label: 'Hardware', valor: '—', pendiente: true, chico: true,
        chip: '<span class="chip pend">sin latido</span>',
        sub: 'El Puente no reporta todavía. Obsidian: ' + hace(k.obsidian.ultima) + '.',
      });
    }
    const d = hw.disco_e || {};
    const pulso = hw.pulso || {};
    const act = hw.actividad;
    const estado = act ? (act.estado === 'activo' ? 'activo' : 'reposo') : 'sin dato';
    const enCurso = act && act.accion ? ' · ' + esc(act.accion) : '';
    const sincronizando = hw.sincronizando === true;
    const activo = !!act && act.estado === 'activo';
    // El latido trae C cada 5 min; el pulso de 30 s lo trae al día mientras hay
    // actividad, así que se usa el que haya.
    const cDato = (hw.discos && hw.discos.c && hw.discos.c.libre_gb != null)
      ? hw.discos.c
      : (pulso.disco_c && pulso.disco_c.total_gb ? pulso.disco_c : null);
    const c = cDato
      ? nf1.format(cDato.libre_gb) + ' <em>/ ' + nf1.format(cDato.total_gb) + '</em> GB'
      : 'sin dato';
    const e = d.montado ? nf1.format(d.libre_gb) + ' <em>/ ' + nf1.format(d.total_gb) + '</em> GB' : 'sin montar';
    const sync = sincronizando ? 'sincronizando' : hw.sincronizando === false ? 'en reposo' : 'sin dato';
    const edad = hw.laptop.edad_seg;
    const fresco = edad != null && edad < 300;
    const pctC = (cDato && cDato.total_gb) ? cDato.libre_gb / cDato.total_gb : null;
    const pctE = (d.montado && d.total_gb) ? d.libre_gb / d.total_gb : null;
    const baseC = (pctC != null && pctC < 0.15) ? 'luz-naranja' : '';
    const baseE = sincronizando ? 'luz-cian' : ((pctE != null && pctE < 0.15) ? 'luz-naranja' : '');
    const filas =
      '<div class="hw-fila"><span class="hw-k">Laptop</span><span class="hw-v">' + esc(hw.laptop.maquina || 'en línea') +
      '</span><span class="chip ' + (estado === 'activo' ? 'ok' : 'pend') + '">' + (estado === 'activo' ? 'en línea' : estado) + enCurso + '</span></div>' +
      '<div class="hw-fila' + (baseC ? ' ' + baseC : '') + '" data-luz="c" data-luz-base="' + baseC + '"><span class="hw-k">Disco C:</span><span class="hw-v">' + c + '</span></div>' +
      '<div class="hw-fila' + (baseE ? ' ' + baseE : '') + '" data-luz="e" data-luz-base="' + baseE + '"><span class="hw-k">Disco E:</span><span class="hw-v">' + e + '</span></div>' +
      '<div class="hw-fila' + (sincronizando ? ' luz-cian' : '') + '"><span class="hw-k">Sync</span><span class="hw-v">' + sync +
      '</span><span class="hw-sub"><i class="punto ' + (fresco ? 'ok' : 'ambar') + '"></i> latido ' + hace(hw.laptop.ultimo) + '</span></div>' +
      '<div class="hw-pulso"><i class="punto ' + (pulso.activo ? 'ok' : 'ambar') + '"></i>' +
      '<span id="pulso-chip">' + (pulso.activo ? 'leyendo y escribiendo' : 'disco en reposo') + '</span></div>';
    return '<article class="kpi kpi-hw" data-panel="hw">' +
      '<div class="kpi-icono">' + (ICONOS.monitor || ICONOS.base) + '</div>' +
      '<div class="kpi-label">Hardware</div>' + filas + '</article>';
  }

  /* ---------- cola de trabajo ---------- */
  function nombreCorto(it) {
    // El Worker manda el titulo publico ya resuelto: linea "Publico:" del
    // issue, o el titulo limpio si el repo es publico, o nada.
    return it.publico ? it.titulo || '' : '';
  }

  function filaCola(p, it, curso) {
    // Formato pedido: "#XX · Módulo · Acción concreta" arriba, y debajo una
    // linea corta con el estado real de hoy.
    const cab = ['<span class="proy">' + esc(p.nombre) + '</span>'];
    if (it.prio) cab.push('<span class="prio prio-' + esc(String(it.prio).toLowerCase()) + '">' + esc(it.prio) + '</span>');
    const corto = nombreCorto(it) || it.titulo || '';
    const titulo = '#' + it.n + (corto ? ' · ' + corto : '');
    const estado = String(it.estado || '').trim();
    return '<a class="cola-fila' + (curso ? ' curso' : '') + '" href="' + esc(it.url || p.url || '#') + '" target="_blank" rel="noopener">' +
      '<div class="cola-cab">' + cab.join('') + '</div>' +
      '<div class="titulo">' + esc(titulo) + '</div>' +
      (estado ? '<div class="estado">' + esc(estado) + '</div>' : '') +
      '</a>';
  }

  let COLUMNA_KANBAN = 'siguiente';
  const COLUMNAS_ABIERTAS = new Set();

  function dibujarKanban() {
    const cont = $('#kanban');
    if (!cont) return;
    const proyectos = (estado.datos.proyectos || []).filter((p) => estado.tab === 'todo' || p.id === estado.tab);
    const enCurso = [], siguiente = [], cerradasFilas = [], okFilas = [];
    let cerradasHoy = 0;
    let abiertasReales = 0;
    for (const p of proyectos) {
      const c = p.cola || {};
      for (const it of (c.en_curso || [])) enCurso.push(filaCola(p, it, true));
      for (const it of (c.siguiente || [])) siguiente.push(filaCola(p, it, false));
      for (const it of (c.esperando_ok || [])) okFilas.push(filaCola(p, it, false));
      for (const it of (c.cerradas_hoy_items || [])) cerradasFilas.push(filaCola(p, it, false));
      cerradasHoy += c.cerradas_hoy || 0;
      abiertasReales += c.abiertas || 0;
      // Trabajo en curso medido en el repo: corridas de Actions andando y ramas
      // con commits de hoy. No depende de que alguien etiquete un issue.
      const tr = p.trabajo || {};
      for (const r of (tr.runs_ahora || [])) {
        enCurso.push('<a class="cola-fila curso vivo" href="' + esc(r.url || p.url || '#') + '" target="_blank" rel="noopener">' +
          '<div class="cola-cab"><span class="proy">' + esc(p.nombre) + '</span></div>' +
          '<div class="titulo">' + esc(r.nombre || 'corrida en curso') + '</div>' +
          '<div class="estado">' + esc(r.rama || '') + ' · ' + esc(r.estado || 'en curso') + '</div></a>');
      }
      for (const x of (tr.ramas || [])) {
        const cuando = x.ultimo ? hace(x.ultimo) : '';
        enCurso.push('<a class="cola-fila curso" href="' + esc(x.url || p.url || '#') + '" target="_blank" rel="noopener">' +
          '<div class="cola-cab"><span class="proy">' + esc(p.nombre) + '</span></div>' +
          '<div class="titulo">rama ' + esc(x.rama || '') + '</div>' +
          '<div class="estado">' + (x.commits_hoy ? x.commits_hoy + ' commit' + (x.commits_hoy === 1 ? '' : 's') + ' hoy · ' : '') + esc(cuando) + '</div></a>');
      }
    }
    // Lo que se está trabajando al vuelo en el chat, sin issue: sale de la
    // sección "En vuelo" de docs/AUDIT_STATE.md del Arcade, y el Worker manda
    // solo el nombre corto.
    for (const v of (estado.datos.en_vuelo || [])) {
      enCurso.push('<div class="cola-fila curso vivo"><span class="proy">en vuelo</span>' +
        '<span class="titulo">' + esc(v.titulo || '') + '</span></div>');
    }
    // Si ningún issue está marcado en curso, el frente activo es el proyecto con
    // el commit más reciente: es una señal real, no una suposición.
    if (!enCurso.length) {
      const conFecha = proyectos
        .map((p) => ({ p: p, t: p.ultimo_commit && p.ultimo_commit.fecha ? new Date(p.ultimo_commit.fecha).getTime() : 0 }))
        .filter((x) => x.t)
        .sort((a, b) => b.t - a.t);
      if (conFecha.length && Date.now() - conFecha[0].t < 6 * 3600 * 1000) {
        const p = conFecha[0].p;
        enCurso.push('<div class="cola-fila curso"><span class="proy">' + esc(p.nombre) + '</span>' +
          '<span class="titulo">frente activo</span><span class="area">último commit ' + hace(p.ultimo_commit.fecha) + '</span></div>');
      }
    }
    // La columna sale solo de la etiqueta esperando-ok en GitHub. Sin respaldo de
    // la bóveda: una lista paralela se queda vieja y miente.

    const columna = (id, titulo, filas, cuenta, vacio, tope) => {
      const abierta = COLUMNAS_ABIERTAS.has(id);
      const visibles = abierta ? filas : filas.slice(0, tope || 8);
      const resto = filas.length - visibles.length;
      return '<div class="kanban-col" data-col="' + id + '">' +
        '<h3>' + titulo + '<span class="cuenta">' + cuenta + '</span></h3>' +
        '<div class="kanban-lista">' +
        (visibles.length ? visibles.join('') : '<div class="cola-vacio">' + vacio + '</div>') +
        (resto > 0 ? '<button type="button" class="kanban-mas" data-mas="' + id + '">y ' + resto + ' más</button>' : '') +
        (abierta && filas.length > (tope || 8) ? '<button type="button" class="kanban-mas" data-menos="' + id + '">ver menos</button>' : '') +
        '</div></div>';
    };

    // Orden estricto de arriba abajo: primero lo que esta en curso, despues la
    // cola por prioridad (P0, P1, P2 y al final sin etiqueta). La cola muestra
    // solo tres filas antes del pliegue para que esas tres sean las mas altas.
    cont.innerHTML =
      columna('siguiente', 'Siguiente', siguiente, siguiente.length, 'sin tareas abiertas', 3) +
      columna('encurso', 'En curso', enCurso, enCurso.length, 'nada marcado en curso ahora') +
      columna('ok', 'Esperando tu OK', okFilas, okFilas.length, 'nada pendiente de tu OK') +
      columna('cerradas', 'Cerradas hoy', cerradasFilas, cerradasHoy, 'todavía ninguna hoy');

    // En móvil se ve una columna a la vez; en escritorio están las cuatro.
    const soloUna = window.matchMedia('(max-width: 980px)').matches;
    cont.querySelectorAll('.kanban-col').forEach((c) => {
      c.hidden = soloUna && c.dataset.col !== COLUMNA_KANBAN;
    });
    document.addEventListener('click', (ev) => {
      const objetivo = ev.target.closest('[data-panel]');
      if (objetivo) {
        const tipo = objetivo.getAttribute('data-panel');
        if (tipo) abrirLateral(tipo);
      }
    });
    const cerrar = $('#lateral-cerrar');
    if (cerrar) cerrar.addEventListener('click', cerrarLateral);
    const velo = $('#velo');
    if (velo) velo.addEventListener('click', cerrarLateral);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarLateral(); });
    document.querySelectorAll('#kanban-tabs button').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.col === COLUMNA_KANBAN));
    });
    const selloCola = $('#cola-sello');
    if (selloCola) selloCola.textContent = abiertasReales + ' abiertas · ' + cerradasHoy + ' cerradas hoy';

    // La pestaña del proyecto con algo en curso también se resalta.
    const activos = new Set();
    for (const p of proyectos) {
      if ((p.cola && p.cola.en_curso && p.cola.en_curso.length) || (enCurso.length && enCurso[0].indexOf(esc(p.nombre)) >= 0)) activos.add(p.id);
    }
    document.querySelectorAll('#pestanas button').forEach((b) => {
      b.classList.toggle('activa-curso', activos.has(b.dataset.t));
    });
  }

  function dibujarFranja() {
    const cont = $('#franja');
    if (!cont) return;
    const d = estado.datos;
    const hw = d.hardware || {};
    const vivo = hw.laptop && hw.laptop.conectada;
    const c = (hw.discos && hw.discos.c) || (hw.pulso && hw.pulso.disco_c) || null;
    const e = hw.disco_e || {};
    const pet = d.kpis.peticiones24h || {};
    const com = d.kpis.comandos || {};
    const kv = d.limites.kv || {};
    const ac = d.limites.actions || {};
    // El Puente manda la hora real de su ultima corrida de sync; el commit del
    // repo solo dice cuando se escribio algo por ultima vez. Si viene lo del
    // Puente, manda eso.
    const syncPuente = hw.ultimo_sync || null;
    const sync = syncPuente || d.limites.obsidian.ultima_sync;
    const act = hw.actividad || {};
    const activo = act.estado === 'activo';
    const sincronizando = hw.sincronizando === true;
    // El color de un disco dice espacio, no actividad: naranja solo si queda
    // menos del 15 % libre. La actividad real la marca el pulso de 30 s.
    const poco = (dato) => !!(dato && dato.total_gb && dato.libre_gb != null && (dato.libre_gb / dato.total_gb) < 0.15);
    const edad = hw.laptop ? hw.laptop.edad_seg : null;
    const fresco = edad != null && edad < 300;
    const kvOk = (kv.estado === 'ok' || kv.estado === 'cache') && kv.usadas != null;

    // valor frente a su tope real, siempre
    const ind = (k, valor, tope, s, clase, luz) =>
      '<div class="ind' + (clase ? ' ' + clase : '') + '"' +
        (luz ? ' data-luz="' + luz + '" data-luz-base="' + (clase || '') + '"' : '') +
        ' data-panel="' +
        (k.indexOf('KV') === 0 ? 'kv' : k.indexOf('Visitas') === 0 ? 'visitas' : k.indexOf('Disco') === 0 ? 'hw' : '') + '">' +
      '<span class="ind-k">' + k + '</span>' +
      '<span class="ind-v">' + valor + (tope ? ' <em>/ ' + tope + '</em>' : '') + '</span>' +
      (s ? '<span class="ind-s">' + s + '</span>' : '') + '</div>';

    cont.innerHTML =
      ind('Disco C:', vivo && c ? nf1.format(c.libre_gb) : '—', vivo && c ? nf1.format(c.total_gb) + ' GB' : '',
        vivo ? 'GB libres' : 'sin latido', vivo ? (poco(c) ? 'luz-naranja' : '') : 'pend', 'c') +
      ind('Disco E:', vivo && e.montado ? nf1.format(e.libre_gb) : '—', vivo && e.montado ? nf1.format(e.total_gb) + ' GB' : '',
        vivo && e.montado ? 'GB libres' : 'sin montar', vivo && e.montado ? (sincronizando ? 'luz-cian' : poco(e) ? 'luz-naranja' : '') : 'pend', 'e') +
      ind('Workers 24 h', pet.estado === 'ok' ? nf.format(pet.valor) : '—', '100.000',
        pet.estado === 'ok' ? 'peticiones' : 'pendiente', pet.estado === 'ok' ? '' : 'pend') +
      ind('KV hoy', kvOk ? nf.format(kv.usadas) : '—', '1.000',
        kvOk ? (kv.estado === 'cache' ? 'medido ' + hace(kv.medido) : 'escrituras') : 'pendiente', kvOk ? '' : 'pend') +
      ind('Actions', ac.privados_min != null ? nf.format(ac.privados_min) : '—', '2.000 min',
        'privados del mes', '') +
      ind('Visitas 24 h', d.kpis.visitas && d.kpis.visitas.estado === 'ok' ? nf.format(d.kpis.visitas.valor) : '—', '',
        d.kpis.visitas && d.kpis.visitas.estado === 'ok' ? 'beacon del Arcade' : 'sin beacon todavía', d.kpis.visitas && d.kpis.visitas.estado === 'ok' ? '' : 'pend') +
      ind('Discord', com.estado === 'ok' ? nf.format(com.valor) : '—', '',
        com.estado === 'ok' ? 'comandos · ' + esc(com.periodo) : 'sin telemetría', com.estado === 'ok' ? '' : 'pend') +
      '<div class="ind' + (vivo ? '' : ' pend') + '">' +
        '<span class="ind-k">Bóveda</span>' +
        '<span class="ind-v">' + (sync ? hace(sync) : '—') + '</span>' +
        '<span class="ind-s"><i class="punto ' + (fresco ? 'ok' : 'ambar') + '"></i>' +
          (syncPuente ? 'sync del Puente' : 'último commit') + '</span></div>';
  }

  /* ---------- kpis ---------- */
  function kpiHTML({ icono, label, valor, sub, pendiente, chip, chico }) {
    return '<article class="kpi' + (pendiente ? ' pendiente' : '') + '">' +
      '<div class="kpi-icono">' + (ICONOS[icono] || ICONOS.base) + '</div>' +
      '<div class="kpi-label">' + esc(label) + (chip || '') + '</div>' +
      '<div class="kpi-valor' + (chico ? ' chico' : '') + '">' + valor + '</div>' +
      (sub ? '<div class="kpi-sub">' + sub + '</div>' : '') +
      '</article>';
  }

  function dibujarKpis() {
    const k = estado.datos.kpis;
    const pet = k.peticiones24h || { estado: 'pendiente' };
    const grupos = (pet.grupos || []).filter((g) => g.n > 0);
    const subPet = pet.estado === 'ok'
      ? (grupos.length
          ? grupos.map((g) => g.nombre + ' ' + nf.format(g.n)).join(' · ') + '. Total de la cuenta; sin visitantes únicos porque no hay zonas.'
          : 'Total de la cuenta. Sin visitantes únicos: la cuenta no tiene zonas.')
      : esc(pet.motivo || 'falta el token de Cloudflare');
    const visitas = pet.estado === 'ok'
      ? kpiHTML({ icono: 'ojo', label: 'Peticiones 24 h · Workers', valor: nf.format(pet.valor), sub: subPet })
      : kpiHTML({ icono: 'ojo', label: 'Peticiones 24 h · Workers', valor: '—', pendiente: true, chip: '<span class="chip pend">pendiente</span>', sub: subPet });

    const pc = tarjetaHardware(k, estado.datos.hardware);

    const comandos = k.comandos.estado === 'ok'
      ? kpiHTML({
          icono: 'terminal', label: 'Comandos de Discord', valor: nf.format(k.comandos.valor),
          chip: '<span class="chip ok">' + esc(k.comandos.periodo) + '</span>',
          sub: esc(k.comandos.fuente) + '. Desafío de hoy: ' + (k.desafio.resultado === 'success' ? '<span class="punto ok"></span> publicado' : esc(k.desafio.resultado || 'sin dato')) + '.',
        })
      : kpiHTML({ icono: 'terminal', label: 'Comandos de Discord', valor: '—', pendiente: true, chip: '<span class="chip pend">pendiente</span>', sub: 'Falta telemetría del bot.' });

    $('#kpis').innerHTML = visitas + pc + comandos;
  }

  /* ---------- barras y curva ---------- */
  function dibujarBarras() {
    const proyectos = estado.datos.proyectos.filter((p) => p.commits_total > 0);
    montarGrafico('barras', {
      grid: { left: 6, right: 6, top: 26, bottom: 4, containLabel: true },
      tooltip: {
        backgroundColor: '#0f1416', borderColor: 'rgba(255,255,255,.12)', borderWidth: 1,
        textStyle: { color: '#fff', fontSize: 12 }, formatter: (p) => p.name + ': ' + p.value + ' commits',
      },
      xAxis: { type: 'category', data: proyectos.map((p) => p.nombre), ...ejeBase, splitLine: { show: false }, axisLabel: { color: '#7e858e', fontSize: 11 } },
      yAxis: { type: 'value', ...ejeBase, splitLine: { lineStyle: { color: 'rgba(255,255,255,.05)', type: 'dashed' } } },
      series: [{
        type: 'bar',
        barWidth: '46%',
        data: proyectos.map((p) => p.commits_total),
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#00E1CD' }, { offset: 1, color: 'rgba(0,225,205,.35)' }]),
        },
        label: { show: true, position: 'top', color: '#eef1f4', fontSize: 11, fontWeight: 600 },
      }],
    });
  }

  function dibujarCurva() {
    const a = estado.datos.actividad;
    montarGrafico('curva', {
      grid: { left: 4, right: 12, top: 34, bottom: 4, containLabel: true },
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0f1416', borderColor: 'rgba(255,255,255,.12)', borderWidth: 1,
        textStyle: { color: '#fff', fontSize: 12 },
        axisPointer: { lineStyle: { color: 'rgba(255,255,255,.2)' } },
      },
      legend: {
        top: 0, right: 0, itemWidth: 8, itemHeight: 8, icon: 'circle',
        textStyle: { color: '#7e858e', fontSize: 11 },
        data: ['commits', 'tareas cerradas', 'peticiones'],
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: a.dias.map(diaCorto),
        ...ejeBase,
        splitLine: { show: false },
        axisLabel: { color: '#7e858e', fontSize: 10, interval: Math.max(0, Math.floor(a.dias.length / 6)) },
      },
      yAxis: [
        { type: 'value', ...ejeBase, minInterval: 1, name: '', position: 'left' },
        { type: 'value', ...ejeBase, position: 'right', splitLine: { show: false }, axisLabel: { color: '#5f666e', fontSize: 9.5 } },
      ],
      series: [
        {
          name: 'commits', type: 'line', smooth: true, symbol: 'none',
          data: a.commits,
          lineStyle: { color: '#00E1CD', width: 2 },
          itemStyle: { color: '#00E1CD' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(0,225,205,.28)' },
              { offset: 1, color: 'rgba(0,225,205,0)' },
            ]),
          },
        },
        {
          name: 'tareas cerradas', type: 'line', smooth: true, symbol: 'none',
          data: a.cerradas,
          lineStyle: { color: '#FF5500', width: 1.6 },
          itemStyle: { color: '#FF5500' },
        },
        {
          name: 'peticiones', type: 'line', smooth: true, symbol: 'none', yAxisIndex: 1,
          data: a.peticiones || a.dias.map(() => null),
          lineStyle: { color: 'rgba(255,255,255,.45)', width: 1.4, type: a.peticiones ? 'solid' : 'dashed' },
          itemStyle: { color: 'rgba(255,255,255,.5)' },
        },
      ],
    });
    const totalCommits = a.commits.reduce((x, y) => x + y, 0);
    const totalCerradas = a.cerradas.reduce((x, y) => x + y, 0);
    const totalPeticiones = (a.peticiones || []).reduce((x, y) => x + y, 0);
    $('#curva-pie').innerHTML = totalCommits + ' commits y ' + totalCerradas + ' tareas cerradas en 30 días (eje izquierdo). ' +
      (a.peticiones
        ? nf.format(totalPeticiones) + ' peticiones a los Workers en el mismo período, eje derecho (Cloudflare Analytics).'
        : 'La línea de peticiones se enciende con el token de Cloudflare.');
  }

  /* ---------- limites free ---------- */
  function dibujarLimites() {
    const l = estado.datos.limites;

    const kvPct = l.kv.usadas == null ? null : Math.min(100, (l.kv.usadas / l.kv.tope) * 100);
    const kvOk = (l.kv.estado === 'ok' || l.kv.estado === 'cache') && kvPct != null;
    const kv = '<article class="limite" data-panel="kv">' +
      '<h3>Escrituras KV / día <span class="chip ' + (kvOk ? (l.kv.estado === 'cache' ? 'alerta' : 'ok') : 'pend') + '">' +
        (l.kv.estado === 'cache' ? 'medido ' + hace(l.kv.medido) : kvOk ? 'hoy' : 'pendiente') + '</span></h3>' +
      '<div class="limite-valor">' + (kvOk ? nf.format(l.kv.usadas) : '—') + ' <small>de ' + nf.format(l.kv.tope) + '</small></div>' +
      '<div class="limite-barra' + (kvOk ? '' : ' pendiente') + '"><i style="width:' + (kvOk ? kvPct : 0) + '%"></i></div>' +
      '<p class="limite-sub">' + (kvOk
        ? (l.kv.estado === 'cache'
            ? 'Última medición real: ' + fechaCorta(l.kv.medido) + '. Cloudflare no respondió recién (' + esc(l.kv.motivo || 'sin respuesta') + '), así que se muestra la última.'
            : 'Escrituras de hoy en KV, de las 1.000 del plan free. El Worker escribe solo cuando el resumen cambia.')
        : esc(l.kv.motivo || l.kv.nota || 'falta el token de Cloudflare') + '.') +
      '</p>' +
      '</article>';

    const a = l.actions;
    const pctPriv = Math.min(100, (a.privados_min / a.tope_privados) * 100);
    const actions = '<article class="limite">' +
      '<h3>Minutos de Actions <span class="chip alerta">estimado</span></h3>' +
      '<div class="limite-valor">' + nf.format(a.privados_min) + ' <small>de ' + nf.format(a.tope_privados) + ' privados</small></div>' +
      '<div class="limite-barra"><i style="width:' + pctPriv + '%"></i></div>' +
      '<p class="limite-sub">Públicos: ' + nf.format(a.publicos_min) + ' min, no gastan cuota. Estimado con la duración de los runs; se reinicia el 1 de enero.</p>' +
      '</article>';

    const sync = l.obsidian.ultima_sync;
    const obsidian = '<article class="limite">' +
      '<h3>Última escritura en la bóveda <span class="chip ok">exacto</span></h3>' +
      '<div class="limite-valor">' + (sync ? hace(sync) : '—') + '</div>' +
      '<div class="limite-barra"><i style="width:100%"></i></div>' +
      '<p class="limite-sub">' + (sync ? fechaCorta(sync) : 'sin dato') + '. Último commit de cerebro-paesx (plugin Obsidian Git).</p>' +
      '</article>';

    $('#limites').innerHTML = kv + actions + obsidian;
  }

  /* ---------- boveda y decisiones ---------- */
  // Pie del grafo: estado contra el commit real, nunca un numero vacio.
  function pieGrafo(g) {
    const m = g && g.manifest;
    if (!m) return 'Sin manifiesto del grafo todavía.';
    const corto = (x) => String(x || '').slice(0, 7);
    let estado;
    if (m.al_dia) estado = 'Al día con el repo';
    else if (m.atras_commits != null) estado = m.atras_commits + (m.atras_commits === 1 ? ' commit atrás' : ' commits atrás');
    else estado = 'Atrás de main (' + (corto(m.sha) || '?') + ' → ' + (corto(m.head) || '?') + ')';
    const lectura = m.parcial
      ? ' · lectura parcial: ' + nf.format(m.archivos) + ' de ' + nf.format(m.intentados) + ' archivos' +
        (m.corridas_parciales > 1 ? ' (' + m.corridas_parciales + ' corridas seguidas)' : '')
      : '';
    return estado + ' · generado ' + hace(m.generado) + lectura + '.';
  }

  function dibujarBoveda() {
    const g = estado.datos.grafo;
    const cod = estado.datos.codigo || null;
    if (g.estado !== 'ok') {
      $('#boveda').innerHTML = '<div class="aviso">Sin acceso a la bóveda: ' + esc(g.error || 'pendiente') + '. Falta sumar cerebro-paesx al token del Worker.</div>';
      return;
    }
    const filas = Object.entries(g.por_proyecto)
      .sort((a, b) => b[1] - a[1])
      .map(([p, n]) => '<div class="fila"><span>' + esc(p) + '</span><b>' + n + '</b></div>')
      .join('');
    // Grafo de codigo del Arcade: solo si el repo publica el archivo. Si no
    // existe, la tarjeta muestra solo la boveda y lo dice.
    const codigo = cod && cod.estado === 'ok'
      ? '<div class="filas" style="margin-top:10px">' +
          '<div class="fila"><span>Archivos del Arcade</span><b>' + nf.format(cod.archivos) + '</b></div>' +
          '<div class="fila"><span>Dependencias entre archivos</span><b>' + nf.format(cod.enlaces) + '</b></div>' +
          '<div class="fila"><span>Sin usar</span><b>' + nf.format(cod.huerfanos_total || 0) + '</b></div>' +
        '</div>'
      : '<p class="pie">Grafo de código del Arcade: el repo todavía no publica el archivo del grafo (' + esc((cod && cod.motivo) || 'sin graph.json') + ').</p>';
    $('#boveda').innerHTML =
      '<div class="filas">' +
      '<div class="fila"><span>Notas</span><b>' + nf.format(g.notas) + '</b></div>' +
      '<div class="fila"><span>Enlaces entre notas</span><b>' + nf.format(g.enlaces) + '</b></div>' +
      '<div class="fila"><span>Huérfanas</span><b>' + nf.format(g.huerfanas_total || 0) + '</b></div>' +
      '<div class="fila total"><span>Por proyecto</span><b></b></div>' + filas +
      '</div>' + codigo +
      '<p class="pie">' + (g.huerfanas && g.huerfanas.length ? 'Huérfana: ' + esc(g.huerfanas.join(', ')) + '. ' : '') +
      pieGrafo((estado.datos && estado.datos.codigo) || g) +
      ' Solo conteos: el texto de las notas vive en la bóveda.</p>';
  }

  /* ---------- panel lateral ---------- */
  function fila(k, v) {
    return '<div class="fila"><span>' + esc(k) + '</span><b>' + v + '</b></div>';
  }

  function contenidoLateral(tipo) {
    const d = estado.datos;
    if (tipo === 'kv') {
      const kv = d.limites.kv;
      const ok = kv.usadas != null;
      return '<div class="filas">' +
        fila('Escrituras hoy', ok ? nf.format(kv.usadas) : '—') +
        fila('Tope diario (free)', nf.format(kv.tope)) +
        fila('Uso', ok ? nf1.format((kv.usadas / kv.tope) * 100) + ' %' : '—') +
        fila('Medido', kv.medido ? fechaCorta(kv.medido) : '—') +
        fila('Fuente', esc(kv.fuente || '—')) +
        '</div><p class="nota">El Worker escribe en KV solo cuando el resumen cambia y en cada latido del Puente. La tarjeta de límites y esta vista salen del mismo número medido en Cloudflare.</p>';
    }
    if (tipo === 'hw') {
      const hw = d.hardware || {};
      const l = hw.laptop || {};
      const c = (hw.discos && hw.discos.c) || (hw.pulso && hw.pulso.disco_c) || {};
      const e = hw.disco_e || {};
      const act = hw.actividad || {};
      return '<div class="filas">' +
        fila('Máquina', esc(l.maquina || '—')) +
        fila('Conectada', l.conectada ? 'sí' : 'no') +
        fila('Latido', l.ultimo ? hace(l.ultimo) + ' (' + segundos(l.edad_seg) + ')' : '—') +
        fila('Disco C:', c.libre_gb != null ? nf1.format(c.libre_gb) + ' / ' + nf1.format(c.total_gb) + ' GB' : '—') +
        fila('Disco E:', e.montado ? nf1.format(e.libre_gb) + ' / ' + nf1.format(e.total_gb) + ' GB' : 'sin montar') +
        fila('Sync', hw.sincronizando === true ? 'sincronizando' : hw.sincronizando === false ? 'en reposo' : 'sin dato') +
        fila('Actividad', act.estado ? esc(act.estado) + (act.accion ? ' · ' + esc(act.accion) : '') : 'sin dato') +
        fila('Pulso del disco', (function () {
          const p = hw.pulso || {};
          if (p.edad_seg == null) return 'sin pulso';
          if (!p.activo) return 'en reposo (' + segundos(p.edad_seg) + ')';
          const lee = p.lectura_bps != null ? tasa(p.lectura_bps) : '—';
          const escr = p.escritura_bps != null ? tasa(p.escritura_bps) : '—';
          return 'leyendo ' + lee + ' · escribiendo ' + escr;
        })()) +
        fila('Última orden', act.ultima ? fechaCorta(act.ultima) : '—') +
        '</div><p class="nota">Todo sale del latido del Puente en la laptop. El latido se guarda 15 minutos: pasado ese plazo la tarjeta pasa a sin latido.</p>';
    }
    if (tipo === 'visitas') {
      const v = d.kpis.visitas || {};
      if (v.estado !== 'ok') {
        return '<p class="nota">Todavía no hay beacon: el Arcade no manda visitas. Se implementa con Workers Analytics Engine (100.000 puntos escritos y 10.000 lecturas por día en el plan free) y se publica con la próxima build aprobada del Arcade.</p>';
      }
      const origenes = (v.origenes || []).map((o) => fila(o.nombre || 'directo', nf.format(o.n))).join('');
      return '<div class="filas">' + fila('Visitas 24 h', nf.format(v.valor)) + fila('Orígenes distintos', nf.format((v.origenes || []).length)) + origenes +
        '</div><p class="nota">Origen = referrer o utm_source de la visita, medido por el beacon del Arcade.</p>';
    }
    const g = d.grafo;
    const cod = d.codigo;
    const porProy = Object.entries(g.por_proyecto || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => fila(k, n)).join('');
    return '<div class="filas">' +
      fila('Notas de la bóveda', nf.format(g.notas)) +
      fila('Enlaces', nf.format(g.enlaces)) +
      fila('Huérfanas', nf.format(g.huerfanas_total || 0)) +
      fila('Última sync', g.ultima_sync ? hace(g.ultima_sync) : '—') +
      porProy +
      (cod && cod.estado === 'ok'
        ? fila('Archivos del Arcade', nf.format(cod.archivos)) + fila('Dependencias', nf.format(cod.enlaces))
        : fila('Grafo del Arcade', 'no publicado')) +
      '</div><p class="nota">Grafo de notas de cerebro-paesx y, cuando exista, el grafo de código que publica el Arcade. Solo conteos.</p>';
  }

  function abrirLateral(tipo) {
    const caja = $('#lateral');
    if (!caja || !tipo) return;
    const titulos = { kv: 'Escrituras KV', hw: 'Hardware del Puente', visitas: 'Visitas del Arcade', graphify: 'Graphify' };
    $('#lateral-titulo').textContent = titulos[tipo] || 'Detalle';
    $('#lateral-cuerpo').innerHTML = contenidoLateral(tipo);
    caja.classList.add('abierto');
    caja.setAttribute('aria-hidden', 'false');
    const velo = $('#velo');
    if (velo) velo.hidden = false;
  }

  function cerrarLateral() {
    const caja = $('#lateral');
    if (caja) { caja.classList.remove('abierto'); caja.setAttribute('aria-hidden', 'true'); }
    const velo = $('#velo');
    if (velo) velo.hidden = true;
  }

  /* ---------- proyectos ---------- */
  function tarjetaProyecto(p) {
    const total = p.issues.cerradas + p.issues.abiertas;
    const pct = total ? Math.round((p.issues.cerradas / total) * 100) : 0;
    const run = p.ultimo_run;
    const estadoRun = run ? (run.conclusion === 'success' ? 'ok' : run.conclusion === 'failure' ? 'falló' : (run.conclusion || run.estado)) : '';
    const runTxt = run
      ? '<span class="punto ' + (run.conclusion === 'success' ? 'ok' : run.conclusion === 'failure' ? 'mal' : 'neutro') + '"></span> ' +
        (run.nombre ? esc(run.nombre) + ' · ' : '') + esc(estadoRun) + ' · ' + segundos(run.duracion_s)
      : 'sin runs';
    const commitTxt = p.ultimo_commit
      ? hace(p.ultimo_commit.fecha) + ' · ' + esc(p.ultimo_commit.sha)
      : 'sin commits';

    const abiertas = p.issues_abiertas.slice(0, 5).map((i) => {
      // En repos privados nunca va el título crudo: se usa el título público
      // que resolvió el Worker ("Publico:" del issue, o el título si es público).
      const corto = nombreCorto(i);
      const texto = corto || (p.privado ? '' : (i.titulo || ''));
      return '<li><span class="num">#' + i.n + '</span>' +
        (texto ? '<span>' + esc(texto) + '</span>' : '<span class="ms">' + (i.milestone ? esc(i.milestone) : 'sin área') + '</span>') +
        (i.milestone ? '<em>' + esc(i.milestone) + '</em>' : '<em>' + hace(i.creada) + '</em>') +
        '</li>';
    }).join('');

    return '<article class="proyecto" data-t="' + p.id + '">' +
      '<div class="proyecto-cabecera">' +
        '<h3>' + esc(p.nombre) + '</h3>' +
        '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.repo.split('/')[1]) + '</a>' +
        '<span class="chip ' + (p.privado ? 'pend' : 'ok') + '">' + (p.privado ? 'privado' : 'público') + '</span>' +
        (p.error ? '<span class="chip alerta">sin datos</span>' : '') +
      '</div>' +
      '<div class="progreso"><i style="width:' + pct + '%"></i></div>' +
      '<p class="pie" style="margin:0">' + (total ? p.issues.cerradas + ' de ' + total + ' tareas cerradas · ' + pct + '%' : 'Sin tareas en el repo') + '</p>' +
      '<div class="proyecto-datos">' +
        '<div class="dato"><span>Último run</span><b>' + runTxt + '</b></div>' +
        '<div class="dato"><span>Runs del mes</span><b>' + nf.format(p.runs_mes.total) + ' · ' + p.runs_mes.fallidas + ' con falla · ' + nf.format(p.runs_mes.minutos) + ' min</b></div>' +
        '<div class="dato"><span>Último commit</span><b>' + commitTxt + '</b></div>' +
        '<div class="dato"><span>Commits 30 días</span><b>' + nf.format(p.commits_total) + '</b></div>' +
      '</div>' +
      (abiertas ? '<ul class="abiertas">' + abiertas + '</ul>' : '<p class="pie" style="margin-top:12px">Sin tareas abiertas.</p>') +
      '</article>';
  }

  function dibujarProyectos() {
    const p = estado.datos.proyectos;
    $('#proyectos').innerHTML = p.map(tarjetaProyecto).join('');
    const total = p.reduce((a, x) => a + x.issues.abiertas, 0);
    $('#proyectos-sello').textContent = total + ' tareas abiertas en ' + p.length + ' repos';
    filtrar(estado.tab);
  }

  /* ---------- pestanas ---------- */
  function filtrar(tab) {
    estado.tab = tab;
    document.querySelectorAll('#pestanas button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.t === tab)));
    document.querySelectorAll('.proyecto').forEach((c) => { c.hidden = !(tab === 'todo' || c.dataset.t === tab); });
    dibujarDona();
  }

  /* ---------- arranque ---------- */
  async function pintar(d) {
    estado.datos = d;
    // Si el resumen publicado viene incompleto, se dice en el sello. Un panel
    // que sirve datos viejos sin avisar es peor que uno que dice "parcial".
    const minutos = d.generado ? (Date.now() - new Date(d.generado).getTime()) / 60000 : null;
    const viejo = minutos != null && minutos > 25;
    const parcial = d.parcial && d.parcial.valor;
    $('#sello').innerHTML = 'Actualizado ' + fechaCorta(d.generado) +
      (parcial ? ' <span class="chip alerta" title="' + esc(((d.parcial.repos || []).map((r) => r.repo + ': ' + r.error).join(' · ')) || 'falta analytics') + '">parcial</span>' : '') +
      (viejo ? ' <span class="chip alerta" title="el build no se publica desde hace ' + Math.round(minutos) + ' min">atrasado</span>' : '');
    dibujarFranja();
    dibujarKanban();
    pintarHistorial();
    pintarSkills();
    dibujarKpis();
    dibujarDona();
    dibujarBarras();
    dibujarCurva();
    dibujarLimites();
    dibujarBoveda();
    dibujarProyectos();
    if (estado.tab !== 'todo' && document.querySelector('#pestanas button[data-t="' + estado.tab + '"]')) filtrar(estado.tab);

    const f = d.fuentes;
    $('#fuentes').innerHTML = 'Fuentes: GitHub ' + esc(f.github.estado) + ' · bóveda ' + esc(f.boveda.estado) +
      ' · Cloudflare ' + esc(f.cloudflare.estado) + ' · PC ' + esc(f.pc.estado) + '. ' +
      'El panel solo lee /resumen.json; los tokens viven en el Worker estado-api.';
  }

  /* ---------- pulso del disco en vivo ---------- */
  // El Puente manda un pulso cada 30 s solo mientras hay lectura o escritura.
  // Se pide /pulso.json (sin KV, sin GitHub) y solo se cambian las luces: no se
  // repinta el panel, asi no se mueven los graficos ni la cola.
  function tasa(bps) {
    const n = Number(bps) || 0;
    if (n >= 1024 * 1024) return nf1.format(n / (1024 * 1024)) + ' MB/s';
    if (n >= 1024) return nf1.format(n / 1024) + ' kB/s';
    return nf.format(n) + ' B/s';
  }

  function pintarPulso(p) {
    const activo = !!(p && p.activo);
    const clase = activo
      ? ((Number(p.escritura_bps) || 0) >= (Number(p.lectura_bps) || 0) ? 'luz-naranja' : 'luz-cian')
      : '';
    document.querySelectorAll('[data-luz]').forEach((el) => {
      el.classList.remove('luz-naranja', 'luz-cian');
      const usar = clase || el.getAttribute('data-luz-base') || '';
      if (usar) el.classList.add(usar);
    });
    // El resumen se refresca cada 10 min; el pulso trae el espacio libre de C:
    // al día, así que se escribe acá sin esperar al resumen.
    if (p && p.disco_c && p.disco_c.total_gb) {
      const texto = nf1.format(p.disco_c.libre_gb) + ' <em>/ ' + nf1.format(p.disco_c.total_gb) + '</em> GB';
      document.querySelectorAll('[data-luz="c"] .hw-v, [data-luz="c"] .ind-v').forEach((el) => { el.innerHTML = texto; });
    }
    document.body.classList.toggle('pulso-vivo', activo);
    const chip = $('#pulso-chip');
    if (chip) chip.textContent = activo ? 'leyendo y escribiendo' : 'disco en reposo';
  }

  async function latirPulso() {
    const base = window.ESTADO_API || './resumen.json';
    const url = base.replace('resumen.json', 'pulso.json') + (base.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) return;
      const p = await r.json();
      pintarPulso(p);
      if (p && p.historial) pintarPulsos(p.historial);
    } catch (e) {
      // sin pulso no se toca nada: queda lo ultimo que se supo
    }
  }

  /* ---------- skills y cobertura ---------- */
  // Acordeon plegado por defecto, con la misma cabecera y flecha que la cola y
  // el historial. Adentro va el inventario por grupos del manifiesto del estudio
  // y las ultimas aplicaciones. El manifiesto lo publica el repo del Arcade y lo
  // deja en /resumen.json el mismo cron de 10 min.
  function nombreSkill(txt, tope) {
    const t = String(txt || '').trim();
    if (t.length <= tope) return t;
    const corte = t.slice(0, tope);
    const i = corte.lastIndexOf(' ');
    let base = (i > tope * 0.5 ? corte.slice(0, i) : corte).replace(/[\s,;:.\-]+$/, '');
    base = base.replace(/\s+(de|del|la|el|los|las|y|o|con|para|en|a|por|que)$/i, '');
    return base.replace(/[\s,;:.\-]+$/, '');
  }

  // Solo se pinta como enlace un destino de GitHub del proyecto. Cualquier otra
  // cosa, o un item marcado sin_archivo, se muestra como texto: nunca link roto.
  function enlaceFiable(u) {
    return /^https:\/\/github\.com\/MATIVTA\/[A-Za-z0-9_.\-]+\/(blob|commit|tree)\/[^\s"'<>]+$/i.test(String(u || ''));
  }

  // Corta por comas completas, sin puntos suspensivos: "build:gratis,
  // build:completo,build:preview" se queda con los trozos que entran enteros.
  function porComas(txt, tope) {
    const t = String(txt || '').trim();
    if (t.length <= tope) return t;
    const partes = t.split(',').map((x) => x.trim()).filter(Boolean);
    let salida = '';
    for (const trozo of partes) {
      const prueba = salida ? salida + ',' + trozo : trozo;
      if (prueba.length > tope && salida) break;
      salida = prueba;
    }
    return salida || partes[0] || t.slice(0, tope);
  }

  function pintarSkills() {
    const d = estado.datos || {};
    const s = d.skills || {};
    const sello = $('#skills-sello');
    const caja = $('#skills-cuerpo');
    if (!caja) return;
    const lista = s.lista || [];
    const grupos = s.grupos || [];
    const aplic = s.aplicaciones || [];
    const total = s.total || lista.length;
    const u = s.ultima || null;
    if (sello) {
      const g = s.gate || null;
      const estadoTxt = s.estado === 'ok'
        ? (g && g.estado ? (g.estado === 'ok' ? 'gate en verde' : 'gate con ' + (g.hallazgos || 0) + ' hallazgos') : 'manifiesto leído')
        : (s.estado === 'pendiente' ? 'sin manifiesto todavía' : 'no se pudo leer');
      sello.textContent = estadoTxt + ' · ' + total + ' skills' + (u && u.skill ? ' · última usada: ' + u.skill : '');
    }
    const fila = (k) => {
      const nom = esc(nombreSkill(k.nombre, 60));
      const dentro = (!k.sin_archivo && enlaceFiable(k.url))
        ? '<a href="' + esc(k.url) + '" target="_blank" rel="noopener">' + nom + '</a>'
        : '<span>' + nom + '</span>';
      const extra = k.donde_corre
        ? esc(porComas(k.donde_corre, 46))
        : ((k.presets && k.presets.length)
          ? k.presets.length + (k.presets.length === 1 ? ' preset' : ' presets')
          : (k.nota ? esc(nombreSkill(k.nota, 46)) : ''));
      return '<div class="skills-fila"><span class="punto ' + (k.sin_archivo ? '' : 'ok') + '"></span>' +
        '<span class="skills-nombre" title="' + esc(k.nombre) + '">' + dentro + '</span>' +
        (extra ? '<span class="skills-presets">' + extra + '</span>' : '') + '</div>';
    };
    const bloqueGrupo = (g) => '<div class="skills-grupo"><h3>' + esc(g.nombre) + '</h3>' +
      (g.items || []).map(fila).join('') + '</div>';
    let cuerpo = '';
    if (grupos.length) cuerpo = grupos.map(bloqueGrupo).join('');
    else if (lista.length) cuerpo = bloqueGrupo({ nombre: 'Skills activas', items: lista });
    else cuerpo = '<div class="hist-vacio">se publica en studio/skills-manifest.json</div>';
    if (u) {
      const commit = u.commit
        ? (enlaceFiable(u.url) ? ' · commit <a href="' + esc(u.url) + '" target="_blank" rel="noopener">' + esc(String(u.commit).slice(0, 7)) + '</a>'
          : ' · commit ' + esc(String(u.commit).slice(0, 7)))
        : '';
      cuerpo = '<div class="skills-ultima"><span class="et">Última usada</span><strong>' + esc(u.skill || '—') + '</strong>' +
        (u.preset ? ' · <span class="chip ok">' + esc(u.preset) + '</span>' : '') +
        (u.escena ? ' · ' + esc(u.escena) : '') + commit + '</div>' + cuerpo;
    }
    if (aplic.length) {
      cuerpo += '<div class="skills-grupo skills-aplic"><h3>Últimas aplicaciones</h3>' +
        aplic.map((x) => '<div class="skills-fila"><span class="num">' + esc(x.fecha ? fechaCorta(x.fecha) : '—') + '</span>' +
          '<span class="skills-nombre">' + esc(nombreSkill(x.que || '', 34)) + (x.donde ? ' · ' + esc(nombreSkill(x.donde, 40)) : '') + '</span>' +
          '<span class="skills-presets">' + (enlaceFiable(x.url)
            ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(String(x.commit || '').slice(0, 7)) + '</a>'
            : esc(String(x.commit || '').slice(0, 7))) + '</span></div>').join('') + '</div>';
    }
    caja.innerHTML = cuerpo;
  }

  /* ---------- historial ---------- */
  // Tareas cerradas: salen de los issues cerrados que el Worker ya lee en su
  // cron de 10 min. Pulso: los últimos 20 que guarda el mismo JSON del pulso.
  function pintarHistorial() {
    const d = estado.datos || {};
    const cerradas = d.historial_cerradas || [];
    const cajaC = $('#hist-cerradas');
    if (cajaC) {
      const porN = new Map(((d.tallas && d.tallas.items) || []).map((t) => [Number(t.n), t]));
      cajaC.innerHTML = cerradas.length
        ? cerradas.map((c) => {
            const t = porN.get(Number(c.n));
            const marca = t
              ? '<span class="talla' + (t.excede ? ' alta' : '') + '" title="' + (t.asumida ? 'talla puesta por el workflow, no cuenta para el sobretiempo' : (t.excede ? 'superó la talla esperada' : 'dentro de la talla')) + '">' +
                  'talla ' + esc(t.esperada) + (t.asumida ? ' (asumida)' : '') + ' · ' + nf1.format(t.dias) + ' d · ' + t.commits + ' commits' + (t.excede ? ' ⚠' : '') + '</span>'
              : '';
            return '<div class="hist-fila"><span class="num">#' + esc(String(c.n)) + '</span>' +
              '<span class="titulo">' + esc(c.titulo || c.area || 'sin título público') + '</span>' + marca +
              '<span class="cuando">' + fechaCorta(c.cerrada) + '</span></div>';
          }).join('')
        : '<div class="hist-vacio">todavía no hay tareas cerradas</div>';
    }
    estado.histCerradas = cerradas.length;
    const pulsos = (d.hardware && d.hardware.pulso && d.hardware.pulso.historial) || [];
    pintarPulsos(pulsos);
  }

  // El sello junta las dos listas: las cerradas vienen del resumen y los pulsos
  // del fetch aparte de /pulso.json, asi que se recalcula desde los dos lados.
  function selloHistorial() {
    const sello = $('#hist-sello');
    if (!sello) return;
    const c = estado.histCerradas || 0;
    const p = estado.histPulsos || 0;
    sello.textContent = c + ' cerradas · ' + p + ' pulsos';
  }

  function pintarPulsos(pulsos) {
    const caja = $('#hist-pulsos');
    if (!caja) return;
    estado.histPulsos = pulsos.length;
    selloHistorial();
    if (!pulsos.length) {
      caja.innerHTML = '<div class="hist-vacio">sin pulsos guardados todavía</div>';
      return;
    }
    const hora = (iso) => {
      const f = new Date(iso);
      return isNaN(f) ? '—' : f.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    };
    caja.innerHTML = pulsos.slice().reverse().map((p) => {
      const c = p.disco_c && p.disco_c.total_gb ? nf1.format(p.disco_c.libre_gb) + ' GB' : '—';
      const e = p.disco_e && p.disco_e.total_gb ? nf1.format(p.disco_e.libre_gb) + ' GB' : '—';
      const act = p.activo ? 'leyendo ' + tasa(p.lectura_bps) : 'en reposo';
      return '<div class="hist-fila' + (p.activo ? ' vivo' : '') + '"><span class="num">' + hora(p.recibido || p.ts) + '</span>' +
        '<span class="titulo">' + act + '</span>' +
        '<span class="cuando">C: ' + c + ' · E: ' + e + '</span></div>';
    }).join('');
  }

  // Ultimo resumen guardado en el navegador: se pinta al instante y despues se
  // reemplaza por el fresco. La hora del guardado queda a la vista.
  const CLAVE_LOCAL = 'estado-resumen-v1';
  function leerCache() {
    try {
      const t = localStorage.getItem(CLAVE_LOCAL);
      if (!t) return null;
      const j = JSON.parse(t);
      return j && j.datos ? j : null;
    } catch (e) { return null; }
  }
  function guardarCache(datos) {
    try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify({ guardado: new Date().toISOString(), datos })); } catch (e) { /* sin espacio */ }
  }

  async function cargar(recargar) {
    const sello = $('#sello');
    const cache = recargar ? null : leerCache();
    if (cache) {
      // Primero lo guardado: la pagina queda usable antes de pedir nada.
      pintar(cache.datos);
      sello.textContent = 'guardado ' + fechaCorta(cache.guardado) + ' · actualizando…';
    } else {
      sello.textContent = 'cargando…';
    }
    try {
      const base = window.ESTADO_API || './resumen.json';
      const url = base + (base.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) {
        let detalle = '';
        try { const cuerpo = await r.json(); detalle = cuerpo && cuerpo.error ? ' · ' + cuerpo.error : ''; } catch (e) { detalle = ''; }
        throw new Error('HTTP ' + r.status + detalle);
      }
      const datos = await r.json();
      pintar(datos);
      guardarCache(datos);
      sello.textContent = 'Actualizado ' + fechaCorta(datos.generado || new Date().toISOString());
    } catch (e) {
      if (window.__RESUMEN__) { pintar(window.__RESUMEN__); return; }
      if (cache) { sello.textContent = 'sin conexión · guardado ' + fechaCorta(cache.guardado); return; }
      sello.textContent = 'sin datos';
      document.querySelectorAll('.grafico').forEach((g) => { g.innerHTML = ''; });
      const aviso = document.createElement('div');
      aviso.className = 'aviso';
      aviso.textContent = 'No se pudo leer resumen.json (' + e.message + '). Revisa el Worker estado-api: puede faltarle código, un binding o un secret.';
      const kpis = $('#kpis');
      if (kpis) kpis.replaceChildren(aviso);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#pestanas button').forEach((b) => {
      b.addEventListener('click', () => filtrar(b.dataset.t));
    });
    document.addEventListener('click', (ev) => {
      const objetivo = ev.target.closest('[data-panel]');
      if (objetivo) {
        const tipo = objetivo.getAttribute('data-panel');
        if (tipo) abrirLateral(tipo);
      }
    });
    const cerrar = $('#lateral-cerrar');
    if (cerrar) cerrar.addEventListener('click', cerrarLateral);
    const velo = $('#velo');
    if (velo) velo.addEventListener('click', cerrarLateral);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarLateral(); });
    const cont = $('#kanban');
    if (cont) {
      cont.addEventListener('click', (ev) => {
        const mas = ev.target.closest('[data-mas]');
        const menos = ev.target.closest('[data-menos]');
        if (mas) { COLUMNAS_ABIERTAS.add(mas.getAttribute('data-mas')); if (estado.datos) dibujarKanban(); }
        if (menos) { COLUMNAS_ABIERTAS.delete(menos.getAttribute('data-menos')); if (estado.datos) dibujarKanban(); }
      });
    }
    const plegar = $('#cola-toggle');
    if (plegar) {
      plegar.addEventListener('click', () => {
        const caja = $('#cola-bloque');
        const abierto = plegar.getAttribute('aria-expanded') !== 'false';
        plegar.setAttribute('aria-expanded', String(!abierto));
        if (caja) caja.classList.toggle('plegada', abierto);
      });
    }
    document.querySelectorAll('#kanban-tabs button').forEach((b) => {
      b.addEventListener('click', () => {
        COLUMNA_KANBAN = b.dataset.col;
        if (estado.datos) dibujarKanban();
      });
    });
    $('#recargar').addEventListener('click', () => cargar(true));
    latirPulso();
    setInterval(latirPulso, 10000);
    const skillsToggle = $('#skills-toggle');
    if (skillsToggle) {
      skillsToggle.addEventListener('click', () => {
        const cajaS = $('#skills-bloque');
        const abiertoS = skillsToggle.getAttribute('aria-expanded') !== 'false';
        skillsToggle.setAttribute('aria-expanded', String(!abiertoS));
        if (cajaS) cajaS.classList.toggle('plegada', abiertoS);
        const flS = skillsToggle.querySelector('.flecha');
        if (flS) flS.textContent = abiertoS ? '▸' : '▾';
      });
    }
    const hist = $('#hist-toggle');
    if (hist) {
      hist.addEventListener('click', () => {
        const caja = $('#hist-bloque');
        const abierto = hist.getAttribute('aria-expanded') !== 'false';
        hist.setAttribute('aria-expanded', String(!abierto));
        if (caja) caja.classList.toggle('plegada', abierto);
        const fl = hist.querySelector('.flecha');
        if (fl) fl.textContent = abierto ? '▸' : '▾';
      });
    }
    window.addEventListener('resize', () => {
      Object.values(estado.graficos).forEach((g) => g.resize());
      if (estado.datos) dibujarKanban();
    });
    const pedida = new URLSearchParams(location.search).get('tab');
    if (pedida) estado.tab = pedida;
    cargar(false);
  });
})();
