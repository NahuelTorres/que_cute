/* =====================================================
   APP.JS — lógica. Organizada en capas para escalar:
   Utils → Store (datos) → Vistas (render) → Eventos
   Para sumar reportes/admin: agregá una vista nueva y
   reemplazá Store por una base de datos real (ver Store).
   ===================================================== */
(() => {
'use strict';
const C = window.CONFIG;
const $ = (s, r = document) => r.querySelector(s);

/* ---------- Utils ---------- */
const DIAS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const money = n => '$' + n.toLocaleString('es-AR');
const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse = k => { const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d); };
const pretty = k => { const d = parse(k); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };

/* ---------- Store: capa de datos ----------
   🔮 FUTURO: reemplazá estas funciones por fetch() a Firebase /
   Supabase / Google Sheets y tendrás disponibilidad en tiempo real
   y la base para el módulo de reportes. El resto de la app no cambia. */
const Store = {
  async ocupados() { return new Set(C.agenda.ocupados); },
  async guardarTurno(t) { this._set('qc_turnos', [...this._get('qc_turnos', []), { ...t, creado: Date.now() }]); },
  perfil() { return this._get('qc_perfil', {}); },
  guardarPerfil(p) { this._set('qc_perfil', p); },
  _get(k, def) { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } },
  _set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

/* ---------- Estado ---------- */
const state = { serv: null, dia: null, hora: null };
let ocupados = new Set();

/* ---------- Disponibilidad ---------- */
const horasDe = k => {
  const hoy = new Date(), esHoy = k === key(hoy);
  return C.agenda.horarios.map(h => ({ h, ok: !ocupados.has(`${k} ${h}`) && !(esHoy && parseInt(h) <= hoy.getHours()) }));
};
const diaAbierto = d => C.agenda.diasAtencion.includes(d.getDay()) && !C.agenda.diasLibres.includes(key(d)) && horasDe(key(d)).some(s => s.ok);
const rangoDias = () => { const h = new Date(); return Array.from({ length: C.agenda.diasAdelante + 1 }, (_, i) => new Date(h.getFullYear(), h.getMonth(), h.getDate() + i)); };

/* ---------- Vistas ---------- */
function renderServicios() {
  $('#serviciosGrid').innerHTML = C.servicios.map(s =>
    `<button type="button" class="card svc" data-serv="${s.id}"><i>${s.icono}</i><h3>${s.nombre}</h3><p>${s.desc}</p><strong>${money(s.precio)}</strong></button>`).join('');
  $('#optServ').innerHTML = C.servicios.map(s =>
    `<button type="button" class="opt" data-opt="${s.id}" aria-pressed="false">${s.icono} ${s.nombre}<small>${money(s.precio)} · ${s.duracion} min</small></button>`).join('');
}

function renderCalendario() {
  const dias = rangoDias();
  const head = DIAS.map(d => `<div class="wd">${d}</div>`).join('');
  const blanks = '<span></span>'.repeat(dias[0].getDay());
  const cells = dias.map(d => {
    const k = key(d), nuevoMes = d.getDate() === 1 || d === dias[0];
    return `<button type="button" class="day" data-dia="${k}" aria-pressed="false" aria-label="${pretty(k)}" ${diaAbierto(d) ? '' : 'disabled'}><span>${d.getDate()}${nuevoMes ? `<small>${MESES[d.getMonth()]}</small>` : ''}</span></button>`;
  }).join('');
  $('#cal').innerHTML = head + blanks + cells;
}

function renderHoras() {
  $('#slots').innerHTML = horasDe(state.dia).map(s =>
    `<button type="button" class="slot" data-hora="${s.h}" aria-pressed="${state.hora === s.h}" ${s.ok ? '' : 'disabled'}>${s.h} hs</button>`).join('');
}

function renderProximo() {
  for (const d of rangoDias()) {
    const libre = C.agenda.diasAtencion.includes(d.getDay()) && !C.agenda.diasLibres.includes(key(d)) && horasDe(key(d)).find(s => s.ok);
    if (libre) { const n = $('#next'); n.innerHTML = `Próximo turno libre: <b>${pretty(key(d))} · ${libre.h} hs</b>`; n.hidden = false; return; }
  }
}

function paint() {
  const { serv, dia, hora } = state, completo = serv && dia && hora;
  $('#rServ').textContent = serv ? serv.nombre : '—';
  $('#rDia').textContent = dia ? pretty(dia) : '—';
  $('#rHora').textContent = hora ? hora + ' hs' : '—';
  $('#rPrecio').textContent = serv ? money(serv.precio) : '—';
  $('#btnConfirmar').disabled = !completo;
  document.querySelectorAll('[data-opt]').forEach(b => b.setAttribute('aria-pressed', serv?.id === b.dataset.opt));
  document.querySelectorAll('[data-dia]').forEach(b => b.setAttribute('aria-pressed', dia === b.dataset.dia));
  $('#barTxt').textContent = completo ? `${serv.nombre} · ${pretty(dia)} · ${hora}` : serv ? 'Elegí día y horario' : 'Elegí un servicio';
  $('#barBtn').textContent = completo ? 'Confirmar' : 'Continuar';
}

/* ---------- Formulario ---------- */
function validar() {
  const reglas = {
    nombre: v => v.length < 3 && 'Ingresá tu nombre completo',
    tel: v => v.replace(/\D/g, '').length < 8 && 'Ingresá un WhatsApp válido',
    dir: v => v.length < 5 && 'Necesito tu dirección para ir 💕'
  };
  let primero = null;
  for (const [id, regla] of Object.entries(reglas)) {
    const el = $('#' + id), msg = regla(el.value.trim());
    el.setAttribute('aria-invalid', !!msg);
    el.nextElementSibling.textContent = msg || '';
    if (msg && !primero) primero = el;
  }
  if (primero) primero.focus();
  return !primero;
}

async function confirmar() {
  if (!validar()) return;
  const t = { servicio: state.serv.nombre, precio: state.serv.precio, dia: state.dia, hora: state.hora,
    nombre: $('#nombre').value.trim(), tel: $('#tel').value.trim(), dir: $('#dir').value.trim(), obs: $('#obs').value.trim() };
  Store.guardarPerfil({ nombre: t.nombre, tel: t.tel, dir: t.dir });
  await Store.guardarTurno(t);
  // ✏️ Texto del mensaje que le llega por WhatsApp
  const msg = `💅 *Nuevo turno - ${C.negocio.nombre}*\n\n👤 *Nombre:* ${t.nombre}\n📱 *WhatsApp:* ${t.tel}\n✨ *Servicio:* ${t.servicio} (${money(t.precio)})\n📅 *Día:* ${pretty(t.dia)}\n🕐 *Hora:* ${t.hora} hs\n📍 *Dirección:* ${t.dir}\n` + (t.obs ? `📝 *Notas:* ${t.obs}\n` : '') + `\n¡Gracias! 💕`;
  $('#ok').hidden = false;
  window.open(`https://wa.me/${C.negocio.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
}

/* ---------- Eventos (delegación) ---------- */
function elegirServicio(id) { state.serv = C.servicios.find(s => s.id === id); paint(); }

document.addEventListener('click', e => {
  const t = e.target.closest('[data-serv],[data-opt],[data-dia],[data-hora]');
  if (!t) return;
  if (t.dataset.serv) { elegirServicio(t.dataset.serv); $('#turnos').scrollIntoView(); }
  else if (t.dataset.opt) elegirServicio(t.dataset.opt);
  else if (t.dataset.dia) { state.dia = t.dataset.dia; state.hora = null; renderHoras(); paint(); }
  else if (t.dataset.hora) { state.hora = t.dataset.hora; renderHoras(); paint(); $('#nombre').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
});
$('#btnConfirmar').addEventListener('click', confirmar);
$('#barBtn').addEventListener('click', () => (state.serv && state.dia && state.hora) ? confirmar() : $('#turnos').scrollIntoView());

/* ---------- Init ---------- */
(async function init() {
  ocupados = await Store.ocupados();
  $('#ciudad').textContent = C.negocio.ciudad;
  $('#anio').textContent = new Date().getFullYear();
  $('#lnkIg').href = `https://instagram.com/${C.negocio.instagram}`; $('#lnkIg').textContent = '📸 @' + C.negocio.instagram;
  $('#lnkWa').href = `https://wa.me/${C.negocio.whatsapp}`; $('#lnkWa').textContent = '💬 ' + C.negocio.whatsappVisible;
  if (C.galeria.length) {
    $('#galeriaGrid').innerHTML = C.galeria.map(src => `<img src="${src}" alt="Trabajo de uñas" loading="lazy">`).join('');
    $('#galeria').hidden = false; $('#navGaleria').hidden = false;
  }
  const p = Store.perfil();
  ['nombre', 'tel', 'dir'].forEach(id => { if (p[id]) $('#' + id).value = p[id]; });
  renderServicios(); renderCalendario(); renderProximo(); paint();
})();
})();
