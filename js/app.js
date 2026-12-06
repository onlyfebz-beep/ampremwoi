/* ── STATE ── */
let S = { visits: 0, activations: 0, success: 0, failed: 0 };
let email = '', orderId = '', step = 1;

/* ── STORAGE ── */
function loadS() {
  try {
    const raw = localStorage.getItem('amprem_stats');
    if (raw) S = { ...S, ...JSON.parse(raw) };
  } catch (_) {}
}
function saveS() {
  try { localStorage.setItem('amprem_stats', JSON.stringify(S)); } catch (_) {}
}
function refreshUI() {
  const map = { sv: 'visits', sa: 'activations', ss: 'success', sf: 'failed' };
  for (const [id, key] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el) el.textContent = S[key].toLocaleString('id-ID');
  }
}

/* ── COUNTER ANIMATION ── */
function animateTo(el, target) {
  const dur = 700, start = performance.now();
  function tick(now) {
    const p = Math.min((now - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString('id-ID');
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
function animateAllStats() {
  const map = { sv: 'visits', sa: 'activations', ss: 'success', sf: 'failed' };
  for (const [id, key] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el && S[key] > 0) animateTo(el, S[key]);
  }
}

/* ── STEP NAVIGATION ── */
const CHECK_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`;

function goStep(n) {
  // hide all panels
  for (let i = 1; i <= 3; i++) {
    const p  = document.getElementById(`p${i}`);
    const sn = document.getElementById(`sn${i}`);
    const sb = document.getElementById(`sb${i}`);
    p.classList.remove('active');
    sn.classList.remove('active', 'done');
    sb.innerHTML = String(i);
  }
  // tracks
  for (let i = 1; i <= 2; i++) {
    const t = document.getElementById(`st${i}`);
    t.classList.remove('fill', 'done');
  }

  // activate current
  document.getElementById(`p${n}`).classList.add('active');
  document.getElementById(`sn${n}`).classList.add('active');

  // mark previous as done
  for (let i = 1; i < n; i++) {
    const sn = document.getElementById(`sn${i}`);
    const sb = document.getElementById(`sb${i}`);
    sn.classList.remove('active');
    sn.classList.add('done');
    sb.innerHTML = CHECK_SVG;
  }

  // fill tracks
  if (n >= 2) document.getElementById('st1').classList.add(n === 2 ? 'fill' : 'done');
  if (n >= 3) document.getElementById('st2').classList.add('done');

  step = n;
}

/* ── LOADING VEIL ── */
function veil(on, txt) {
  const v = document.getElementById('veil');
  const t = document.getElementById('veil-txt');
  if (t && txt) t.textContent = txt;
  v.classList.toggle('on', on);
}

/* ── ERROR ── */
function showErr(n, msg) {
  const el = document.getElementById(`err${n}`);
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 6000);
}
function clearErr(n) {
  const el = document.getElementById(`err${n}`);
  if (el) el.classList.remove('show');
}

/* ── STEP 1 — SEND LINK ── */
async function sendLink() {
  clearErr(1);
  const e = document.getElementById('inp-email').value.trim();
  const o = document.getElementById('inp-order').value.trim();

  if (!e || !e.match(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)) {
    showErr(1, '⚠ Masukkan email yang valid.');
    return;
  }

  email   = e;
  orderId = o || 'HAMDAN';

  const btn = document.getElementById('btn1');
  btn.disabled = true;
  veil(true, 'Mengirim link verifikasi…');

  try {
    const res  = await fetch('/.netlify/functions/send-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    veil(false);
    btn.disabled = false;

    if (data.ok) {
      document.getElementById('notice-email').innerHTML =
        `📧 Link dikirim ke <strong>${email}</strong> — cek inbox atau spam.`;
      goStep(2);
    } else {
      showErr(1, `❌ ${data.why || 'Gagal mengirim link. Coba lagi.'}`);
    }
  } catch {
    veil(false);
    btn.disabled = false;
    showErr(1, '❌ Koneksi gagal. Periksa jaringan kamu.');
  }
}

/* ── STEP 2 — VERIFY + ACTIVATE ── */
async function verifyAndActivate() {
  clearErr(2);
  const magic = document.getElementById('inp-magic').value.trim();

  if (!magic) {
    showErr(2, '⚠ Paste magic link atau kode dari email kamu.');
    return;
  }

  S.activations++;
  saveS();
  refreshUI();

  const btn = document.getElementById('btn2');
  btn.disabled = true;
  veil(true, 'Memverifikasi & mengaktivasi premium…');

  try {
    const res  = await fetch('/.netlify/functions/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, magicCode: magic, customName: orderId })
    });
    const data = await res.json();
    veil(false);
    btn.disabled = false;

    if (data.ok) {
      S.success++;
      saveS();
      refreshUI();
      renderTerminal(data);
      goStep(3);
    } else {
      S.failed++;
      saveS();
      refreshUI();
      showErr(2, `❌ ${data.why || 'Aktivasi gagal. Coba ulangi dari Step 1.'}`);
    }
  } catch {
    veil(false);
    btn.disabled = false;
    S.failed++;
    saveS();
    refreshUI();
    showErr(2, '❌ Koneksi gagal. Periksa jaringan kamu.');
  }
}

/* ── TERMINAL LOG ── */
function renderTerminal(data) {
  const now = new Date();
  const ts  = now.toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });

  const h = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  document.getElementById('term-log').innerHTML = `
    <div class="tl-head">// ACTIVATION LOG</div>
    <div class="tl-row"><span class="tl-k">STATUS</span><span class="tl-v">✓ PREMIUM ACTIVE</span></div>
    <hr class="tl-sep">
    <div class="tl-row"><span class="tl-k">EMAIL</span><span class="tl-v">${h(email)}</span></div>
    <div class="tl-row"><span class="tl-k">ORDER_ID</span><span class="tl-v">${h(data.order || '—')}</span></div>
    <div class="tl-row"><span class="tl-k">ALIAS</span><span class="tl-v">${h(orderId)}</span></div>
    <div class="tl-row"><span class="tl-k">PRODUCT</span><span class="tl-v">am.full.sub.annual.19q4</span></div>
    <div class="tl-row"><span class="tl-k">SKU_TYPE</span><span class="tl-v">subs</span></div>
    <hr class="tl-sep">
    <div class="tl-row"><span class="tl-k">TIMESTAMP</span><span class="tl-v">${h(ts)}</span></div>
    <div class="tl-row"><span class="tl-k">PLATFORM</span><span class="tl-v">Android / Google Play</span></div>
  `;
}

/* ── RESET ── */
function resetAll() {
  document.getElementById('inp-email').value  = '';
  document.getElementById('inp-order').value  = '';
  document.getElementById('inp-magic').value  = '';
  email = ''; orderId = '';
  goStep(1);
}

/* ── INIT ── */
loadS();
S.visits++;
saveS();

document.addEventListener('DOMContentLoaded', () => {
  refreshUI();
  setTimeout(animateAllStats, 200);
});
  
