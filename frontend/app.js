// ============================================================
// app.js  –  Kōrobin Shared Frontend Utilities
// ============================================================

const API = 'http://localhost:3000';

// ---- Toast notification system ----
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container') ||
        (() => {
            const el = document.createElement('div');
            el.id = 'toast-container';
            document.body.appendChild(el);
            return el;
        })();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 350);
    }, 3500);
}

// ---- Generic fetch helper ----
async function fetchJSON(url, options = {}) {
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'API Error');
    return data;
}

// ---- Populate a <select> with city options ----
async function populateCitySelects(...selectIds) {
    try {
        const data = await fetchJSON(`${API}/cities`);
        const cities = data.cities || [];
        selectIds.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            const current = el.value;
            el.innerHTML = '<option value="">— Select City —</option>';
            cities.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.name;
                opt.textContent = c.name;
                el.appendChild(opt);
            });
            if (current) el.value = current;
        });
    } catch (e) {
        console.warn('Could not populate city selects:', e.message);
    }
}

// ---- Set active nav link ----
(function setActiveNav() {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(a => {
        const href = a.getAttribute('href');
        if (href === page) a.classList.add('active');
        else a.classList.remove('active');
    });
})();

// ---- Set loading state on a button ----
function setLoading(btn, loading, originalText) {
    if (loading) {
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span> Processing…`;
    } else {
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
}

// ---- Build route pill HTML from array ----
function buildRoutePills(route) {
    if (!route || route.length === 0) return '<em class="text-muted">No route</em>';
    return route.map((city, i) =>
        `<span class="route-pill">${city}</span>` +
        (i < route.length - 1 ? `<span class="route-arrow">→</span>` : '')
    ).join('');
}

// ---- Number formatters ----
function fmtKm(n)  { return parseFloat(n).toFixed(1) + ' km'; }
function fmtINR(n) { return '₹' + parseFloat(n).toFixed(0); }
