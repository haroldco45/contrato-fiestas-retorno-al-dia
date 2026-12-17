/* Contrato Fiestas del Retorno al Día — Vibras Positivas HM
   Lee los datos del robot desde raw.githubusercontent.com (respaldo: copia local)
   y consulta SECOP II en vivo cada vez que se abre la app. */
'use strict';

const REPO_RAW = 'https://raw.githubusercontent.com/haroldco45/contrato-fiestas-retorno-al-dia/main/data/';
const APP_URL = 'https://contrato-fiestas-retorno-al-dia.netlify.app/';
const SOCRATA = 'https://www.datos.gov.co/resource/';
const ID_CONTRATO = 'CO1.PCCNTR.10214512';
const PROCESO = 'CO1.BDOS.11222206';
const TZ = 'America/Bogota';

const DEST = [
  { n: 'Alcaldía de Caucasia — alcalde Jhoan Oderis Montes Cortés y supervisor del contrato José Alejandro Payares Ricardo', m: ['contactenos@caucasia-antioquia.gov.co', 'alcaldia@caucasia-antioquia.gov.co'] },
  { n: 'Concejo Municipal de Caucasia', m: ['concejo@caucasia-antioquia.gov.co'] },
  { n: 'Personería Municipal de Caucasia', m: ['personeria@caucasia-antioquia.gov.co'] },
  { n: 'Contraloría General de Antioquia', m: ['atencionalciudadano@cga.gov.co'] },
  { n: 'Procuraduría General de la Nación (Procuraduría Provincial con competencia en Caucasia)', m: ['quejas@procuraduria.gov.co'] },
];
const ALL_MAILS = DEST.flatMap(d => d.m);
const ASUNTO = 'Derecho de petición — Control ciudadano al contrato CPS-463-2026 (Fiestas del Retorno 2026, $1.047.391.920)';

/* ---------- idioma ---------- */
let LANG = (() => { try { return localStorage.getItem('lang') || 'es'; } catch { return 'es'; } })();
const I18N = {
  en: {
    brand: 'Contract Watch', refresh: 'Refresh',
    nav_hoy: 'Today', nav_plata: 'The money', nav_contrato: 'Contract', nav_hist: 'Year by year', nav_contratista: 'Contractor', nav_preg: 'Questions', nav_pet: 'Petition', nav_docs: 'Documents', nav_news: 'News',
    hero_kicker: 'Citizen oversight · Caucasia, Antioquia', hero_h1a: 'Where did the money for the', hero_h1b: '2026 Homecoming Festival go?',
    hero_sub: 'Contract <b>CPS-463-2026</b> · Caucasia City Hall with <b>Corporación de Medios de Antioquia</b> · <b>direct award</b>, no other bidders.',
    cta_pet: 'Demand answers now', cta_plata: 'See where the money came from',
    hoy_h: 'Today in the contract', live_wait: 'Checking SECOP live…', cambios_h: 'Latest events',
    plata_eye: 'Budget certificate CDP 01410 · November 12, 2026', plata_h: 'Where the money came from',
    plata_lead: 'The budget certificate shows that <b>58% of the contract was charged to the entrepreneurship budget</b>, whose goal is drafting business plans, not to the culture budget.',
    gasto_h: 'And what was it spent on?', ficha_eye: 'Official record in SECOP II', ficha_h: 'The contract, point by point', evento_h: 'What was on stage',
    hist_eye: 'SECOP II · Homecoming Festival contracts', hist_h: 'Year by year: more money, always direct award',
    hist_lead: 'Every festival contract found was a direct award, each year to a different contractor.',
    cont_h: 'Who is Corporación de Medios de Antioquia?',
    preg_h: 'The questions City Hall must answer', preg_lead: 'None of this proves a crime. These are doubts raised by public documents, and documents can resolve them.',
    pet_eye: 'Citizen oversight template · Law 1755 of 2015', pet_h: 'Right of petition: one letter, to every agency',
    pet_lead: 'Fill in your details, review the letter and send it at once to City Hall, the Council, the Ombudsman, the Antioquia Comptroller and the Inspector General. They have 10 business days to hand over the documents.',
    f_nombre: 'Full name', f_cc: 'ID number (cédula)', f_ciudad: 'Town where you live', f_dir: 'Address (optional)', f_mail: 'Email for the reply', f_tel: 'Mobile (optional)', f_dest: 'Addressed to:',
    b_send: 'Send to every agency', b_gmail: 'Open in Gmail', b_copy: 'Copy letter', b_print: 'Print or save as PDF', b_wa_pet: 'Invite others on WhatsApp',
    f_tips: 'Keep the filing number they send back. If they do not answer in time, you can insist or file a tutela. The letter stays in Spanish because that is how it is filed in Colombia.',
    docs_h: 'Documents City Hall uploaded to SECOP', docs_lead: 'Open them yourself. SECOP may ask you to tick "I am not a robot".', docs_btn: 'See the full process on SECOP II',
    news_h: 'News', news_lead: 'The robot looks for new stories every 30 minutes.',
    share_h: 'Public money belongs to everyone. Share it.', b_wa: 'Share on WhatsApp', b_share: 'Share link',
    foot_disc: 'Data from SECOP II (Colombia Compra Eficiente open data) and public process documents. This app accuses no one: it asks questions and helps citizens exercise oversight. If SECOP changes, the app shows it.',
  },
};
const ES = {};
const t = k => (LANG === 'en' && I18N.en[k]) || ES[k] || k;
const L = (es, en) => LANG === 'en' ? en : es;

