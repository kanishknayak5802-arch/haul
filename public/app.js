'use strict';
const API = 'http://localhost:3000/api';
const $ = id => document.getElementById(id);
const dpr = Math.min(window.devicePixelRatio || 1, 2);
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

/* ================================================================
   1.  HERO — Three.js flowing particle field + rings
   ================================================================ */
(function HeroThree() {
    const canvas = $('hero-canvas');
    if (!canvas || typeof THREE === 'undefined') return;

    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(dpr);
    renderer.setSize(W(), H());
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(65, W() / H(), 0.1, 500);
    camera.position.z = 8;

    const N = 2200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const vel = new Float32Array(N * 3);
    const sz = new Float32Array(N);

    const palette = [
        new THREE.Color(0x00c9a7),
        new THREE.Color(0x4f8ef7),
        new THREE.Color(0xa855f7),
        new THREE.Color(0x00c9a7),
        new THREE.Color(0x4f8ef7),
    ];

    for (let i = 0; i < N; i++) {
        const i3 = i * 3;
        pos[i3] = rand(-20, 20);
        pos[i3 + 1] = rand(-14, 14);
        pos[i3 + 2] = rand(-8, 8);
        vel[i3] = rand(-0.002, 0.002);
        vel[i3 + 1] = rand(-0.002, 0.002);
        vel[i3 + 2] = 0;
        const c = palette[Math.floor(Math.random() * palette.length)];
        col[i3] = c.r; col[i3 + 1] = c.g; col[i3 + 2] = c.b;
        sz[i] = rand(0.5, 3);
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sz, 1));

    const mat = new THREE.PointsMaterial({
        size: 0.055, vertexColors: true,
        transparent: true, opacity: 0.55,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });

    const pts = new THREE.Points(geo, mat);
    scene.add(pts);

    const rings = [
        mkRing(5, 0x00c9a7, 0.06, 0.8),
        mkRing(7.5, 0x4f8ef7, 0.04, 0.6),
        mkRing(10, 0xa855f7, 0.025, 0.4),
    ];
    rings.forEach(r => scene.add(r));

    function mkRing(radius, color, opacity, tiltX) {
        const g = new THREE.RingGeometry(radius, radius + 0.018, 160);
        const m = new THREE.MeshBasicMaterial({
            color, transparent: true, opacity,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending, depthWrite: false,
        });
        const mesh = new THREE.Mesh(g, m);
        mesh.rotation.x = tiltX;
        return mesh;
    }

    let mx = 0, my = 0, tmx = 0, tmy = 0;
    window.addEventListener('mousemove', e => {
        mx = (e.clientX / W() - 0.5) * 2;
        my = (e.clientY / H() - 0.5) * 2;
    });

    let scrollY = 0;
    window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

    window.addEventListener('resize', () => {
        camera.aspect = W() / H();
        camera.updateProjectionMatrix();
        renderer.setSize(W(), H());
    });

    const clock = new THREE.Clock();
    (function tick() {
        requestAnimationFrame(tick);
        const t = clock.getElapsedTime();

        tmx += (mx - tmx) * 0.04;
        tmy += (my - tmy) * 0.04;

        const posArr = geo.attributes.position.array;
        for (let i = 0; i < N; i++) {
            const i3 = i * 3;
            posArr[i3] += vel[i3] * (Math.sin(t * 0.3 + i) * 0.5 + 0.5);
            posArr[i3 + 1] += vel[i3 + 1] * (Math.cos(t * 0.4 + i) * 0.5 + 0.5);
            if (posArr[i3] > 22) posArr[i3] = -22;
            if (posArr[i3] < -22) posArr[i3] = 22;
            if (posArr[i3 + 1] > 15) posArr[i3 + 1] = -15;
            if (posArr[i3 + 1] < -15) posArr[i3 + 1] = 15;
        }
        geo.attributes.position.needsUpdate = true;

        pts.rotation.z = t * 0.008 + tmx * 0.05;
        pts.position.x = tmx * 0.6;
        pts.position.y = -tmy * 0.4 - scrollY * 0.004;

        rings.forEach((r, i) => {
            r.rotation.z = t * (0.04 + i * 0.016);
            r.rotation.y = tmx * 0.1;
            r.material.opacity = [0.06, 0.04, 0.025][i] * (0.7 + Math.sin(t * 0.5 + i) * 0.3);
        });

        renderer.render(scene, camera);
    })();
})();

