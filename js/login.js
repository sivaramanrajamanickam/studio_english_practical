/* A link from another site arrives without the sign-in cookie, so ask again from here before asking for the password. */
fetch('/api/me').then(r => { if (r.ok) location.replace(location.hash === '#points' ? '/points' : '/'); }).catch(() => 0);
const f = document.getElementById('f'), m = document.getElementById('m');
f.addEventListener('submit', async e => { e.preventDefault(); m.textContent = 'Checking…'; try { const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: f.p.value }) }), d = await r.json(); if (!r.ok) throw new Error(d.error); location.href = location.hash === '#points' ? '/points' : '/'; } catch (x) { m.textContent = x.message || 'The studio cannot be reached.'; f.p.select(); } });