function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => { const k = el.dataset.i18n; if (!(k in ES)) ES[k] = el.textContent; el.textContent = t(k); });
  document.querySelectorAll('[data-i18n-html]').forEach(el => { const k = el.dataset.i18nHtml; if (!(k in ES)) ES[k] = el.innerHTML; el.innerHTML = t(k); });
  $('#btn-lang').textContent = LANG === 'en' ? 'ES' : 'EN';
}

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pesos = v => '$' + Math.round(+v || 0).toLocaleString('es-CO');
const millones = v => L('$' + (Math.round(v / 1e6)).toLocaleString('es-CO') + ' millones', '$' + (Math.round(v / 1e6)).toLocaleString('es-CO') + ' million COP');
const hoyBog = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const fechaLarga = (d, opt = {}) => new Intl.DateTimeFormat(LANG === 'en' ? 'en-US' : 'es-CO', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric', ...opt }).format(new Date(d));
const horaBog = d => new Intl.DateTimeFormat(LANG === 'en' ? 'en-US' : 'es-CO', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(d));
const diasEntre = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
function toast(m) { const el = $('#toast'); el.textContent = m; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2200); }

async function getJSON(name) {
  const bust = '?t=' + Date.now();
  try {
    const r = await fetch(REPO_RAW + name + '.json' + bust, { cache: 'no-store' });
    if (!r.ok) throw 0;
    return await r.json();
  } catch {
    const r = await fetch('data/' + name + '.json' + bust, { cache: 'no-store' });
    return r.json();
  }
}

/* ---------- estado ---------- */
const S = { contrato: null, documentos: null, historial: null, contratista: null, desglose: null, noticias: null, cambios: null, estado: null, vivo: null };

async function cargar() {
  const btn = $('#btn-refresh'); btn.classList.add('spin');
  const nombres = ['contrato', 'documentos', 'historial', 'contratista', 'desglose', 'noticias', 'cambios', 'estado'];
  const res = await Promise.allSettled(nombres.map(getJSON));
  res.forEach((r, i) => { if (r.status === 'fulfilled') S[nombres[i]] = r.value; });
  renderTodo();
  await enVivo();
  btn.classList.remove('spin');
}

/* Búsqueda en vivo en SECOP II (datos abiertos) al abrir */
async function enVivo() {
  const live = $('#live-status');
  live.className = 'live';
  live.innerHTML = `<span class="dot"></span><span>${L('Consultando SECOP en vivo…', 'Checking SECOP live…')}</span>`;
  try {
    const [cr, dr] = await Promise.all([
      fetch(`${SOCRATA}jbjy-vk9h.json?id_contrato=${ID_CONTRATO}`).then(r => r.json()),
      fetch(`${SOCRATA}dmgg-8hin.json?proceso=${PROCESO}&$select=count(*)`).then(r => r.json()),
    ]);
    const c = cr[0];
    if (!c) throw new Error('sin datos');
    S.vivo = {
      estado: c.estado_contrato, valor: +c.valor_del_contrato, pagado: +c.valor_pagado, facturado: +c.valor_facturado,
      dias_adicionados: +c.dias_adicionados, liquidacion: c.liquidaci_n, fin: c.fecha_de_fin_del_contrato,
      docs: +(dr[0]?.count || dr[0]?.count_1 || 0), hora: new Date().toISOString(),
    };
    live.className = 'live ok';
    live.innerHTML = `<span class="dot"></span><span>${L('SECOP en vivo, verificado a las ', 'SECOP live, checked at ')}${horaBog(S.vivo.hora)}</span>`;
    renderHero(); renderHoy(); renderFicha();
  } catch (e) {
    live.className = 'live err';
    live.innerHTML = `<span class="dot"></span><span>${L('No se pudo consultar SECOP en vivo. Se muestran los datos del robot.', 'Could not reach SECOP live. Showing robot data.')}</span>`;
  }
}

const dato = k => {
  const v = S.vivo || {}, c = S.contrato || {};
  const map = { estado: [v.estado, c.estado], pagado: [v.pagado, c.valor_pagado], facturado: [v.facturado, c.valor_facturado], valor: [v.valor, c.valor], dias: [v.dias_adicionados, c.dias_adicionados], liq: [v.liquidacion, c.liquidacion], fin: [v.fin, c.fin] };
  const [a, b] = map[k]; return a ?? b;
};

/* ---------- render ---------- */
function renderTodo() {
  renderHero(); renderHoy(); renderPlata(); renderFicha(); renderHist(); renderContratista(); renderPreguntas(); renderDest(); renderCarta(); renderDocs(); renderNews(); renderTicker();
  const up = S.estado?.actualizado || S.contrato?.actualizado;
  if (up) $('#foot-upd').textContent = L('Datos del robot actualizados: ', 'Robot data updated: ') + fechaLarga(up) + ', ' + horaBog(up);
  observar();
}

