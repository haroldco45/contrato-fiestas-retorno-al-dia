// Robot de Vibras Positivas HM — Contrato CPS-463-2026 (Fiestas del Retorno, Caucasia)
// Corre cada 30 minutos en GitHub Actions. Consulta SECOP II (datos abiertos) y noticias,
// guarda todo en /data y anota los cambios que encuentre.
import { readFile, writeFile } from 'node:fs/promises';

const DATA = new URL('../data/', import.meta.url);
const SOCRATA = 'https://www.datos.gov.co/resource/';
const ID_CONTRATO = 'CO1.PCCNTR.10214512';
const PROCESO = 'CO1.BDOS.11222206';
const NIT_ENTIDAD = '890906445';
const NIT_CONTRATISTA = '901002135';

const ahoraBogota = () => {
  const d = new Date(Date.now() - 5 * 3600 * 1000);
  return d.toISOString().replace('Z', '-05:00').replace(/\.\d{3}/, '');
};
const leer = async (n, def) => { try { return JSON.parse(await readFile(new URL(n + '.json', DATA), 'utf8')); } catch { return def; } };
const guardar = (n, o) => writeFile(new URL(n + '.json', DATA), JSON.stringify(o, null, 1) + '\n', 'utf8');
const pesos = v => '$' + Math.round(+v || 0).toLocaleString('es-CO');

async function socrata(dataset, params) {
  const u = new URL(SOCRATA + dataset + '.json');
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { 'Accept': 'application/json' } });
  if (!r.ok) throw new Error(dataset + ' HTTP ' + r.status);
  return r.json();
}

function limpiar(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

async function noticiasGoogle(q) {
  const u = 'https://news.google.com/rss/search?hl=es-419&gl=CO&ceid=CO:es-419&q=' + encodeURIComponent(q);
  const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (robot Vibras Positivas HM)' } });
  if (!r.ok) return [];
  const xml = await r.text();
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1];
    const tag = t => (b.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)<\\/' + t + '>')) || [])[1] || '';
    const dec = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    let titulo = dec(tag('title'));
    const fuente = dec(tag('source')) || '';
    if (fuente && titulo.endsWith(' - ' + fuente)) titulo = titulo.slice(0, -(' - ' + fuente).length);
    const fecha = new Date(dec(tag('pubDate')));
    items.push({ titulo: limpiar(titulo), fuente: limpiar(fuente), fecha: isNaN(fecha) ? '' : fecha.toISOString().slice(0, 10), url: dec(tag('link')) });
  }
  return items;
}

const cambios = await leer('cambios', { items: [] });
const nota = t => { cambios.items.unshift({ fecha: ahoraBogota(), texto: t }); console.log('CAMBIO:', t); };
const errores = [];

// 1) Contrato
try {
  const [c] = await socrata('jbjy-vk9h', { id_contrato: ID_CONTRATO });
  if (c) {
    const prev = await leer('contrato', {});
    const nuevo = {
      ...prev,
      estado: c.estado_contrato,
      valor: +c.valor_del_contrato,
      valor_pagado: +c.valor_pagado,
      valor_facturado: +c.valor_facturado,
      pendiente_pago: +c.valor_pendiente_de_pago,
      dias_adicionados: +c.dias_adicionados,
      liquidacion: c.liquidaci_n,
      fin: (c.fecha_de_fin_del_contrato || prev.fin || '').slice(0, 19),
      supervisor: prev.supervisor || c.nombre_supervisor,
      actualizado: ahoraBogota(),
    };
    if (prev.estado && prev.estado !== nuevo.estado) nota(`SECOP cambió el estado del contrato: de "${prev.estado}" a "${nuevo.estado}".`);
    if (prev.valor && prev.valor !== nuevo.valor) nota(`Cambió el valor del contrato: de ${pesos(prev.valor)} a ${pesos(nuevo.valor)}.`);
    if ((prev.valor_pagado || 0) !== nuevo.valor_pagado) nota(`SECOP reporta pagos: ${pesos(nuevo.valor_pagado)} (antes ${pesos(prev.valor_pagado)}).`);
    if ((prev.valor_facturado || 0) !== nuevo.valor_facturado) nota(`SECOP reporta facturación: ${pesos(nuevo.valor_facturado)}.`);
    if ((prev.dias_adicionados || 0) !== nuevo.dias_adicionados) nota(`Se adicionaron ${nuevo.dias_adicionados} días al contrato.`);
    if (prev.liquidacion !== nuevo.liquidacion && nuevo.liquidacion) nota(`Liquidación del contrato en SECOP: ${nuevo.liquidacion}.`);
    await guardar('contrato', nuevo);
  }
} catch (e) { errores.push('contrato: ' + e.message); }