/* ================================================================
   2.  SECTION CANVASES — 2D floating dots per section
   ================================================================ */
function mkSectionCanvas(id, colorA, colorB, count = 60) {
    const canvas = $(id);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function resize() {
        const parent = canvas.parentElement;
        canvas.width = parent.offsetWidth * dpr;
        canvas.height = parent.offsetHeight * dpr;
        ctx.scale(dpr, dpr);
    }

    const W = () => canvas.parentElement.offsetWidth;
    const H = () => canvas.parentElement.offsetHeight;

    resize();
    window.addEventListener('resize', () => { ctx.setTransform(1, 0, 0, 1, 0, 0); resize(); });

    const dots = Array.from({ length: count }, () => ({
        x: rand(0, W()), y: rand(0, H()),
        r: rand(1.5, 5),
        vx: rand(-0.15, 0.15), vy: rand(-0.15, 0.15),
        alpha: rand(0.06, 0.22),
        color: Math.random() > 0.5 ? colorA : colorB,
    }));

    (function draw() {
        requestAnimationFrame(draw);
        ctx.clearRect(0, 0, W(), H());
        dots.forEach(d => {
            d.x += d.vx; d.y += d.vy;
            if (d.x < 0) d.x = W(); if (d.x > W()) d.x = 0;
            if (d.y < 0) d.y = H(); if (d.y > H()) d.y = 0;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fillStyle = d.color + Math.round(d.alpha * 255).toString(16).padStart(2, '0');
            ctx.fill();
        });
    })();
}

const sectionCanvasMap = {
    'features-canvas': ['#00c9a7', '#4f8ef7', 50],
    'insights-canvas': ['#a855f7', '#4f8ef7', 40],
    'wearables-canvas': ['#00c9a7', '#f59e0b', 45],
    'india-canvas': ['#4f8ef7', '#00c9a7', 55],
    'showcase-canvas': ['#00c9a7', '#a855f7', 40],
    'waitlist-canvas': ['#4f8ef7', '#00c9a7', 50],
};

const canvasObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
        if (!e.isIntersecting) return;
        const id = e.target.id;
        const args = sectionCanvasMap[id];
        if (args) mkSectionCanvas(id, args[0], args[1], args[2]);
        canvasObserver.unobserve(e.target);
    });
}, { threshold: 0.05 });

Object.keys(sectionCanvasMap).forEach(id => {
    const el = $(id);
    if (el) canvasObserver.observe(el);
});

/* ================================================================
   3.  India map orbs (Three.js orthographic)
   ================================================================ */
(function IndiaOrbs() {
    const canvas = $('india-particles');
    if (!canvas || typeof THREE === 'undefined') return;

    const io = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();

        const W = () => canvas.offsetWidth;
        const H = () => canvas.offsetHeight;
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        renderer.setPixelRatio(dpr);
        renderer.setSize(W(), H());
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        const N = 80;
        const orbGeo = new THREE.BufferGeometry();
        const oPos = new Float32Array(N * 3);
        const oCol = new Float32Array(N * 3);
        const oCols = [new THREE.Color(0x00c9a7), new THREE.Color(0x4f8ef7), new THREE.Color(0xa855f7)];

        for (let i = 0; i < N; i++) {
            const i3 = i * 3;
            oPos[i3] = rand(-1, 1);
            oPos[i3 + 1] = rand(-1, 1);
            oPos[i3 + 2] = 0;
            const c = oCols[Math.floor(Math.random() * oCols.length)];
            oCol[i3] = c.r; oCol[i3 + 1] = c.g; oCol[i3 + 2] = c.b;
        }
        orbGeo.setAttribute('position', new THREE.BufferAttribute(oPos, 3));
        orbGeo.setAttribute('color', new THREE.BufferAttribute(oCol, 3));
        scene.add(new THREE.Points(orbGeo, new THREE.PointsMaterial({
            size: 0.06, vertexColors: true,
            transparent: true, opacity: 0.8,
            blending: THREE.AdditiveBlending, depthWrite: false,
        })));

        const clock = new THREE.Clock();
        (function tick() {
            requestAnimationFrame(tick);
            const t = clock.getElapsedTime();
            const arr = orbGeo.attributes.position.array;
            for (let i = 0; i < N; i++) {
                const i3 = i * 3;
                arr[i3] += Math.sin(t * 0.4 + i) * 0.001;
                arr[i3 + 1] += Math.cos(t * 0.5 + i) * 0.001;
                if (arr[i3] > 1) arr[i3] = -1; if (arr[i3] < -1) arr[i3] = 1;
                if (arr[i3 + 1] > 1) arr[i3 + 1] = -1; if (arr[i3 + 1] < -1) arr[i3 + 1] = 1;
            }
            orbGeo.attributes.position.needsUpdate = true;
            renderer.render(scene, camera);
        })();

        window.addEventListener('resize', () => { renderer.setSize(W(), H()); });
    }, { threshold: 0.2 });

    const wrap = document.querySelector('.india-map-wrap');
    if (wrap) io.observe(wrap);
})();

