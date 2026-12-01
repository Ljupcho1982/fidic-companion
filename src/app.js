(() => {
  'use strict';
  const D = window.FIDIC_DATA;
  const view = document.getElementById('view');
  const STORE_KEY = 'fidic.tracker.v1';
  const CALC_KEY = 'fidic.calc.v1';

  // ---------- helpers ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAY = 86400000;
  const toUTC = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const toISO = (ms) => new Date(ms).toISOString().slice(0, 10);
  const addDays = (iso, n) => toISO(toUTC(iso) + n * DAY);
  const todayISO = () => { const n = new Date(); return toISO(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };
  const daysUntil = (iso) => Math.round((toUTC(iso) - toUTC(todayISO())) / DAY);
  const fmt = (iso) => new Date(toUTC(iso)).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const isISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
  const load = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const PROJ_KEY = "fidic.projects.v1";
  const projects = () => load(PROJ_KEY, []);
  const projectName = (id) => (projects().find((p) => p.id === id) || {}).name || "";
  const projectOptions = (sel) => `<option value="">No project</option>` + projects().map((p) => `<option value="${esc(p.id)}" ${p.id === sel ? "selected" : ""}>${esc(p.name)}</option>`).join("");

  function statusPill(due, done) {
    if (done) return '<span class="pill done">Done</span>';
    const n = daysUntil(due);
    if (n < 0) return `<span class="pill over">${-n} day${n === -1 ? '' : 's'} overdue</span>`;
    if (n === 0) return '<span class="pill over">Due today</span>';
    if (n <= 7) return `<span class="pill soon">${n} day${n === 1 ? '' : 's'} left</span>`;
    return `<span class="pill ok">${n} days left</span>`;
  }

  // ---------- in-app alert and feedback (instead of window.alert/confirm) ----------
  const dlg = document.getElementById('dlg');
  function ask(title, { detail = '', ok = 'OK', danger = false } = {}) {
    return new Promise((resolve) => {
      dlg.innerHTML = `<form method="dialog">
        <h2 id="dlgTitle">${esc(title)}</h2>${detail ? `<p>${esc(detail)}</p>` : ''}
        <div class="dlg-actions"><button class="btn" value="cancel">Cancel</button><button class="btn ${danger ? 'destructive' : 'primary'}" value="ok">${esc(ok)}</button></div></form>`;
      dlg.setAttribute('aria-labelledby', 'dlgTitle');
      dlg.returnValue = '';
      dlg.onclose = () => resolve(dlg.returnValue === 'ok');
      dlg.showModal();
      dlg.querySelector(danger ? 'button[value=cancel]' : 'button[value=ok]').focus();
    });
  }
  let toastTimer;
  function toast(msg, kind = '') {
    const t = document.getElementById('toast');
    t.textContent = msg; t.className = `toast show ${kind}`;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = 'toast'; }, 3800);
  }

  // ---------- tracker store ----------
  const tracker = {
    all: () => load(STORE_KEY, []),
    set: (items) => { save(STORE_KEY, items); updateBadge(); },
    add(item) { const items = this.all(); items.push({ id: uid(), done: false, ...item }); this.set(items); },
  };
  function updateBadge() {
    const n = tracker.all().filter((i) => !i.done && daysUntil(i.due) <= 7).length;
    const b = document.getElementById('badge');
    b.hidden = n === 0;
    b.textContent = n;
  }

  // ---------- views ----------
  const views = {
    home() {
      const items = tracker.all().filter((i) => !i.done).sort((a, b) => a.due.localeCompare(b.due));
      const urgent = items.filter((i) => daysUntil(i.due) <= 7);
      const next = items.slice(0, 5);
      return `
        <h1>FIDIC Companion</h1>
        <p class="lead">An offline guide to the FIDIC "Rainbow Suite" of contracts published by the International Federation of Consulting Engineers. Compare the books, look up clauses, work out claim time bars and keep track of contract deadlines.</p>
        <div class="grid">
          <div class="card"><div class="stat">${D.books.length}</div><p>contract books covered</p></div>
          <div class="card"><div class="stat">${items.length}</div><p>open deadlines tracked</p></div>
          <div class="card"><div class="stat" style="color:${urgent.length ? 'var(--danger)' : 'var(--ok)'}">${urgent.length}</div><p>due within 7 days or overdue</p></div>
        </div>
        <h2>Upcoming deadlines</h2>
        ${next.length ? `<table><tr><th>Due</th><th>Item</th><th>Project</th><th>Clause</th><th>Status</th></tr>
          ${next.map((i) => `<tr><td class="date">${fmt(i.due)}</td><td>${esc(i.title)}</td><td>${esc(projectName(i.projectId))}</td><td class="clause">${esc(i.clause || '')}</td><td>${statusPill(i.due)}</td></tr>`).join('')}</table>`
          : '<div class="empty">No deadlines yet. Use the Time-bar calculator to work them out and track them.</div>'}
        <h2>Start here</h2>
        <div class="grid">
          ${[['calc', 'Time-bar calculator', 'Turn the date you became aware of an event into the full chain of claim and dispute deadlines.'],
             ['chooser', 'Which book?', 'Answer a few questions to see which FIDIC form suits your project.'],
             ['clauses', 'Clause explorer', 'Search the 21 clauses of the 2017 General Conditions in plain language.'],
             ['books', 'Contract books', 'Who designs, how the price works and who administers each form.']]
            .map(([v, t, p]) => `<div class="card link" data-go="${v}" tabindex="0" role="button"><h3>${t}</h3><p>${p}</p></div>`).join('')}
        </div>
        <h2>On fidic.org</h2>
        <div class="link-list">${D.links.map(([t, u]) => `<a data-ext="${esc(u)}" href="#" role="link">${esc(t)}<span aria-hidden="true"> ↗</span></a>`).join('')}</div>`;
    },

    books() {
      return `
        <h1>Contract books</h1>
        <p class="lead">FIDIC's forms are known by the colour of their covers. Each one splits design responsibility and risk differently between the Employer and the Contractor.</p>
        <div class="grid">${D.books.map((b) => `
          <div class="card book" style="--c:${b.color}">
            <h3><span class="chip" style="--c:${b.color}"></span>${b.name}</h3>
            <div class="muted small">${esc(b.title)}</div>
            <dl class="meta">
              <dt>Edition</dt><dd>${esc(b.edition)}</dd>
              <dt>Design by</dt><dd>${esc(b.design)}</dd>
              <dt>Pricing</dt><dd>${esc(b.pricing)}</dd>
              <dt>Administered by</dt><dd>${esc(b.admin)}</dd>
            </dl>
            <p>${esc(b.summary)}</p>
            <div class="tag" style="color:var(--ok)">Good fit when</div>
            <ul>${b.use.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>
            <div class="tag" style="color:var(--danger)">Think twice when</div>
            <ul>${b.avoid.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>
          </div>`).join('')}
        </div>`;
    },

    chooser() {
      const q = [
        ['services', 'You are hiring a consultant (designer, engineer or project manager), not a contractor'],
        ['small', 'The works are low value, short or simple'],
        ['underground', 'The works are mainly tunnelling or underground'],
        ['dredge', 'The works are dredging or land reclamation'],
        ['operate', 'The contractor will also operate the facility for many years'],
        ['contractorDesign', 'The contractor will do most of the design'],
        ['fixed', 'You need a firm fixed price and date, and the contractor can accept most of the risk'],
        ['mdb', 'A multilateral development bank is funding the project'],
      ];
      return `
        <h1>Which book?</h1>
        <p class="lead">Tick everything that applies. This is a starting point for a conversation with your advisers, not a recommendation to rely on.</p>
        <div id="qs" style="display:grid;gap:8px;max-width:760px">
          ${q.map(([k, t]) => `<label class="check"><input type="checkbox" value="${k}" /> <span>${t}</span></label>`).join('')}
        </div>
        <div class="result" id="chooseResult"></div>`;
    },

    clauses() {
      return `
        <h1>Clause explorer</h1>
        <p class="lead">The 21 clauses of the 2017 General Conditions (Red Book numbering; Yellow and Silver follow it closely). Notes are plain-language summaries, not the contract wording.</p>
        <input type="search" id="clauseSearch" placeholder="Search, e.g. claim, payment, 8.5, defects" aria-label="Search clauses" />
        <div id="clauseList" style="display:grid;gap:10px;margin-top:16px"></div>`;
    },

    calc() {
      const st = load(CALC_KEY, { edition: '2017', start: todayISO(), name: '', actual: {} });
      return `
        <h1>Time-bar calculator</h1>
        <p class="lead">Enter the date the event became known. You get every deadline in the claim and dispute chain. If a step happened earlier than its deadline, enter the actual date, and the later deadlines move to match.</p>
        <div class="row">
          <label class="f">Edition<select id="cEdition">
            ${Object.entries(D.chains).map(([k, c]) => `<option value="${k}" ${st.edition === k ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
          </select></label>
          <label class="f">Claim / event name<input type="text" id="cName" placeholder="e.g. Unforeseen rock at Ch 2+300" value="${esc(st.name)}" /></label>
          <label class="f">Project<select id="cProject">${projectOptions(st.projectId)}</select></label>
          <label class="f"><span id="cStartLabel"></span><input type="date" id="cStart" value="${esc(st.start)}" /></label>
          <button class="btn" id="cReset">Clear actual dates</button>
          <button class="btn primary" id="cTrackAll">Track all deadlines</button>
        </div>
        <div style="margin-top:18px" id="cTable"></div>
        <p class="muted small" style="margin-top:12px">Periods are calendar days. Assumes each step is taken on its last allowed day unless you enter an actual date. Always check the Contract Data and Particular Conditions.</p>`;
    },

    tracker() {
      return `
        <h1>Deadline tracker</h1>
        <p class="lead">Stored only on this computer. Add deadlines here or from the Time-bar calculator, and export them to your calendar.</p>
        <form id="tForm" class="row card" style="margin-bottom:18px">
          <label class="f" style="flex:2">What is due<input type="text" id="tTitle" required placeholder="e.g. Notice of Claim, delayed access" /></label>
          <label class="f">Clause<input type="text" id="tClause" placeholder="20.2.1" style="min-width:90px;width:90px" /></label>
          <label class="f">Project<select id="tProject">${projectOptions('')}</select></label>
          <label class="f">Due date<input type="date" id="tDue" required /></label>
          <button class="btn primary" type="submit">Add</button>
        </form>
        <div class="row" style="margin-bottom:10px;justify-content:space-between">
          <label class="check" style="padding:6px 10px"><input type="checkbox" id="tShowDone" /> Show completed</label>
          <button class="btn" id="tExport">Export to calendar (.ics)</button>
        </div>
        <div id="tList"></div>`;
    },

    limits() {
      return `
        <h1>Other time limits</h1>
        <p class="lead">Common periods in the 2017 General Conditions, outside the claims chain. Pick a start date to see each deadline.</p>
        <div class="row" style="margin-bottom:16px"><label class="f">Start date<input type="date" id="lStart" value="${todayISO()}" /></label></div>
        <div id="lTable"></div>`;
    },

    glossary() {
      return `
        <h1>Glossary</h1>
        <p class="lead">Terms you will meet in FIDIC contracts.</p>
        <input type="search" id="gSearch" placeholder="Filter terms" aria-label="Filter glossary" style="margin-bottom:14px" />
        <dl class="gloss" id="gList"></dl>`;
    },
  };

  // ---------- view behaviours ----------
  const after = {
    home() {
      view.querySelectorAll('[data-go]').forEach((el) => {
        const go = () => show(el.dataset.go);
        el.addEventListener('click', go);
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
    },

    chooser() {
      const box = document.getElementById('qs');
      const out = document.getElementById('chooseResult');
      const book = (id) => D.books.find((b) => b.id === id);
      const render = () => {
        const a = new Set([...box.querySelectorAll('input:checked')].map((i) => i.value));
        if (!a.size) { out.innerHTML = '<div class="empty">Tick at least one statement to see a suggestion.</div>'; return; }
        const picks = [];
        if (a.has('services')) picks.push(['white', 'You are appointing a consultant, not a contractor.']);
        if (a.has('dredge')) picks.push(['blue', 'It is written for dredging and reclamation.']);
        if (a.has('underground')) picks.push(['emerald', 'Ground risk is shared through a Geotechnical Baseline Report.']);
        if (a.has('operate')) picks.push(['gold', 'It covers design, build and a long operation period in one contract.']);
        if (a.has('small') && !a.has('underground') && !a.has('operate')) picks.push(['green', 'Simple, short procedures suit low-value or short works.']);
        const anyConstruction = !a.has('services') || a.size > 1;
        if (anyConstruction && !a.has('dredge') && !a.has('underground') && !a.has('operate') && !a.has('small')) {
          if (a.has('contractorDesign') || a.has('fixed')) {
            if (a.has('fixed')) picks.push(['silver', 'The contractor takes most of the risk for a firm price and completion date.']);
            else picks.push(['yellow', 'The contractor designs, and an Engineer still administers the contract.']);
          } else if (a.has('mdb')) {
            picks.push(['pink', 'Employer design, with the development banks\' harmonised conditions.']);
          } else {
            picks.push(['red', 'The employer designs, and the works are re-measured.']);
          }
        }
        if (a.has('mdb') && !picks.some(([id]) => id === 'pink')) picks.push(['pink', 'Check whether the funding bank requires its harmonised conditions or its own procurement documents.']);
        out.innerHTML = picks.length
          ? `<h2>Suggested</h2><div style="display:grid;gap:10px;max-width:760px">${picks.map(([id, why], i) => {
              const b = book(id);
              return `<div class="card" style="--c:${b.color}"><h3><span class="chip" style="--c:${b.color}"></span>${i === 0 ? '' : 'Also consider: '}${b.name}: ${esc(b.title)}</h3><p>${esc(why)}</p></div>`;
            }).join('')}</div>`
          : '<div class="empty">No clear match. Talk this through with a contracts adviser.</div>';
      };
      box.addEventListener('change', render);
      render();
    },

    clauses() {
      const input = document.getElementById('clauseSearch');
      const list = document.getElementById('clauseList');
      const hl = (text, q) => {
        const safe = esc(text);
        if (!q) return safe;
        const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        return safe.replace(re, '<mark>$1</mark>');
      };
      const render = () => {
        const q = input.value.trim();
        const ql = q.toLowerCase();
        const hits = D.clauses.filter((c) => !ql || [c.no, c.title, c.note, ...c.subs].join(' ').toLowerCase().includes(ql));
        list.innerHTML = hits.length ? hits.map((c) => `
          <div class="card clause-card">
            <div class="clause-no">${esc(c.no)}</div>
            <div>
              <h3>${hl(c.title, q)}</h3>
              <p>${hl(c.note, q)}</p>
              <ul>${c.subs.map((s) => `<li>${hl(s, q)}</li>`).join('')}</ul>
            </div>
          </div>`).join('') : `<div class="empty">No clauses match "${esc(q)}".</div>`;
      };
      input.addEventListener('input', render);
      render();
      input.focus();
    },

    calc() {
      const st = load(CALC_KEY, { edition: '2017', start: todayISO(), name: '', actual: {} });
      const $ = (id) => document.getElementById(id);
      const compute = () => {
        const chain = D.chains[st.edition];
        const rows = [];
        chain.steps.forEach((s, i) => {
          const base = s.from === -1 ? st.start : (rows[s.from].actual || rows[s.from].due);
          const due = addDays(base, s.days);
          const actual = isISO(st.actual[`${st.edition}.${s.key}`]) ? st.actual[`${st.edition}.${s.key}`] : '';
          rows[i] = { ...s, due, actual };
        });
        return rows;
      };
      const title = (r) => `${st.name ? st.name + ': ' : ''}${r.label}`;
      const render = () => {
        save(CALC_KEY, st);
        $('cStartLabel').textContent = D.chains[st.edition].start;
        if (!isISO(st.start)) { $('cTable').innerHTML = '<div class="empty">Enter a start date.</div>'; return; }
        const rows = compute();
        $('cTable').innerHTML = `<table>
          <tr><th>Step</th><th>Clause</th><th>Period</th><th>${'Deadline'}</th><th>Status</th><th>Actual date</th><th></th></tr>
          ${rows.map((r, i) => `<tr>
            <td><strong>${esc(r.label)}</strong> ${r.bar ? '<span class="pill bar">Time bar</span>' : ''}<div class="muted small">${esc(r.note)}</div></td>
            <td class="clause">${esc(r.clause)}</td>
            <td class="small">${r.days} days after ${r.from === -1 ? 'start' : 'step ' + (r.from + 1)}</td>
            <td class="date">${r.earliest ? 'From ' : ''}${fmt(r.due)}</td>
            <td>${r.actual ? '<span class="pill done">Done</span>' : r.earliest ? '<span class="pill ok">Earliest date</span>' : statusPill(r.due)}</td>
            <td><input type="date" data-actual="${r.key}" value="${esc(r.actual)}" aria-label="Actual date for ${esc(r.label)}" /></td>
            <td>${r.earliest ? '' : `<button class="btn sm" data-track="${i}">Track</button>`}</td>
          </tr>`).join('')}</table>`;
        $('cTable').querySelectorAll('[data-actual]').forEach((inp) => inp.addEventListener('change', () => {
          const k = `${st.edition}.${inp.dataset.actual}`;
          if (isISO(inp.value)) st.actual[k] = inp.value; else delete st.actual[k];
          render();
        }));
        $('cTable').querySelectorAll('[data-track]').forEach((btn) => btn.addEventListener('click', () => {
          const r = compute()[+btn.dataset.track];
          tracker.add({ title: title(r), clause: r.clause, due: r.due, projectId: st.projectId || "" });
          btn.textContent = 'Tracked'; btn.disabled = true;
        }));
      };
      $('cEdition').addEventListener('change', (e) => { st.edition = e.target.value; render(); });
      $('cStart').addEventListener('change', (e) => { st.start = e.target.value; render(); });
      $('cName').addEventListener('input', (e) => { st.name = e.target.value; save(CALC_KEY, st); });
      $('cProject').addEventListener('change', (e) => { st.projectId = e.target.value; save(CALC_KEY, st); });
      $('cReset').addEventListener('click', () => { st.actual = {}; render(); });
      $('cTrackAll').addEventListener('click', () => {
        if (!isISO(st.start)) return;
        const rows = compute().filter((r) => !r.actual && !r.earliest);
        rows.forEach((r) => tracker.add({ title: title(r), clause: r.clause, due: r.due, projectId: st.projectId || "" }));
        $('cTrackAll').textContent = `Tracked ${rows.length}`;
        setTimeout(() => { const b = $('cTrackAll'); if (b) b.textContent = 'Track all deadlines'; }, 1800);
      });
      render();
    },

    tracker() {
      const $ = (id) => document.getElementById(id);
      const render = () => {
        const showDone = $('tShowDone').checked;
        const items = tracker.all().filter((i) => showDone || !i.done).sort((a, b) => a.due.localeCompare(b.due));
        $('tList').innerHTML = items.length ? `<table>
          <tr><th style="width:36px"></th><th>Due</th><th>Item</th><th>Project</th><th>Clause</th><th>Status</th><th></th></tr>
          ${items.map((i) => `<tr>
            <td><input type="checkbox" data-done="${i.id}" ${i.done ? 'checked' : ''} aria-label="Mark done" /></td>
            <td class="date">${fmt(i.due)}</td>
            <td>${esc(i.title)}</td>
            <td>${esc(projectName(i.projectId))}</td>
            <td class="clause">${esc(i.clause || '')}</td>
            <td>${statusPill(i.due, i.done)}</td>
            <td><button class="btn sm" data-del="${i.id}">Delete</button></td></tr>`).join('')}</table>`
          : '<div class="empty">Nothing to show.</div>';
        $('tList').querySelectorAll('[data-done]').forEach((cb) => cb.addEventListener('change', () => {
          tracker.set(tracker.all().map((i) => (i.id === cb.dataset.done ? { ...i, done: cb.checked } : i)));
          render();
        }));
        $('tList').querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
          const item = tracker.all().find((i) => i.id === b.dataset.del);
          if (!item) return;
          ask(`Delete "${item.title}"?`, { detail: 'The deadline is removed from the tracker.', ok: 'Delete', danger: true }).then((yes) => {
            if (yes) { tracker.set(tracker.all().filter((i) => i.id !== item.id)); render(); toast('Deadline deleted'); }
          });
        }));
      };
      $('tForm').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!isISO($('tDue').value)) return;
        tracker.add({ title: $('tTitle').value.trim(), clause: $('tClause').value.trim(), due: $('tDue').value, projectId: $('tProject').value });
        e.target.reset();
        render();
      });
      $('tShowDone').addEventListener('change', render);
      $('tExport').addEventListener('click', () => exportICS(tracker.all().filter((i) => !i.done)));
      render();
    },

    limits() {
      const inp = document.getElementById('lStart');
      const render = () => {
        const ok = isISO(inp.value);
        document.getElementById('lTable').innerHTML = `<table>
          <tr><th>Clause</th><th>What</th><th>Period</th><th>Deadline</th></tr>
          ${D.limits.map((l) => `<tr><td class="clause">${esc(l.clause)}</td><td>${esc(l.what)}</td>
            <td class="small">${l.days} days after ${esc(l.after)}</td>
            <td class="date">${ok ? fmt(addDays(inp.value, l.days)) : '-'}</td></tr>`).join('')}</table>`;
      };
      inp.addEventListener('change', render);
      render();
    },

    glossary() {
      const inp = document.getElementById('gSearch');
      const render = () => {
        const q = inp.value.trim().toLowerCase();
        const hits = D.glossary.filter(([t, d]) => !q || (t + ' ' + d).toLowerCase().includes(q));
        document.getElementById('gList').innerHTML = hits.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')
          || '<dd style="grid-column:1/-1" class="muted">No matching terms.</dd>';
      };
      inp.addEventListener('input', render);
      render();
    },
  };

  // ---------- calendar export ----------
  function exportICS(items) {
    if (!items.length) { toast('There are no open deadlines to export.'); return; }
    const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FIDIC Companion//EN', 'CALSCALE:GREGORIAN'];
    items.forEach((i) => {
      const d = i.due.replace(/-/g, '');
      const end = addDays(i.due, 1).replace(/-/g, '');
      lines.push('BEGIN:VEVENT', `UID:${i.id}@fidic-companion`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${end}`,
        `SUMMARY:${icsEsc(`[FIDIC ${i.clause || ''}] ${i.title}`)}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(i.title)}`, 'TRIGGER:-P7D', 'END:VALARM',
        'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fidic-deadlines.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`Exported ${items.length} deadline(s) to a calendar file`);
  }

  // ---------- routing ----------
  function show(name, keepScroll) {
    let [base, arg] = String(name).split(':');
    if (!views[base]) { base = 'home'; arg = undefined; name = 'home'; }
    current = name;
    const navName = base === 'project' ? 'projects' : base;
    document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === navName));
    const top = view.parentElement.scrollTop;
    view.innerHTML = views[base](arg);
    const navBtn = document.querySelector(`#nav button[data-view="${navName}"]`);
    document.getElementById('crumb').textContent = navBtn ? navBtn.firstChild.textContent.trim() : '';
    after[base]?.(arg);
    view.parentElement.scrollTop = keepScroll ? top : 0;
    if (location.hash.slice(1) !== name) location.hash = name;
  }
  document.getElementById('nav').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-view]');
    if (b) show(b.dataset.view);
  });

  // External links (opened in the system browser via the main process).
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ext]');
    if (!a) return;
    e.preventDefault();
    if (window.fidic) window.fidic.openExternal(a.dataset.ext);
    else window.open(a.dataset.ext, '_blank', 'noopener');
  });

  // ---------- sidebar and menu commands ----------
  const SIDEBAR_KEY = 'fidic.sidebar.hidden';
  const sideToggle = document.getElementById('sideToggle');
  const setSidebar = (hidden) => {
    document.body.classList.toggle('sidebar-hidden', hidden);
    sideToggle.setAttribute('aria-expanded', String(!hidden));
    sideToggle.title = hidden ? 'Show Sidebar (Ctrl+Alt+S)' : 'Hide Sidebar (Ctrl+Alt+S)';
    localStorage.setItem(SIDEBAR_KEY, hidden ? '1' : '');
  };
  setSidebar(!!localStorage.getItem(SIDEBAR_KEY));
  const toggleSidebar = () => setSidebar(!document.body.classList.contains('sidebar-hidden'));
  sideToggle.addEventListener('click', toggleSidebar);
  const commands = {
    toggleSidebar,
    go: (v) => show(v),
    newProject: () => { show('projects'); document.getElementById('pNew')?.click(); },
    exportBackup: () => { show('projects'); document.getElementById('pExport')?.click(); },
    importBackup: () => { show('projects'); document.getElementById('pImport')?.click(); },
    exportCalendar: () => exportICS(tracker.all().filter((i) => !i.done)),
  };
  if (window.fidic && window.fidic.onMenu) window.fidic.onMenu((cmd, arg) => commands[cmd]?.(arg));

  updateBadge();
  let current = '';
  // Let feature modules (projects.js) register their views.
  (window.FIDIC_EXT || []).forEach((fn) => fn({ D, views, after, show, esc, fmt, addDays, todayISO, isISO, daysUntil, statusPill, tracker, load, save, uid, updateBadge, ask, toast }));
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== current) show(h); });
  show(location.hash.slice(1) || 'home');
})();