// 2) Documentos del proceso
try {
  const filas = await socrata('dmgg-8hin', { proceso: PROCESO, '$limit': 200 });
  const prev = await leer('documentos', { items: [] });
  const vistos = new Set(prev.items.map(d => d.id));
  const items = [];
  for (const f of filas) {
    if (items.some(d => d.nombre === f.nombre_archivo && d.bytes === +f.tamanno_archivo)) continue; // duplicados
    const d = { id: f.id_documento, nombre: f.nombre_archivo, fecha: (f.fecha_carga || '').slice(0, 10), bytes: +f.tamanno_archivo, url: f.url_descarga_documento?.url || '' };
    items.push(d);
    if (!vistos.has(d.id) && prev.items.length) nota(`Nuevo documento en SECOP: "${d.nombre}".`);
  }
  items.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  if (items.length) await guardar('documentos', { actualizado: ahoraBogota(), items });
} catch (e) { errores.push('documentos: ' + e.message); }

// 3) Historial de Fiestas del Retorno y otros contratos del contratista
try {
  const filas = await socrata('jbjy-vk9h', {
    '$select': 'referencia_del_contrato,fecha_de_firma,proveedor_adjudicado,documento_proveedor,valor_del_contrato,modalidad_de_contratacion',
    '$where': `nit_entidad='${NIT_ENTIDAD}' AND upper(objeto_del_contrato) like '%FIESTAS DEL RETORNO%'`,
    '$order': 'fecha_de_firma DESC', '$limit': 50,
  });
  const prev = await leer('historial', { items: [] });
  const conocidas = new Set(prev.items.map(i => i.ref));
  for (const f of filas) {
    const ref = f.referencia_del_contrato;
    if (!conocidas.has(ref) && /retorno/i.test(JSON.stringify(f)) && +f.valor_del_contrato > 100000000) {
      prev.items.push({ anio: +String(f.fecha_de_firma).slice(0, 4), ref, contratista: f.proveedor_adjudicado, nit: f.documento_proveedor, valor: +f.valor_del_contrato, modalidad: f.modalidad_de_contratacion, firma: String(f.fecha_de_firma).slice(0, 10) });
      nota(`Aparece en SECOP otro contrato de Fiestas del Retorno: ${ref} por ${pesos(f.valor_del_contrato)}.`);
    }
  }
  prev.items.sort((a, b) => a.anio - b.anio);
  prev.actualizado = ahoraBogota();
  await guardar('historial', prev);
} catch (e) { errores.push('historial: ' + e.message); }

try {
  const filas = await socrata('jbjy-vk9h', {
    '$select': 'referencia_del_contrato,fecha_de_firma,valor_del_contrato,objeto_del_contrato,nombre_entidad',
    '$where': `documento_proveedor='${NIT_CONTRATISTA}'`, '$order': 'fecha_de_firma DESC', '$limit': 100,
  });
  const prev = await leer('contratista', { items: [] });
  const conocidas = new Set(prev.items.map(i => i.ref));
  for (const f of filas) {
    if (!conocidas.has(f.referencia_del_contrato)) {
      prev.items.unshift({ ref: f.referencia_del_contrato, firma: String(f.fecha_de_firma).slice(0, 10), valor: +f.valor_del_contrato, objeto: limpiar(f.objeto_del_contrato).toLowerCase().replace(/^./, s => s.toUpperCase()), entidad: f.nombre_entidad });
      nota(`La Corporación de Medios de Antioquia firmó otro contrato: ${f.referencia_del_contrato} por ${pesos(f.valor_del_contrato)}.`);
    }
  }
  prev.items.sort((a, b) => b.firma.localeCompare(a.firma));
  prev.actualizado = ahoraBogota();
  await guardar('contratista', prev);
} catch (e) { errores.push('contratista: ' + e.message); }

// 4) Noticias
try {
  const prev = await leer('noticias', { items: [] });
  const consultas = ['"Fiestas del Retorno" Caucasia', 'Caucasia contrato fiestas', '"Corporación de Medios de Antioquia"', 'Alcaldía de Caucasia contratación'];
  const todas = [...prev.items];
  for (const q of consultas) {
    for (const n of await noticiasGoogle(q)) {
      const clave = n.titulo.toLowerCase().slice(0, 70);
      if (!todas.some(x => x.titulo.toLowerCase().slice(0, 70) === clave)) {
        todas.push(n);
        if (prev.items.length) nota(`Noticia nueva: ${n.titulo} (${n.fuente || 'prensa'}).`);
      }
    }
  }
  todas.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  await guardar('noticias', { actualizado: ahoraBogota(), items: todas.slice(0, 60) });
} catch (e) { errores.push('noticias: ' + e.message); }

cambios.items = cambios.items.slice(0, 200);
cambios.actualizado = ahoraBogota();
await guardar('cambios', cambios);
await guardar('estado', { actualizado: ahoraBogota(), robot: 'GitHub Actions cada 30 min', errores });
console.log('Listo', ahoraBogota(), errores.length ? errores : 'sin errores');