let contado = false;
function renderHero() {
  const valor = dato('valor') || 1047391920;
  if (!contado) { contado = true; contar($('#money-counter'), valor); } else $('#money-counter').textContent = pesos(valor);
  $('#pill-estado').textContent = L('SECOP: ', 'SECOP: ') + (traducirEstado(dato('estado')) || '—');
  $('#pill-pagado').textContent = L('Pagado según SECOP: ', 'Paid per SECOP: ') + pesos(dato('pagado'));
  const fin = String(dato('fin') || '2026-12-09').slice(0, 10);
  const d = diasEntre(fin, hoyBog());
  $('#pill-vencido').textContent = d > 0 ? L(`Plazo vencido hace ${d} días`, `Deadline passed ${d} days ago`) : L(`Faltan ${-d} días de plazo`, `${-d} days left`);
}
function traducirEstado(e) {
  if (!e || LANG !== 'en') return e;
  return ({ 'En ejecución': 'In progress', 'Cerrado': 'Closed', 'Terminado': 'Finished', 'Modificado': 'Modified', 'Liquidado': 'Settled', 'Activo': 'Active' })[e] || e;
}
function contar(el, fin) {
  const t0 = performance.now(), dur = 2200;
  const step = now => { const p = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - p, 3); el.textContent = pesos(fin * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

function renderHoy() {
  const hoy = hoyBog();
  $('#hoy-fecha').textContent = L('Hoy, ', 'Today, ') + fechaLarga(Date.now(), { weekday: 'long' });
  const fin = String(dato('fin') || '2026-12-09').slice(0, 10);
  const dVenc = diasEntre(fin, hoy);
  const dFiesta = diasEntre('2026-11-29', hoy);
  const pagado = +dato('pagado') || 0;
  const noticiasHoy = (S.noticias?.items || []).filter(n => n.fecha === hoy).length;
  const cambiosHoy = (S.cambios?.items || []).filter(x => String(x.fecha).slice(0, 10) === hoy).length;
  const docs = S.vivo?.docs || (S.documentos?.items || []).length;
  const stats = [
    { n: traducirEstado(dato('estado')) || '—', l: L('Estado en SECOP', 'Status in SECOP'), s: dato('liq') === 'Si' ? L('Ya aparece liquidado', 'Already settled') : L('Sin liquidación registrada', 'No settlement recorded'), c: 'var(--orange)' },
    { n: dVenc > 0 ? dVenc : 0, l: L('días desde que venció el plazo', 'days since the deadline'), s: L('El contrato terminaba el ', 'The contract ended on ') + fechaLarga(fin + 'T12:00:00-05:00'), c: 'var(--pink)' },
    { n: pesos(pagado), l: L('pagado según SECOP', 'paid per SECOP'), s: pagado ? Math.round(pagado / (dato('valor') || 1) * 100) + L('% del contrato', '% of the contract') : L('Aún no hay pagos reportados', 'No payments reported yet'), c: 'var(--green)' },
    { n: dFiesta > 0 ? dFiesta : 0, l: L('días desde que acabaron las fiestas', 'days since the festival ended'), s: L('Sin desglose público del gasto', 'No public spending breakdown'), c: 'var(--cyan)' },
    { n: docs, l: L('documentos cargados en SECOP', 'documents uploaded to SECOP'), s: L('Ninguno es un informe de supervisión', 'None is a supervision report'), c: 'var(--yellow)' },
    { n: noticiasHoy + cambiosHoy, l: L('novedades hoy', 'updates today'), s: `${noticiasHoy} ${L('noticias', 'news')} · ${cambiosHoy} ${L('cambios del robot', 'robot changes')}`, c: 'var(--green)' },
  ];
  $('#hoy-grid').innerHTML = stats.map(x => `<div class="stat reveal" style="--c:${x.c}"><div class="n">${esc(x.n)}</div><div class="l">${esc(x.l)}</div><div class="s">${esc(x.s)}</div></div>`).join('');
  const items = S.cambios?.items || [];
  const ver = renderHoy.todos ? items : items.slice(0, 6);
  $('#cambios').innerHTML = ver.map(x => `<li><time>${esc(fechaLarga(x.fecha))} · ${esc(horaBog(x.fecha))}</time>${esc(x.texto)}</li>`).join('') +
    (items.length > 6 && !renderHoy.todos ? `<li><button class="timeline-more" id="ver-mas">${L('Ver todo', 'See all')} (${items.length})</button></li>` : '');
  const vm = $('#ver-mas'); if (vm) vm.onclick = () => { renderHoy.todos = true; renderHoy(); };
  const est = S.estado;
  if (est) $('#robot-info').textContent = L('El robot revisa SECOP y la prensa cada 30 minutos. Última revisión: ', 'The robot checks SECOP and the press every 30 minutes. Last check: ') + fechaLarga(est.actualizado) + ', ' + horaBog(est.actualizado) + '.';
  observar();
}

function renderPlata() {
  const f = S.desglose?.fuentes; if (!f) return;
  const total = f.items.reduce((a, b) => a + b.valor, 0);
  const col = ['var(--pink)', 'var(--cyan)', 'var(--green)'];
  $('#stack').innerHTML = f.items.map((x, i) => `<div data-w="${(x.valor / total * 100).toFixed(1)}" style="background:${col[i]}" title="${esc(x.meta)}">${Math.round(x.valor / total * 100)}%</div>`).join('');
  setTimeout(() => document.querySelectorAll('#stack div').forEach(d => d.style.width = d.dataset.w + '%'), 200);
  $('#fuentes').innerHTML = f.items.map((x, i) => `
    <div class="fuente reveal" style="--c:${col[i]}">
      <span class="p">${Math.round(x.valor / total * 100)}% · ${esc(x.grupo === 'Emprendimiento' ? L('Emprendimiento', 'Entrepreneurship') : L('Cultura', 'Culture'))}</span>
      <div class="v">${pesos(x.valor)}</div>
      <dl>
        <dt>${L('Meta que debía cumplir esa plata', 'Goal this money was meant for')}</dt><dd class="meta">${esc(x.meta)}</dd>
        <dt>${L('Producto', 'Product')}</dt><dd>${esc(x.producto)}</dd>
        <dt>${L('Proyecto', 'Project')}</dt><dd>${esc(x.proyecto)}</dd>
        <dt>${L('De dónde sale', 'Funding source')}</dt><dd>${esc(x.fuente)}</dd>
      </dl>
    </div>`).join('');
  const d = S.desglose;
  if (d.items && d.items.length) {
    const tot = d.items.reduce((a, b) => a + (+b.valor || 0), 0);
    $('#desglose').innerHTML = `<table class="tbl"><tbody>${d.items.map(i => `<tr><td>${esc(i.concepto)}</td><td class="num">${pesos(i.valor)}</td><td class="num">${(i.valor / tot * 100).toFixed(1)}%</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="num">${pesos(tot)}</td><td></td></tr></tbody></table><p class="small">${esc(d.fuente_desglose || '')}</p>`;
  } else {
    $('#desglose').innerHTML = `<div class="mini" style="margin-bottom:14px"><div class="small">${L('Lista de precios del proceso en SECOP II', 'Price list of the SECOP II process')}</div><table class="tbl"><tbody><tr><td>${L('Ítems', 'Items')}</td><td class="num">1</td></tr><tr><td>${L('Cantidad', 'Quantity')}</td><td class="num">1 UN</td></tr><tr><td>${L('Precio unitario', 'Unit price')}</td><td class="num">${pesos(1047391920)}</td></tr></tbody></table><p class="small">${L('Todo el contrato se registró como una sola unidad: no hay precios por artista, sonido, tarima ni logística.', 'The whole contract was recorded as a single unit: no prices per artist, sound, stage or logistics.')}</p></div><p>${L('<b>La Alcaldía no ha publicado en los datos abiertos de SECOP cuánto se pagó a cada artista, ni cuánto costaron el sonido, las tarimas, la logística o la ganancia del contratista.</b> Los estudios previos están en SECOP y se están revisando. Mientras tanto, el derecho de petición de esta app exige ese detalle ítem por ítem.', '<b>City Hall has not published in SECOP open data how much each artist was paid, or what sound, stages, logistics or the contractor\'s profit cost.</b> The preliminary studies are in SECOP and under review. Meanwhile, this app\'s petition demands that detail line by line.')}</p>`;
  }
  const v = dato('valor') || total;
  $('#mini-math').innerHTML = [
    { n: pesos(v / 3), l: L('por cada una de las 3 noches', 'per night (3 nights)') },
    { n: pesos(v / 13), l: L('en promedio por artista anunciado (13 nombres, sin contar locales)', 'average per announced act (13 names, excluding locals)') },
    { n: pesos(v / 15), l: L('por cada día de plazo del contrato (15 días)', 'per contract day (15 days)') },
  ].map(x => `<div class="mini reveal"><div class="n">${x.n}</div><div class="small">${x.l}</div></div>`).join('') +
    `<p class="small" style="grid-column:1/-1">${L('Son divisiones simples del valor total, solo para dimensionar. No son el costo real de cada cosa.', 'Simple divisions of the total, for scale only. Not the real cost of each item.')}</p>`;
}

function renderFicha() {
  const c = S.contrato; if (!c) return;
  const filas = [
    [L('Entidad', 'Agency'), `${c.entidad} · NIT ${c.nit_entidad}`],
    [L('Contratista', 'Contractor'), `${c.contratista} · NIT ${c.nit_contratista}`],
    [L('Representante legal', 'Legal representative'), c.representante],
    [L('Valor', 'Value'), pesos(dato('valor'))],
    [L('Modalidad', 'Award method'), `${c.modalidad} — ${c.justificacion}`, true],
    [L('Proveedores invitados / ofertas', 'Invited suppliers / bids'), `${c.proveedores_invitados} / ${c.ofertas_recibidas}`, true],
    [L('Publicado y firmado', 'Published and signed'), L('23 de noviembre de 2026, con 10 minutos de diferencia', 'November 23, 2026, 10 minutes apart')],
    [L('Plazo', 'Term'), `${fechaLarga(c.inicio + '-05:00')} → ${fechaLarga(String(dato('fin')).slice(0, 19) + '-05:00')} (${c.duracion})`],
    [L('Estado en SECOP', 'SECOP status'), traducirEstado(dato('estado')), true],
    [L('Facturado / pagado', 'Invoiced / paid'), `${pesos(dato('facturado'))} / ${pesos(dato('pagado'))}`],
    [L('Días adicionados', 'Days added'), dato('dias')],
    [L('Ordenador del gasto', 'Spending authority'), c.ordenador_gasto],
    [L('Supervisor', 'Supervisor'), c.supervisor],
    [L('Presupuesto', 'Budget'), `${c.cdp} · ${L('recursos propios del municipio', 'municipal own funds')}`],
    [L('Proceso SECOP', 'SECOP process'), `${c.proceso} · ${L('contrato', 'contract')} ${c.id_contrato}`],
    [L('Objeto', 'Purpose'), c.objeto, false, true],
  ];
  $('#ficha').innerHTML = filas.map(([k, v, alerta, wide]) => `<div class="${alerta ? 'alert' : ''} ${wide ? 'wide' : ''}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const ev = c.evento;
  $('#evento-txt').textContent = L(`${ev.fechas}. ${ev.lugares.join(' y ')}. Según el afiche oficial y la prensa local, estos fueron los artistas anunciados:`, `November 27–29, 2026. Parque de La Ceiba and the softball stadium. According to the official poster and local press, these acts were announced:`);
  $('#artistas').innerHTML = ev.artistas.map(a => `<span>${esc(a)}</span>`).join('');
}

function renderHist() {
  const h = S.historial; if (!h) return;
  const max = Math.max(...h.items.map(i => i.valor));
  $('#bars').innerHTML = h.items.map(i => `
    <div class="bar reveal ${i.anio === 2026 ? 'now' : ''}">
      <div class="y">${i.anio}</div>
      <div class="track"><div class="fill" data-w="${(i.valor / max * 100).toFixed(1)}">${millones(i.valor)}</div></div>
      <div class="who">${esc(i.contratista)} · ${esc(i.ref)} · ${esc(i.modalidad)}</div>
    </div>`).join('');
  const r = h.relacionados?.[0];
  $('#hist-rel').innerHTML = L(`No encontramos en SECOP un contrato de 2022 con estas palabras. Además, para la temporada decembrina de 2026 la Alcaldía firmó el <b>${esc(r?.ref)}</b> con ${esc(r?.contratista)} por <b>${pesos(r?.valor)}</b> (${esc(r?.objeto)})`, `We found no 2022 contract with these keywords in SECOP. City Hall also signed <b>${esc(r?.ref)}</b> with ${esc(r?.contratista)} for <b>${pesos(r?.valor)}</b> for the 2026 holiday season (security and coexistence logistics).`);
}

function renderContratista() {
  const c = S.contratista; if (!c) return;
  const tot = c.items.reduce((a, b) => a + b.valor, 0);
  $('#cont-lead').innerHTML = L(`En SECOP II aparece con <b>${c.items.length} contratos, todos con la Alcaldía de Caucasia y todos por contratación directa</b>, desde marzo de 2024. Suman <b>${pesos(tot)}</b>. En SECOP II no aparece con contratos de ninguna otra entidad.`, `SECOP II lists <b>${c.items.length} contracts, all with Caucasia City Hall and all direct awards</b>, since March 2024, totaling <b>${pesos(tot)}</b>. SECOP II shows no contracts with any other agency.`);
  $('#cont-list').innerHTML = c.items.map(i => `<div class="row reveal ${i.ref === 'CPS-463-2026' ? 'me' : ''}"><div class="ref">${esc(i.ref)}<div class="d">${esc(fechaLarga(i.firma + 'T12:00:00-05:00'))}</div></div><div>${esc(i.objeto)}</div><div class="v">${millones(i.valor)}</div></div>`).join('');
}

function renderPreguntas() {
  const q = [
    [L('¿Por qué la plata de emprendimiento pagó conciertos?', 'Why did entrepreneurship money pay for concerts?'), L('$611.974.659 salieron de un proyecto cuya meta es "planes de negocio formulados". ¿Cuántos planes de negocio salieron de las fiestas?', '$611,974,659 came from a project whose goal is "business plans drafted". How many business plans came out of the festival?')],
    [L('¿Cuánto se le pagó a cada artista?', 'How much did each artist get?'), L('En SECOP todo el contrato es un solo ítem: 1 unidad por $1.047 millones. ¿Cuánto fue para artistas, sonido, tarimas, logística y ganancia del contratista?', 'The contract is worth $1,047 million with no public breakdown: artists, sound, stages, logistics, contractor profit?')],
    [L('¿Por qué a dedo?', 'Why a direct award?'), L('Se usó la causal de "servicios profesionales y apoyo a la gestión" para un evento de más de mil millones, sin invitar a nadie más. ¿Qué cotizaciones se pidieron?', 'The "professional services" exception was used for a billion-peso event, with no other bidders. Which quotes were requested?')],
    [L('¿Por qué sigue "en ejecución"?', 'Why is it still "in progress"?'), L('El plazo venció el 9 de diciembre. SECOP no muestra informe de supervisión, recibo a satisfacción, facturas ni liquidación.', 'The term ended on December 9. SECOP shows no supervision report, acceptance, invoices or settlement.')],
    [L('¿Por qué un contratista distinto cada año?', 'Why a different contractor every year?'), L('Marcactiva (2021), Cyan Eventos (2023), Suministros ST (2024), Escuela para la Familia (2025) y Medios de Antioquia (2026). El valor pasó de $385 a $1.047 millones.', 'Five contractors in five editions; the value went from $385 to $1,047 million.')],
    [L('¿Qué experiencia tenía el contratista?', 'What experience did the contractor have?'), L('La Corporación de Medios de Antioquia solo aparece en SECOP con contratos de la Alcaldía de Caucasia: campañas, comunicaciones, ExpoCaucasia y ahora las fiestas.', 'Its only public contracts are with Caucasia City Hall: campaigns, communications, ExpoCaucasia and now the festival.')],
    [L('¿Quién se quedó con lo que se recaudó?', 'Who kept the event revenue?'), L('Patrocinios, permisos a casetas y vendedores, venta de licor: ¿quién los cobró y a dónde fue esa plata?', 'Sponsorships, stall permits, liquor sales: who collected them and where did that money go?')],
    [L('¿Cuánto costó toda la temporada?', 'What did the whole season cost?'), L('Además, el CPS-457-2026 por $298.999.990 para logística de convivencia en diciembre. ¿Cuánto suman todos los contratos de las fiestas?', 'Plus CPS-457-2026 for $298,999,990 in December coexistence logistics. What is the total?')],
  ];
  $('#q-grid').innerHTML = q.map(([h, p], i) => `<div class="q reveal"><div class="k">${String(i + 1).padStart(2, '0')}</div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('');
}

function renderDest() {
  $('#dest-list').innerHTML = DEST.map(d => `<li><b>${esc(d.n)}</b><br><span>${esc(d.m.join(' · '))}</span></li>`).join('');
}

/* ---------- carta ---------- */
function datosForm() {
  const f = new FormData($('#pet-form'));
  const g = (k, ph) => (f.get(k) || '').trim() || ph;
  return { nombre: g('nombre', '______________________________'), cc: g('cc', '______________'), ciudad: g('ciudad', '______________'), dir: (f.get('dir') || '').trim(), correo: g('correo', '______________________'), tel: (f.get('tel') || '').trim() };
}
function cartaTexto() {
  const d = datosForm();
  const fecha = new Intl.DateTimeFormat('es-CO', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const est = dato('estado') || 'En ejecución';
  const pag = pesos(dato('pagado'));
  return `${d.ciudad}, ${fecha}

Señores
ALCALDÍA MUNICIPAL DE CAUCASIA
Dr. Jhoan Oderis Montes Cortés, alcalde y ordenador del gasto
Sr. José Alejandro Payares Ricardo, supervisor del contrato CPS-463-2026
contactenos@caucasia-antioquia.gov.co · alcaldia@caucasia-antioquia.gov.co

HONORABLE CONCEJO MUNICIPAL DE CAUCASIA
concejo@caucasia-antioquia.gov.co

PERSONERÍA MUNICIPAL DE CAUCASIA
personeria@caucasia-antioquia.gov.co

CONTRALORÍA GENERAL DE ANTIOQUIA
atencionalciudadano@cga.gov.co

PROCURADURÍA GENERAL DE LA NACIÓN — Procuraduría Provincial con competencia en Caucasia
quejas@procuraduria.gov.co

Asunto: ${ASUNTO}

Yo, ${d.nombre}, identificado(a) con cédula de ciudadanía n.° ${d.cc}, residente en ${d.ciudad}, en ejercicio del derecho fundamental de petición (artículo 23 de la Constitución Política) y de lo dispuesto en la Ley 1755 de 2015, la Ley 1712 de 2014 (transparencia y acceso a la información pública), la Ley 850 de 2003 (veedurías ciudadanas) y la Ley 1757 de 2015 (participación y control social), presento esta petición con base en los siguientes:

HECHOS

1. El 23 de noviembre de 2026 la Alcaldía de Caucasia firmó el contrato CPS-463-2026 (SECOP II: proceso CO1.BDOS.11222206, contrato CO1.PCCNTR.10214512) con la Corporación de Medios de Antioquia, NIT 901.002.135, por $1.047.391.920, para el apoyo logístico, artístico, musical y cultural de las jornadas de bienvenida a la temporada decembrina (Fiestas del Retorno) del 27, 28 y 29 de noviembre de 2026.

2. Según SECOP II, el contrato se celebró por contratación directa con la causal "servicios profesionales y apoyo a la gestión", sin proveedores invitados ni ofertas de otros interesados. El proceso se publicó y el contrato se firmó el mismo día, con diez minutos de diferencia.

3. El Certificado de Disponibilidad Presupuestal CDP 01410 del 12 de noviembre de 2026 respalda el contrato así: $611.974.659 del rubro de servicios de gestión de desarrollo empresarial, proyecto "Fortalecimiento al sector del emprendimiento del municipio de Caucasia", producto "Servicio de asistencia técnica para la generación y formalización de empresa", indicador "Planes de negocio formulados", con recursos del impuesto de transporte por oleoductos y gasoductos; $300.000.000 de ingresos corrientes de libre destinación, producto "Servicio de asistencia técnica en procesos de comunicación cultural", indicador "Personas asistidas técnicamente"; y $135.417.261 de la estampilla Pro Cultura, indicador "Eventos de promoción de actividades culturales realizados".

4. El plazo del contrato era de 15 días, del 24 de noviembre al 9 de diciembre de 2026. A la fecha de esta petición, SECOP II lo reporta en estado "${est}", con ${pag} pagados y sin liquidación.

5. En SECOP II, la lista de precios del proceso tiene un solo ítem: una (1) unidad por $1.047.391.920, sin desglose entre artistas, sonido, tarimas, logística y demás conceptos. El CDP 01410 aparece en la plataforma con estado "No se ha iniciado".

6. Los contratos de las Fiestas del Retorno encontrados en SECOP II para años anteriores también se celebraron por contratación directa, cada año con un contratista distinto: $385.000.000 en 2021, $700.000.000 en 2023, $1.000.000.000 en 2024 y $1.000.000.000 en 2025.

PETICIONES

A la Alcaldía de Caucasia y al supervisor del contrato, solicito:

1. Copia completa del expediente contractual: estudios y documentos previos, análisis del sector, estudio de mercado con las cotizaciones recibidas (indicando de quién es cada una), acto administrativo de justificación de la contratación directa, propuesta del contratista con su presupuesto detallado, contrato, pólizas, acta de inicio y modificaciones, si las hay.

2. El desglose detallado, ítem por ítem, de los $1.047.391.920: el valor pagado a cada artista y agrupación; sonido, luces, pantallas y tarimas; logística, seguridad, sanidad, transporte, alimentación y hospedaje; publicidad; y los costos de administración, imprevistos y utilidad del contratista.

3. Copia de los contratos o acuerdos que el contratista celebró con los artistas y con los proveedores que subcontrató, con las facturas que soportan cada pago.

4. Los informes de supervisión, el acta de recibo a satisfacción y las evidencias de lo ejecutado (registros fotográficos, listados y cifras de asistencia), y la explicación de por qué el contrato sigue reportado como "${est}" después de vencido su plazo.

5. Las cuentas de cobro, facturas, órdenes de pago y comprobantes de egreso emitidos hasta la fecha, con el valor efectivamente pagado y la fecha de cada pago.

6. La explicación de cómo este contrato cumple el producto y el indicador de cada rubro del CDP 01410; en particular, cuántos planes de negocio se formularon con los $611.974.659 del proyecto de emprendimiento, y cuántas personas recibieron asistencia técnica en comunicación cultural con los $300.000.000, con los soportes correspondientes.

7. La justificación jurídica y técnica para usar la causal de "servicios profesionales y apoyo a la gestión" en un contrato de más de mil millones de pesos, y los documentos que acreditan la idoneidad y la experiencia de la Corporación de Medios de Antioquia en eventos de esta magnitud.

8. La relación de todos los ingresos asociados a las fiestas (patrocinios, permisos a casetas y vendedores, venta de licor u otros), quién los recaudó y en qué se invirtieron.

9. La relación de todos los contratos firmados para la temporada decembrina y las Fiestas del Retorno 2026 (incluido el CPS-457-2026), con el valor total.

Al Honorable Concejo Municipal de Caucasia, solicito que, en ejercicio del control político, cite al alcalde y al supervisor del contrato para que expliquen públicamente la ejecución de este contrato y el uso de los rubros del CDP 01410, y que me informe la fecha de esa sesión.

A la Personería Municipal de Caucasia, solicito que ejerza vigilancia sobre la ejecución, los pagos y la liquidación de este contrato, conforme a sus funciones de Ministerio Público, y que me informe las actuaciones que adelante.

A la Contraloría General de Antioquia, solicito que incluya el contrato CPS-463-2026 y el CDP 01410 en sus actuaciones de control fiscal, y que me informe el número de radicado y el trámite que le dé a esta solicitud.

A la Procuraduría General de la Nación, solicito que ejerza vigilancia preventiva sobre la contratación directa y la ejecución de este contrato, y que me informe el trámite que le dé.

Pido que los documentos se entreguen en copia digital y sin costo al correo indicado abajo, dentro del plazo de diez (10) días hábiles que fija el artículo 14 de la Ley 1755 de 2015 para las peticiones de documentos e información. Si alguna entidad no es competente para algún punto, le pido remitirlo a la entidad competente e informarme, como lo ordena el artículo 21 de la misma ley.

NOTIFICACIONES
Correo electrónico: ${d.correo}${d.tel ? '\nCelular: ' + d.tel : ''}${d.dir ? '\nDirección: ' + d.dir : ''}

Atentamente,


${d.nombre}
C.C. ${d.cc}`;
}
function renderCarta() {
  const txt = cartaTexto();
  const html = esc(txt)
    .replace(/_{6,}/g, m => `<mark>${m}</mark>`)
    .split(/\n\n+/).map(p => /^(HECHOS|PETICIONES|NOTIFICACIONES)$/.test(p.trim()) ? `<h4>${p}</h4>` : `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  $('#carta').innerHTML = html;
}
function validar() {
  const f = $('#pet-form');
  if (!f.reportValidity()) { toast(L('Llene nombre, cédula y correo', 'Fill in name, ID and email')); return false; }
  return true;
}
function enviarMail() {
  if (!validar()) return;
  const url = `mailto:${ALL_MAILS.join(',')}?subject=${encodeURIComponent(ASUNTO)}&body=${encodeURIComponent(cartaTexto())}`;
  location.href = url;
  toast(L('Se abrió su correo con las 6 direcciones. Revise y envíe.', 'Your email app opened with all 6 addresses. Review and send.'));
}
function enviarGmail() {
  if (!validar()) return;
  const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(ALL_MAILS.join(','))}&su=${encodeURIComponent(ASUNTO)}&body=${encodeURIComponent(cartaTexto())}`;
  window.open(url, '_blank', 'noopener');
}
async function copiar(txt, msg) {
  try { await navigator.clipboard.writeText(txt); toast(msg); }
  catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast(msg); }
}

/* ---------- documentos y noticias ---------- */
function renderDocs() {
  const d = S.documentos; if (!d) return;
  const clave = /ESTUDIOS PREVIOS|FIESTAS DEL RETORNO|CONTRATO\.pdf|CDP/i;
  $('#docs').innerHTML = d.items.map(x => `<a class="doc ${clave.test(x.nombre) ? 'key' : ''}" href="${esc(x.url)}" target="_blank" rel="noopener"><span class="nm">${esc(x.nombre)}</span><span class="mt">${esc(x.fecha)}<br>${(x.bytes / 1048576).toFixed(1)} MB</span></a>`).join('');
  $('#secop-link').href = S.contrato?.url_secop || 'https://community.secop.gov.co/';
}
function renderNews() {
  const n = S.noticias; if (!n) return;
  const fotos = ['img/escenario.jpg', 'img/noche.jpg', 'img/artistas.jpg', 'img/afiche.jpg'];
  const hoy = hoyBog();
  $('#news').innerHTML = n.items.slice(0, 18).map((x, i) => `
    <a class="nw reveal" href="${esc(x.url)}" target="_blank" rel="noopener">
      <div class="ph" style="background-image:url('${fotos[i % fotos.length]}');background-position:center ${20 + (i * 17) % 60}%"></div>
      <div class="tx"><span class="src">${esc(x.fuente || L('Prensa', 'Press'))} · ${esc(x.fecha ? fechaLarga(x.fecha + 'T12:00:00-05:00') : '')}</span>${diasEntre(x.fecha || '2000-01-01', hoy) <= 2 ? `<span class="new">${L('NUEVA', 'NEW')}</span>` : ''}<h3>${esc(x.titulo)}</h3></div>
    </a>`).join('');
}
function renderTicker() {
  const v = dato('valor') || 1047391920;
  const frases = [
    L(`${pesos(v)} por contratación directa`, `${pesos(v)} by direct award`),
    L('0 proveedores invitados · 0 ofertas', '0 invited suppliers · 0 bids'),
    L('$611.974.659 salieron del presupuesto de emprendimiento', '$611,974,659 came from the entrepreneurship budget'),
    L(`Pagado según SECOP: ${pesos(dato('pagado'))}`, `Paid per SECOP: ${pesos(dato('pagado'))}`),
    L('2021: $385 millones · 2026: $1.047 millones', '2021: $385 million · 2026: $1,047 million'),
    L('Exija cuentas: derecho de petición en esta app', 'Demand answers: petition in this app'),
  ];
  const html = frases.map(f => `<span>${esc(f)}</span>`).join('');
  $('#ticker').innerHTML = html + html;
}

/* ---------- animaciones y navegación ---------- */
let io;
function observar() {
  io = io || new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      e.target.querySelectorAll('.fill').forEach(f => f.style.width = f.dataset.w + '%');
      io.unobserve(e.target);
    }
  }), { threshold: .15 });
  document.querySelectorAll('.reveal:not(.in)').forEach(el => io.observe(el));
}
function navActiva() {
  const links = [...document.querySelectorAll('#tabs a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href')));
  const ob = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id)); const a = links.find(l => l.classList.contains('on')); a && a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => s && ob.observe(s));
}

/* ---------- arranque ---------- */
document.addEventListener('DOMContentLoaded', () => {
  applyLang();
  $('#btn-lang').onclick = () => { LANG = LANG === 'es' ? 'en' : 'es'; try { localStorage.setItem('lang', LANG); } catch { } applyLang(); renderTodo(); if (S.vivo) enVivo(); };
  $('#btn-refresh').onclick = () => { toast(L('Actualizando…', 'Refreshing…')); cargar(); };
  $('#pet-form').addEventListener('input', renderCarta);
  $('#btn-send').onclick = enviarMail;
  $('#btn-gmail').onclick = enviarGmail;
  $('#btn-copy').onclick = () => copiar(`Para: ${ALL_MAILS.join(', ')}\nAsunto: ${ASUNTO}\n\n${cartaTexto()}`, L('Carta copiada con destinatarios y asunto', 'Letter copied with recipients and subject'));
  $('#btn-print').onclick = () => { renderCarta(); window.print(); };
  const msgWA = () => L(`La Alcaldía de Caucasia contrató a dedo las Fiestas del Retorno por $1.047 millones. ¿En qué se gastó? Mírelo en vivo y exija cuentas: ${APP_URL}`, `Caucasia City Hall direct-awarded the Homecoming Festival for $1,047 million COP. Where did it go? ${APP_URL}`);
  $('#btn-wa').onclick = $('#btn-wa-pet').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(msgWA()), '_blank', 'noopener');
  $('#btn-share').onclick = async () => { if (navigator.share) { try { await navigator.share({ title: document.title, text: msgWA(), url: APP_URL }); } catch { } } else copiar(APP_URL, L('Enlace copiado', 'Link copied')); };
  navActiva();
  cargar();
  // Cada vez que se vuelve a la app, "Hoy" se actualiza
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') cargar(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
});