/* ================================================================
   4.  NAV — scroll + burger + active tracking
   ================================================================ */
(function Nav() {
    const nav = $('navbar');
    const burger = $('burger');
    const drawer = $('drawer');
    const spans = burger.querySelectorAll('span');

    window.addEventListener('scroll', () => {
        nav.classList.toggle('up', window.scrollY > 40);
    }, { passive: true });

    function toggleMenu(open) {
        drawer.classList.toggle('open', open);
        if (open) {
            spans[0].style.transform = 'translateY(7px) rotate(45deg)';
            spans[1].style.opacity = '0';
            spans[2].style.transform = 'translateY(-7px) rotate(-45deg)';
        } else {
            spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
        }
    }

    burger.addEventListener('click', () => toggleMenu(!drawer.classList.contains('open')));
    document.querySelectorAll('.dr-link').forEach(l => l.addEventListener('click', () => toggleMenu(false)));

    const sections = document.querySelectorAll('section[id]');
    const links = document.querySelectorAll('.nl');
    const secIO = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${e.target.id}`));
            }
        });
    }, { threshold: 0.45 });
    sections.forEach(s => secIO.observe(s));
})();

/* ================================================================
   5.  SMOOTH SCROLL for all # links
   ================================================================ */
document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
        const target = document.querySelector(a.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const drawer = $('drawer');
        if (drawer) drawer.classList.remove('open');
    });
});

/* ================================================================
   6.  SCROLL REVEAL
   ================================================================ */
(function Reveal() {
    const io = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.reveal').forEach((el, i) => {
        el.style.transitionDelay = `${(i % 4) * 0.08}s`;
        io.observe(el);
    });
})();

/* ================================================================
   7.  API — STATS counter animation
   ================================================================ */
async function loadStats() {
    try {
        const { data, success } = await fetch(`${API}/stats`).then(r => r.json());
        if (!success) return;
        animNum($('stat-users'), data.users);
        animNum($('stat-devices'), data.wearables, '+');
        animNum($('stat-syncs'), data.dataSyncs);
    } catch (_) { }
}
function animNum(el, target, suffix = '') {
    if (!el) return;
    const dur = 1800, t0 = performance.now();
    (function f(now) {
        const p = Math.min((now - t0) / dur, 1);
        const v = Math.floor(target * (1 - Math.pow(1 - p, 3)));
        el.textContent = fmt(v) + (v >= target ? suffix : '');
        if (p < 1) requestAnimationFrame(f);
    })(performance.now());
}
function fmt(n) {
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M+';
    if (n >= 1e3) return n.toLocaleString('en-IN');
    return String(n);
}
loadStats();

/* ================================================================
   8.  API — FEATURES GRID
   ================================================================ */
async function loadFeatures() {
    const grid = $('features-grid');
    if (!grid) return;
    try {
        const { data, success } = await fetch(`${API}/features`).then(r => r.json());
        if (!success) throw new Error('failed');

        grid.innerHTML = data.map(f => `
      <div class="feat-card reveal">
        <span class="fc-icon">${f.icon}</span>
        <h3 class="fc-title">${f.title}</h3>
        <p class="fc-desc">${f.description}</p>
      </div>`).join('');

        const io = new IntersectionObserver((entries) => {
            entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
        }, { threshold: 0.1 });
        grid.querySelectorAll('.reveal').forEach(el => io.observe(el));
    } catch (_) {
        grid.innerHTML = `<p style="color:var(--t3);text-align:center;grid-column:1/-1;padding:48px 0">
      Could not load features. Make sure server is running on port 3000.</p>`;
    }
}
loadFeatures();

/* ================================================================
   9.  API — WEARABLES TICKER
   ================================================================ */
async function loadWearables() {
    const t1 = $('ticker-track'), t2 = $('ticker-track-2');
    if (!t1) return;

    const fallback1 = ['Apple Watch', 'Samsung Galaxy Watch', 'Fitbit', 'Garmin', 'Mi Band', 'Noise Colorfit', 'boAt Wave', 'Amazfit', 'Polar', 'Withings', 'Oura Ring', 'WHOOP'];
    const fallback2 = ['Pixel Watch', 'Realme Watch', 'OnePlus Watch', 'Fossil Gen 6', 'TicWatch Pro', 'Huawei Watch', 'Xiaomi Smart Band', 'Coros Pace', 'Suunto 9', 'Wahoo Elemnt'];

    let items = fallback1;
    try {
        const { data, success } = await fetch(`${API}/wearables`).then(r => r.json());
        if (success && data.length) items = data;
    } catch (_) { }

    const fill = (el, list) => {
        const both = [...list, ...list];
        el.innerHTML = both.map(w => `<span class="w-chip">⌚ ${w}</span>`).join('');
    };
    fill(t1, items);
    fill(t2, fallback2);
}
loadWearables();

/* ================================================================
   10.  METRICS CHART (canvas 2D) with tab switching
   ================================================================ */
(function MetricsChart() {
    const canvas = $('metrics-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let W, H, animP = 0, raf, activeTab = 'sleep';

    function resize() {
        const rect = canvas.parentElement.getBoundingClientRect();
        W = rect.width; H = 200;
        canvas.width = W * dpr; canvas.height = H * dpr;
        canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(dpr, dpr);
    }

    const DAYS = 14;
    const labels = Array.from({ length: DAYS }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (DAYS - 1 - i));
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    });

    const datasets = {
        sleep: { data: [72, 68, 81, 75, 82, 65, 88, 79, 83, 76, 85, 90, 82, 87], color: '#a855f7', min: 50, max: 100 },
        rhr: { data: [62, 64, 60, 58, 61, 65, 57, 59, 58, 60, 56, 55, 58, 57], color: '#ff6b6b', min: 50, max: 75 },
        vo2: { data: [45, 46, 46, 47, 47, 45, 48, 48, 47, 49, 49, 50, 50, 51], color: '#00c9a7', min: 40, max: 55 },
    };

    function pts(data, min, max, PAD) {
        return data.map((v, i) => ({
            x: PAD.l + (i / (data.length - 1)) * (W - PAD.l - PAD.r),
            y: PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b),
        }));
    }

    function bezier(points) {
        if (points.length < 2) return;
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 0; i < points.length - 1; i++) {
            const p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
            const t = 0.25;
            ctx.bezierCurveTo(p1.x + (p2.x - p0.x) * t, p1.y + (p2.y - p0.y) * t,
                p2.x - (p3.x - p1.x) * t, p2.y - (p3.y - p1.y) * t, p2.x, p2.y);
        }
    }

    function drawSeries(ds, color, limit, PAD) {
        const visible = pts(ds.data, ds.min, ds.max, PAD).slice(0, limit);
        if (visible.length < 2) return;

        const grad = ctx.createLinearGradient(0, PAD.t, 0, H - PAD.b);
        grad.addColorStop(0, color + '30'); grad.addColorStop(1, color + '00');

        ctx.beginPath(); bezier(visible);
        ctx.lineTo(visible[visible.length - 1].x, H - PAD.b);
        ctx.lineTo(visible[0].x, H - PAD.b); ctx.closePath();
        ctx.fillStyle = grad; ctx.fill();

        ctx.beginPath(); bezier(visible);
        ctx.strokeStyle = color; ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();

        const lp = visible[visible.length - 1];
        ctx.beginPath(); ctx.arc(lp.x, lp.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }

    function draw() {
        if (!W) return;
        const PAD = { t: 14, r: 16, b: 34, l: 32 };
        ctx.clearRect(0, 0, W, H);

        for (let i = 0; i <= 4; i++) {
            const y = PAD.t + (i / 4) * (H - PAD.t - PAD.b);
            ctx.beginPath(); ctx.moveTo(PAD.l, y); ctx.lineTo(W - PAD.r, y);
            ctx.strokeStyle = 'rgba(0,0,0,0.055)'; ctx.lineWidth = 1; ctx.stroke();
        }

        ctx.fillStyle = 'rgba(139,145,168,0.8)';
        ctx.font = '10px Inter, sans-serif'; ctx.textAlign = 'center';
        labels.forEach((l, i) => {
            if (i % 3 !== 0 && i !== DAYS - 1) return;
            const x = PAD.l + (i / (DAYS - 1)) * (W - PAD.l - PAD.r);
            ctx.fillText(l, x, H - 8);
        });

        const limit = Math.ceil(animP * DAYS);
        const ds = datasets[activeTab];
        if (ds) drawSeries(ds, ds.color, limit, PAD);
    }

    function startAnim() {
        cancelAnimationFrame(raf); animP = 0;
        (function tick() { animP = Math.min(animP + 0.03, 1); draw(); if (animP < 1) raf = requestAnimationFrame(tick); })();
    }

    document.querySelectorAll('.ctab').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.ctab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active'); activeTab = btn.dataset.tab; startAnim();
        });
    });

    const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { resize(); startAnim(); }
    }, { threshold: 0.3 });
    const sec = document.querySelector('#insights');
    if (sec) io.observe(sec);

    window.addEventListener('resize', () => { resize(); draw(); });
})();

/* ================================================================
   11.  WAITLIST FORM
   ================================================================ */
(function Waitlist() {
    const form = $('waitlist-form');
    const btn = $('wl-submit');
    const labelEl = $('submit-label');
    const spinEl = $('submit-spin');
    const errEl = $('form-error');
    const successEl = $('wl-success');
    const successMsg = $('success-msg');
    const successPos = $('success-pos');
    let platform = 'iOS';

    document.querySelectorAll('.plat').forEach(b => {
        b.addEventListener('click', () => {
            document.querySelectorAll('.plat').forEach(x => x.classList.remove('active'));
            b.classList.add('active'); platform = b.dataset.p;
        });
    });

    function setLoading(on) {
        labelEl.style.display = on ? 'none' : 'inline';
        spinEl.style.display = on ? 'inline' : 'none';
        btn.disabled = on;
    }

    function showErr(msg) {
        errEl.textContent = msg; errEl.style.display = 'block';
        setTimeout(() => { errEl.style.display = 'none'; }, 5000);
    }

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const emailInput = $('wl-email');
        const email = emailInput.value.trim();
        const name = $('wl-name').value.trim();

        if (!email || !email.includes('@')) {
            emailInput.classList.add('err');
            emailInput.addEventListener('input', () => emailInput.classList.remove('err'), { once: true });
            showErr('Please enter a valid email address.'); return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${API}/waitlist`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, platform }),
            });
            const json = await res.json();
            if (json.success) {
                form.style.display = 'none';
                successEl.style.display = 'flex';
                successMsg.textContent = json.message;
                if (json.position) successPos.textContent = `You are #${json.position} on our waitlist 🎉`;
            } else {
                showErr(json.message || 'Something went wrong.'); setLoading(false);
            }
        } catch (_) {
            showErr('Cannot connect to server. Make sure localhost:3000 is running.'); setLoading(false);
        }
    });

    const s = document.createElement('style');
    s.textContent = `@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(7px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}`;
    document.head.appendChild(s);
})();

/* ================================================================
   12.  CURSOR GLOW
   ================================================================ */
(function CursorGlow() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const el = document.createElement('div');
    el.id = 'cursor-glow';
    Object.assign(el.style, {
        position: 'fixed', pointerEvents: 'none', zIndex: '9999',
        width: '360px', height: '360px', borderRadius: '50%',
        background: 'radial-gradient(circle,rgba(0,201,167,0.07) 0%,transparent 70%)',
        transform: 'translate(-50%,-50%)', willChange: 'left,top',
    });
    document.body.appendChild(el);
    let cx = 0, cy = 0, tx = 0, ty = 0;
    document.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; });
    (function glow() {
        requestAnimationFrame(glow);
        cx = lerp(cx, tx, 0.1); cy = lerp(cy, ty, 0.1);
        el.style.left = cx + 'px'; el.style.top = cy + 'px';
    })();
})();

console.log('%c haul', 'font-size:32px;font-weight:900;background:linear-gradient(135deg,#00c9a7,#4f8ef7);-webkit-background-clip:text;-webkit-text-fill-color:transparent;');
console.log('%c Made in India 🇮🇳  ·  localhost:3000/api', 'color:#8b91a8;font-size:12px');
