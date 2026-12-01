// Projects, contracts and supervision reports.
// Registers its views with app.js through window.FIDIC_EXT.
(window.FIDIC_EXT = window.FIDIC_EXT || []).push((ctx) => {
  'use strict';
  const { D, views, after, show, esc, fmt, addDays, todayISO, isISO, daysUntil, statusPill, tracker, load, save, uid, updateBadge, ask, toast } = ctx;
  const KEY = 'fidic.projects.v1';
  const desktop = !!(window.fidic && window.fidic.attachFiles);

  // ---------- store ----------
  const all = () => load(KEY, []);
  const setAll = (list) => save(KEY, list);
  const get = (id) => all().find((p) => p.id === id);
  const put = (proj) => setAll(all().map((p) => (p.id === proj.id ? proj : p)));

  // ---------- field specs ----------
  const STATUS = ['Tendering', 'Pre-construction', 'In construction', 'Defects period', 'Completed', 'On hold'];
  // A ['section', 'Heading'] entry starts a new group in the form.
  const projectFields = [
    ['section', 'Project'],
    ['name', 'Project name', 'text', { required: true, wide: true }],
    ['code', 'Project code', 'text'],
    ['status', 'Status', 'select', { options: STATUS }],
    ['location', 'Location / Site', 'text'],
    ['description', 'Scope of the Works', 'textarea', { wide: true, placeholder: 'What is being built, main quantities' }],
    ['section', 'Parties'],
    ['employer', 'Employer', 'text'],
    ['contractor', 'Main Contractor', 'text'],
    ['engineer', 'Engineer (Sub-Clause 3.1)', 'text'],
    ['engineerRep', "Engineer's Representative (3.3 / 3.2)", 'text'],
    ['funding', 'Funding / lender', 'text', { placeholder: 'e.g. EBRD loan, state budget' }],
    ['section', 'Budget and programme'],
    ['budget', 'Project budget', 'number'],
    ['currency', 'Currency', 'text', { placeholder: 'EUR' }],
    ['startDate', 'Start date', 'date'],
    ['plannedCompletion', 'Planned completion', 'date'],
    ['notes', 'Notes', 'textarea', { wide: true }],
  ];
  const contractFields = [
    ['section', 'Contract'],
    ['title', 'Contract title', 'text', { required: true, wide: true }],
    ['number', 'Contract number', 'text'],
    ['book', 'FIDIC form', 'select', { options: D.books.map((b) => [b.id, `${b.name} (${b.title})`]).concat([['other', 'Other / bespoke']]) }],
    ['edition', 'Edition', 'select', { options: [['2017', '2017 (2nd ed.)'], ['1999', '1999 (1st ed.)'], ['other', 'Other']] }],
    ['governingLaw', 'Governing law (1.4)', 'text'],
    ['language', 'Ruling language (1.4)', 'text', { placeholder: 'English' }],
    ['section', 'Parties'],
    ['employer', 'Employer', 'text'],
    ['contractor', 'Contractor', 'text'],
    ['engineer', "Engineer / Employer's Representative", 'text'],
    ['section', 'Price and security'],
    ['value', 'Accepted Contract Amount', 'number'],
    ['currency', 'Currency', 'text', { placeholder: 'EUR' }],
    ['perfSecurityPct', 'Performance Security (% of ACA)', 'number', { min: 0, max: 100 }],
    ['advancePct', 'Advance payment (% of ACA)', 'number', { min: 0, max: 100 }],
    ['retentionPct', 'Retention rate (%)', 'number', { min: 0, max: 100 }],
    ['retentionLimitPct', 'Retention limit (% of ACA)', 'number', { min: 0, max: 100 }],
    ['delayDamages', 'Delay damages (per day)', 'text'],
    ['maxDelayDamages', 'Maximum delay damages', 'text', { placeholder: 'e.g. 10% of ACA' }],
    ['section', 'Key dates'],
    ['loaDate', 'Letter of Acceptance received', 'date'],
    ['signedDate', 'Contract Agreement signed', 'date'],
    ['perfSecurityDate', 'Performance Security delivered', 'date'],
    ['noticeDate', 'Notice of Commencement Date given', 'date'],
    ['commencement', 'Commencement Date', 'date'],
    ['programmeDate', 'Initial programme submitted', 'date'],
    ['tfcDays', 'Time for Completion (days)', 'number'],
    ['dnpDays', 'Defects Notification Period (days)', 'number', { placeholder: '365' }],
    ['section', 'Disputes and insurance'],
    ['daabType', 'DAAB / DAB', 'select', { options: [['', 'Not set'], ['standing', 'Standing'], ['adhoc', 'Ad hoc']] }],
    ['daabMembers', 'DAAB members', 'text', { wide: true }],
    ['daabDate', 'DAAB appointed', 'date'],
    ['arbitration', 'Arbitration rules / seat', 'text', { placeholder: 'ICC, Geneva' }],
    ['insuranceDate', 'Evidence of insurances given', 'date'],
    ['notes', 'Key Particular Conditions / notes', 'textarea', { wide: true }],
  ];
  const REPORT_TYPES = [['progress', "Contractor's monthly progress report (4.20 / 4.21)"], ['supervision', "Engineer's supervision report"]];
  const reportFields = [
    ['section', 'Report'],
    ['type', 'Report type', 'select', { options: REPORT_TYPES, wide: true }],
    ['number', 'Report no.', 'text'],
    ['date', 'Report date', 'date', { required: true }],
    ['periodFrom', 'Period from', 'date'],
    ['periodTo', 'Period to', 'date'],
    ['author', 'Prepared by', 'text'],
    ['contractId', 'Contract', 'select', { options: [] }],
    ['weather', 'Weather / site conditions', 'text', { wide: true }],
    ['section', '(a) and (h) Progress'],
    ['planned', 'Planned progress (%)', 'number', { min: 0, max: 100 }],
    ['actual', 'Actual progress (%)', 'number', { min: 0, max: 100 }],
    ['works', 'Progress of design, documents, procurement, construction, testing', 'textarea', { wide: true }],
    ['issues', 'Events that could delay completion', 'textarea', { wide: true }],
    ['mitigation', 'Measures taken or proposed to overcome delays', 'textarea', { wide: true }],
    ['section', '(c) Plant and Materials'],
    ['plant', 'Manufacture and delivery (manufacturer, location, % progress, dates)', 'textarea', { wide: true }],
    ['section', "(d) Contractor's Personnel and Equipment"],
    ['workforce', 'Personnel on site (by category)', 'text', { wide: true }],
    ['equipment', 'Equipment on site (by type)', 'text', { wide: true }],
    ['section', '(e) Quality'],
    ['quality', 'Quality documents, inspections, test results, certificates', 'textarea', { wide: true }],
    ['section', '(f) Variations and Notices'],
    ['variations', 'Variations instructed or proposed', 'textarea', { wide: true }],
    ['notices', 'Notices and claims given (20.2 / 20.1)', 'textarea', { wide: true }],
    ['section', '(g) Health, safety, environment'],
    ['hseStats', 'Safety statistics (hours worked, incidents, lost-time injuries)', 'text', { wide: true }],
    ['hse', 'Hazardous incidents and safety activities', 'textarea', { wide: true }],
    ['environment', 'Environmental and public relations', 'textarea', { wide: true }],
    ['section', 'Other'],
    ['instructions', 'Instructions given / received', 'textarea', { wide: true }],
    ['next', 'Planned for next period', 'textarea', { wide: true }],
  ];
  const dataFields = (fields) => fields.filter((f) => f[0] !== 'section');

  function formHTML(id, fields, data, title) {
    const input = ([k, label, type, o = {}]) => {
      if (k === 'section') return `<div class="form-section wide">${esc(label)}</div>`;
      const v = data[k] ?? '';
      const attrs = `name="${k}" id="f_${k}" ${o.required ? 'required' : ''} ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ''}`;
      let el;
      if (type === 'textarea') el = `<textarea ${attrs} rows="3">${esc(v)}</textarea>`;
      else if (type === 'select') el = `<select ${attrs}>${o.options.map((op) => { const [val, txt] = Array.isArray(op) ? op : [op, op]; return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(txt)}</option>`; }).join('')}</select>`;
      else el = `<input type="${type}" ${attrs} value="${esc(v)}" ${type === 'number' ? `step="any" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''}` : ''} />`;
      return `<label class="f ${o.wide ? 'wide' : ''}">${esc(label)}${o.required ? ' *' : ''}${el}</label>`;
    };
    return `<form id="${id}" class="card form-grid">
      <h3 class="wide">${esc(title)}</h3>
      ${fields.map(input).join('')}
      <div class="wide row" style="justify-content:flex-end"><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary" type="submit">Save</button></div>
    </form>`;
  }
  const readForm = (form, fields) => Object.fromEntries(dataFields(fields).map(([k, , type]) => {
    const v = form.elements[k].value.trim();
    return [k, type === 'number' ? (v === '' ? '' : Number(v)) : v];
  }));

  // ---------- attachments ----------
  const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
  function filesHTML(files, owner) {
    const list = (files || []).map((f, i) => `<li><a data-open="${esc(f.stored)}" tabindex="0">${esc(f.name)}</a> <span class="muted small">${size(f.size)}</span>
      <button class="btn sm link-btn" data-unattach="${owner}|${i}">Remove</button></li>`).join('');
    return `<div class="files">
      ${list ? `<ul>${list}</ul>` : '<div class="muted small">No files attached.</div>'}
      ${desktop ? `<button class="btn sm" data-attach="${owner}">+ Attach files</button>` : '<div class="muted small">Attaching files works in the desktop app.</div>'}
    </div>`;
  }

  // ---------- UI state ----------
  const ui = { tab: 'contracts', editing: null, openReport: null };
  const hasNum = (v) => v !== '' && v != null;
  const pct = (v) => (hasNum(v) ? `${v}%` : '—');
  const progressBar = (planned, actual) => {
    if (!hasNum(planned) && !hasNum(actual)) return '';
    const p = Number(planned) || 0, a = Number(actual) || 0;
    const behind = a < p;
    return `<div class="progress" title="Planned ${p}% / actual ${a}%"><div class="planned" style="width:${Math.min(p, 100)}%"></div><div class="actual ${behind ? 'behind' : ''}" style="width:${Math.min(a, 100)}%"></div></div>`;
  };
  const latestReport = (p) => [...(p.reports || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const bookOf = (id) => D.books.find((b) => b.id === id);

  // ---------- Projects list ----------
  views.projects = () => {
    const list = all();
    const editing = ui.editing && ui.editing.type === 'project' && !ui.editing.id;
    return `
      <div class="row" style="justify-content:space-between;align-items:center">
        <div><h1>Projects</h1><p class="lead" style="margin-bottom:0">Keep each project's contracts, supervision reports and deadlines together.</p></div>
        <div class="row">
          <button class="btn" id="pExport">Export backup</button>
          <label class="btn" style="cursor:pointer">Import backup<input type="file" id="pImport" accept=".json,application/json" hidden /></label>
          <button class="btn primary" id="pNew">+ New project</button>
        </div>
      </div>
      <div style="margin-top:18px">${editing ? formHTML('projForm', projectFields, { status: 'In construction' }, 'New project') : ''}</div>
      ${list.length ? `<div class="grid" style="margin-top:14px">${list.map((p) => {
        const r = latestReport(p);
        const open = tracker.all().filter((t) => t.projectId === p.id && !t.done);
        const urgent = open.filter((t) => daysUntil(t.due) <= 7).length;
        return `<div class="card link" data-proj="${esc(p.id)}" tabindex="0" role="button">
          <div class="row" style="justify-content:space-between"><h3>${esc(p.name)}</h3><span class="pill done">${esc(p.status || '')}</span></div>
          <p class="small">${[p.code, p.location].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</p>
          ${r && (hasNum(r.actual) || hasNum(r.planned)) ? `<div class="small muted" style="margin-top:10px">Progress (report ${esc(r.date ? fmt(r.date) : '')}): ${esc(pct(r.actual))} of ${esc(pct(r.planned))} planned</div>${progressBar(r.planned, r.actual)}` : ''}
          <div class="small" style="margin-top:10px">${(p.contracts || []).length} contract(s) · ${(p.reports || []).length} report(s) · ${open.length} open deadline(s)
            ${urgent ? ` <span class="pill over">${urgent} urgent</span>` : ''}</div>
        </div>`;
      }).join('')}</div>` : (editing ? '' : '<div class="empty" style="margin-top:18px">No projects yet. Click "New project" to add one.</div>')}`;
  };
  after.projects = () => {
    const $ = (id) => document.getElementById(id);
    $('pNew').addEventListener('click', () => { ui.editing = { type: 'project' }; show('projects'); });
    bindCancel();
    const f = $('projForm');
    if (f) {
      f.elements.name.focus();
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const p = { id: uid(), created: new Date().toISOString(), contracts: [], reports: [], ...readForm(f, projectFields) };
        setAll([...all(), p]);
        ui.editing = null; ui.tab = 'contracts';
        show(`project:${p.id}`);
      });
    }
    document.querySelectorAll('[data-proj]').forEach((el) => {
      const go = () => { ui.tab = 'contracts'; ui.editing = null; show(`project:${el.dataset.proj}`); };
      el.addEventListener('click', go);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
    $('pExport').addEventListener('click', () => {
      const data = { app: 'fidic-companion', version: 1, exported: new Date().toISOString(), projects: all(), tracker: tracker.all() };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = `fidic-backup-${todayISO()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('pImport').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (data.app !== 'fidic-companion' || !Array.isArray(data.projects)) throw new Error('Not a FIDIC Companion backup file.');
        const ids = new Set(all().map((p) => p.id));
        const newP = data.projects.filter((p) => p && p.id && !ids.has(p.id));
        const tIds = new Set(tracker.all().map((t) => t.id));
        const newT = (data.tracker || []).filter((t) => t && t.id && isISO(t.due) && !tIds.has(t.id));
        setAll([...all(), ...newP]);
        tracker.set([...tracker.all(), ...newT]);
        toast(`Imported ${newP.length} project(s) and ${newT.length} deadline(s). Attached files are not part of a backup.`);
        show('projects');
      } catch (err) { toast(`Couldn't import: ${err.message}`, 'error'); }
    });
  };

  // ---------- Project detail ----------
  views.project = (id) => {
    const p = get(id);
    if (!p) return '<div class="empty">Project not found. <a data-go-projects tabindex="0">Back to projects</a></div>';
    const ed = ui.editing;
    const tab = ui.tab;
    const tabs = [['contracts', `Contracts (${(p.contracts || []).length})`], ['reports', `Supervision reports (${(p.reports || []).length})`], ['deadlines', `Deadlines (${tracker.all().filter((t) => t.projectId === p.id && !t.done).length})`]];
    const money = (v, cur) => (has(v) ? `${Number(v).toLocaleString()} ${cur || ''}`.trim() : '');
    const info = [['Code', p.code], ['Status', p.status], ['Location', p.location], ['Employer', p.employer], ['Contractor', p.contractor], ['Engineer', p.engineer],
      ["Engineer's Rep.", p.engineerRep], ['Funding', p.funding], ['Budget', money(p.budget, p.currency)],
      ['Start', p.startDate && fmt(p.startDate)], ['Planned completion', p.plannedCompletion && fmt(p.plannedCompletion)]].filter(([, v]) => v);
    return `
      <a class="back" data-go-projects tabindex="0">← All projects</a>
      ${ed && ed.type === 'project' && ed.id ? formHTML('projForm', projectFields, p, 'Edit project') : `
      <div class="row" style="justify-content:space-between;align-items:flex-start;margin-top:6px">
        <div><h1>${esc(p.name)}</h1>
          <dl class="info">${info.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
          ${p.description ? `<p class="pre" style="max-width:760px">${esc(p.description)}</p>` : ''}
          ${p.notes ? `<p class="muted small pre" style="max-width:760px">${esc(p.notes)}</p>` : ''}
        </div>
        <div class="row"><button class="btn" data-edit-project>Edit</button><button class="btn danger" data-del-project>Delete</button></div>
      </div>`}
      <div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
      <div id="tabBody">${tab === 'contracts' ? contractsTab(p) : tab === 'reports' ? reportsTab(p) : deadlinesTab(p)}</div>`;
  };

  function contractKeyDates(c) {
    const out = [];
    if (isISO(c.loaDate)) out.push(['Performance Security due', '4.2', addDays(c.loaDate, 28)]);
    if (isISO(c.loaDate) && !isISO(c.commencement)) out.push(['Latest Commencement Date (if not stated)', '8.1', addDays(c.loaDate, 42)]);
    if (isISO(c.commencement)) out.push(['Initial programme due (approx.)', '8.3', addDays(c.commencement, 28)]);
    if (isISO(c.commencement) && Number(c.tfcDays) > 0) {
      const comp = addDays(c.commencement, Number(c.tfcDays));
      out.push(['Time for Completion expires', '8.2', comp]);
      if (Number(c.dnpDays) > 0) {
        const dnp = addDays(comp, Number(c.dnpDays));
        out.push(['Defects Notification Period expires (if taken over on time)', '11.1', dnp]);
        out.push(['Performance Certificate due', '11.9', addDays(dnp, 28)]);
      }
    }
    return out;
  }

  // ---------- FIDIC compliance checks ----------
  // Each check: [status, text, clause]. status: ok | warn | miss | info.
  const days = (a, b) => daysUntil(b) - daysUntil(a); // b - a in days
  const has = (v) => v !== undefined && v !== null && String(v).trim() !== '';
  function deadlineCheck(out, label, clause, base, actual, limit, baseName) {
    if (!isISO(base)) return;
    const due = addDays(base, limit);
    if (isISO(actual)) {
      const d = days(base, actual);
      out.push(d <= limit
        ? ['ok', `${label}: done ${d} days after ${baseName} (limit ${limit})`, clause]
        : ['warn', `${label}: ${d} days after ${baseName}, ${d - limit} days late (limit ${limit})`, clause]);
    } else if (due < todayISO()) out.push(['warn', `${label}: no date recorded, deadline was ${fmt(due)}`, clause]);
    else out.push(['info', `${label}: due by ${fmt(due)} (${limit} days after ${baseName})`, clause]);
  }

  function contractChecks(c) {
    const out = [];
    const b = bookOf(c.book);
    const ed = c.edition;
    if (ed === 'other' || c.book === 'other') {
      out.push(['info', 'Bespoke form or edition: timing checks use the FIDIC defaults and may not apply.', '']);
    }
    const e17 = ed !== '1999';
    // Contract Data / Appendix to Tender completeness
    const needEngineer = ['red', 'yellow', 'pink', 'emerald'].includes(c.book);
    const req = [['employer', 'Employer'], ['contractor', 'Contractor'], ['value', 'Accepted Contract Amount'], ['currency', 'currency'],
      ['loaDate', 'Letter of Acceptance date'], ['tfcDays', 'Time for Completion'], ['dnpDays', 'Defects Notification Period'],
      ['delayDamages', 'delay damages rate'], ['maxDelayDamages', 'maximum delay damages'], ['perfSecurityPct', 'Performance Security amount'],
      ['governingLaw', 'governing law'], ['language', 'ruling language'], ['daabType', e17 ? 'DAAB type' : 'DAB type']];
    if (needEngineer) req.push(['engineer', 'Engineer']);
    const missing = req.filter(([k]) => !has(c[k])).map(([, t]) => t);
    out.push(missing.length
      ? ['miss', `${e17 ? 'Contract Data' : 'Appendix to Tender'} incomplete: ${missing.join(', ')}`, e17 ? 'Contract Data' : 'Appendix']
      : ['ok', `${e17 ? 'Contract Data' : 'Appendix to Tender'} items recorded`, e17 ? 'Contract Data' : 'Appendix']);
    if (b) out.push(['info', `${b.name}: design by ${b.design.toLowerCase()}; administered by ${b.admin.toLowerCase()}. Check this matches who actually designs.`, '']);

    // Timing rules after the Letter of Acceptance
    deadlineCheck(out, 'Contract Agreement signed', '1.6', c.loaDate, c.signedDate, e17 ? 35 : 28, 'the Letter of Acceptance');
    deadlineCheck(out, 'Performance Security delivered', '4.2', c.loaDate, c.perfSecurityDate, 28, 'the Letter of Acceptance');
    if (isISO(c.loaDate) && isISO(c.commencement)) {
      const d = days(c.loaDate, c.commencement);
      out.push(d <= 42 ? ['ok', `Commencement Date ${d} days after the Letter of Acceptance (limit 42 unless stated otherwise)`, '8.1']
        : ['warn', `Commencement Date ${d} days after the Letter of Acceptance; default limit is 42. Check the Particular Conditions.`, '8.1']);
    }
    if (isISO(c.noticeDate) && isISO(c.commencement)) {
      const d = days(c.noticeDate, c.commencement);
      out.push(d >= 14 ? ['ok', `Notice of the Commencement Date given ${d} days ahead (minimum 14)`, '8.1']
        : ['warn', `Notice of the Commencement Date given only ${d} days ahead; at least 14 are required`, '8.1']);
    } else if (isISO(c.commencement)) out.push(['miss', 'Record the date the Engineer gave Notice of the Commencement Date (at least 14 days before it)', '8.1']);
    deadlineCheck(out, 'Initial programme submitted', '8.3', c.noticeDate, c.programmeDate, 28, 'the Notice of Commencement');
    if (e17) deadlineCheck(out, 'DAAB appointed jointly', '21.1', c.loaDate, c.daabDate, 28, 'the Letter of Acceptance');
    else if (!isISO(c.daabDate)) out.push(['info', c.book === 'red' ? 'Red Book 1999: the DAB is appointed by the date in the Appendix to Tender.' : 'The DAB may be ad hoc; it is appointed after a dispute is notified.', '20.2']);
    if (!isISO(c.insuranceDate)) out.push(['miss', `Record when evidence of the required insurances was given (period in the ${e17 ? 'Contract Data' : 'Appendix to Tender'})`, e17 ? '19.1' : '18.1']);
    else out.push(['ok', `Evidence of insurances given ${fmt(c.insuranceDate)}`, e17 ? '19.1' : '18.1']);
    if (has(c.retentionPct) && !has(c.retentionLimitPct)) out.push(['warn', 'Retention rate set without a limit of retention', '14.3']);
    if (Number(c.advancePct) > 0) out.push(['info', 'Advance payment: paid only after the Advance Payment Guarantee and Performance Security are received', '14.2']);
    return out;
  }

  const IMG = /\.(jpe?g|png|heic|gif|webp|bmp|tiff?)$/i;
  function reportChecks(p, r) {
    const c = (p.contracts || []).find((x) => x.id === r.contractId) || (p.contracts || [])[0];
    const e17 = !c || c.edition !== '1999';
    const sc = e17 ? '4.20' : '4.21';
    const photos = (r.files || []).filter((f) => IMG.test(f.name)).length;
    const out = [
      [has(r.works) ? 'ok' : 'miss', '(a) Progress of design, Contractor\'s Documents, procurement, manufacture, construction, testing'],
      [photos ? 'ok' : 'miss', `(b) Photographs showing the status of the works${photos ? ` (${photos} attached)` : ' (attach photos)'}`],
      [has(r.plant) ? 'ok' : 'miss', '(c) Manufacture of main Plant and Materials: manufacturer, location, progress, dates (write "n/a" if none)'],
      [has(r.workforce) && has(r.equipment) ? 'ok' : 'miss', '(d) Records of Contractor\'s Personnel and Equipment'],
      [has(r.quality) ? 'ok' : 'miss', '(e) Quality documents, inspection reports, test results'],
      [has(r.variations) || has(r.notices) ? 'ok' : 'miss', e17 ? '(f) List of Variations and of Notices given under 20.2' : '(f) List of notices given under 2.5 and 20.1'],
      [has(r.hseStats) && (has(r.hse) || has(r.environment)) ? 'ok' : 'miss', '(g) Health and safety statistics, hazardous incidents, environment and public relations'],
      [has(r.planned) && has(r.actual) && (has(r.issues) || has(r.mitigation)) ? 'ok' : 'miss', '(h) Actual against planned progress, events that could delay completion, measures to recover'],
    ].map(([s, t]) => [s, t, sc]);
    if (isISO(r.periodTo) && isISO(r.date)) {
      const d = days(r.periodTo, r.date);
      out.push(d <= 7 && d >= 0 ? ['ok', `Issued ${d} day(s) after the period ended (limit 7)`, sc]
        : d < 0 ? ['warn', 'Report date is before the end of its period', sc]
        : ['warn', `Issued ${d} days after the period ended; due within 7`, sc]);
    }
    if (isISO(r.periodTo) && addDays(r.periodTo, 1).slice(8) !== '01') out.push(['info', 'Progress reports normally cover calendar months; this period does not end on a month end', sc]);
    const prev = (p.reports || []).filter((x) => x.id !== r.id && isISO(x.periodTo) && x.periodTo < (r.periodFrom || r.date)).sort((a, b) => b.periodTo.localeCompare(a.periodTo))[0];
    if (prev && isISO(r.periodFrom) && addDays(prev.periodTo, 1) !== r.periodFrom) out.push(['warn', `Gap or overlap with report ${prev.number || ''}: it ended ${fmt(prev.periodTo)}`, sc]);
    return out;
  }

  const ICON = { ok: '✓', warn: '!', miss: '○', info: 'i' };
  const LABEL = { ok: 'Meets', warn: 'Check', miss: 'Missing', info: 'Note' };
  function checksHTML(items, title, open) {
    const ok = items.filter((i) => i[0] === 'ok').length;
    const bad = items.filter((i) => i[0] === 'warn' || i[0] === 'miss').length;
    return `<details class="checks" ${open ? 'open' : ''}>
      <summary><span class="checks-title">${esc(title)}</span>
        <span class="checks-score ${bad ? 'has-issues' : 'clean'}">${ok} met · ${bad} to review</span></summary>
      <ul>${items.map(([s, t, cl]) => `<li class="ck ${s}"><span class="ck-icon" aria-hidden="true">${ICON[s]}</span><span class="sr-only">${LABEL[s]}: </span><span class="ck-text">${esc(t)}</span>${cl ? `<span class="clause">${esc(cl)}</span>` : ''}</li>`).join('')}</ul>
    </details>`;
  }
  const reportScore = (p, r) => { const it = reportChecks(p, r).slice(0, 8); return `${it.filter((i) => i[0] === 'ok').length}/8`; };

  function contractsTab(p) {
    const ed = ui.editing;
    const form = ed && ed.type === 'contract'
      ? formHTML('conForm', contractFields, ed.id ? p.contracts.find((c) => c.id === ed.id) : { edition: '2017', book: 'red', employer: p.employer, contractor: p.contractor, dnpDays: 365 }, ed.id ? 'Edit contract' : 'Add contract')
      : '';
    return `
      <div class="row" style="justify-content:flex-end;margin-bottom:12px"><button class="btn primary" data-new-contract>+ Add contract</button></div>
      ${form}
      ${(p.contracts || []).length ? p.contracts.map((c) => {
        const b = bookOf(c.book);
        const kd = contractKeyDates(c);
        return `<div class="card contract" style="--c:${b ? b.color : '#9aa4b1'}">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div><h3>${b ? `<span class="chip" style="--c:${b.color}"></span>` : ''}${esc(c.title)}</h3>
              <div class="muted small">${[c.number, b ? `${b.name}, ${c.edition}` : 'Bespoke form', c.value !== '' && c.value != null ? `${Number(c.value).toLocaleString()} ${c.currency || ''}` : ''].filter(Boolean).map(esc).join(' · ')}</div>
            </div>
            <div class="row"><button class="btn sm" data-edit-contract="${c.id}">Edit</button><button class="btn sm danger" data-del-contract="${c.id}">Delete</button></div>
          </div>
          <dl class="info" style="margin-top:10px">
            ${[['Employer', c.employer], ['Contractor', c.contractor], ['Engineer', c.engineer], ['Letter of Acceptance', c.loaDate && fmt(c.loaDate)], ['Signed', c.signedDate && fmt(c.signedDate)], ['Commencement', c.commencement && fmt(c.commencement)], ['Time for Completion', c.tfcDays && `${c.tfcDays} days`], ['DNP', c.dnpDays && `${c.dnpDays} days`],
              ['Performance Security', has(c.perfSecurityPct) && `${c.perfSecurityPct}%`], ['Advance payment', has(c.advancePct) && `${c.advancePct}%`], ['Retention', has(c.retentionPct) && `${c.retentionPct}%${has(c.retentionLimitPct) ? `, limit ${c.retentionLimitPct}%` : ''}`],
              ['Delay damages', c.delayDamages && `${c.delayDamages}${c.maxDelayDamages ? ` (max ${c.maxDelayDamages})` : ''}`], ['DAAB', [c.daabType === 'adhoc' ? 'Ad hoc' : c.daabType === 'standing' ? 'Standing' : '', c.daabMembers].filter(Boolean).join(': ')], ['Arbitration', c.arbitration], ['Law / language', [c.governingLaw, c.language].filter(Boolean).join(' / ')]].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}
          </dl>
          ${c.notes ? `<p class="small" style="white-space:pre-wrap">${esc(c.notes)}</p>` : ''}
          ${kd.length ? `<h4>Key dates</h4><table class="compact"><tr><th>Event</th><th>Clause</th><th>Date</th><th>Status</th></tr>
            ${kd.map(([t, cl, d]) => `<tr><td>${esc(t)}</td><td class="clause">${cl}</td><td class="date">${fmt(d)}</td><td>${statusPill(d)}</td></tr>`).join('')}</table>
            <button class="btn sm" style="margin-top:8px" data-track-contract="${c.id}">Add key dates to tracker</button>` : '<p class="muted small">Enter the Commencement Date and Time for Completion to see key dates.</p>'}
          ${checksHTML(contractChecks(c), 'FIDIC check', true)}
          <h4>Contract documents</h4>${filesHTML(c.files, `contract:${c.id}`)}
        </div>`;
      }).join('') : (form ? '' : '<div class="empty">No contracts yet.</div>')}`;
  }

  function reportsTab(p) {
    const ed = ui.editing;
    const reports = [...(p.reports || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    let form = '';
    if (ed && ed.type === 'report') {
      const fields = reportFields.map((f) => (f[0] === 'contractId' ? [f[0], f[1], f[2], { options: [['', '(all / not specific)'], ...(p.contracts || []).map((c) => [c.id, c.title])] }] : f));
      const prev = reports[0];
      const defaults = { type: prev ? prev.type || 'progress' : 'progress', number: String((p.reports || []).length + 1), date: todayISO(), periodFrom: prev && isISO(prev.periodTo) ? addDays(prev.periodTo, 1) : '', periodTo: todayISO(), planned: prev ? prev.planned : '', actual: prev ? prev.actual : '' };
      form = formHTML('repForm', fields, ed.id ? p.reports.find((r) => r.id === ed.id) : defaults, ed.id ? 'Edit supervision report' : 'New supervision report');
    }
    return `
      <div class="row" style="justify-content:flex-end;margin-bottom:12px"><button class="btn primary" data-new-report>+ New report</button></div>
      ${form}
      ${reports.length ? `<table><tr><th>No.</th><th>Date</th><th>Period</th><th>Progress</th><th>By</th><th title="Sub-Clause 4.20 content items covered">FIDIC items</th><th>Files</th><th></th></tr>
        ${reports.map((r) => `<tr class="${ui.openReport === r.id ? 'sel' : ''}">
          <td class="clause">${esc(r.number)}</td><td class="date">${r.date ? fmt(r.date) : ''}</td>
          <td class="small">${r.periodFrom ? fmt(r.periodFrom) : ''}${r.periodTo ? ` to ${fmt(r.periodTo)}` : ''}</td>
          <td style="min-width:150px"><span class="small">${hasNum(r.actual) || hasNum(r.planned) ? `${esc(pct(r.actual))} / ${esc(pct(r.planned))}` : '—'}</span>${progressBar(r.planned, r.actual)}</td>
          <td>${esc(r.author)}<div class="muted small">${r.type === 'supervision' ? 'Supervision' : 'Progress'}</div></td><td class="num">${reportScore(p, r)}</td><td class="num">${(r.files || []).length}</td>
          <td style="white-space:nowrap"><button class="btn sm" data-view-report="${r.id}">${ui.openReport === r.id ? 'Hide' : 'View'}</button> <button class="btn sm" data-edit-report="${r.id}">Edit</button> <button class="btn sm danger" data-del-report="${r.id}">Delete</button></td>
        </tr>${ui.openReport === r.id ? `<tr class="detail-row"><td colspan="8">${reportDetail(p, r)}</td></tr>` : ''}`).join('')}</table>`
        : (form ? '' : '<div class="empty">No supervision reports yet.</div>')}`;
  }

  function reportBody(p, r) {
    const c = (p.contracts || []).find((x) => x.id === r.contractId);
    const sec = (t, v) => (v ? `<h4>${t}</h4><p class="pre">${esc(v)}</p>` : '');
    const variance = r.planned !== '' && r.actual !== '' && r.planned != null && r.actual != null ? (Number(r.actual) - Number(r.planned)) : null;
    return `
      <dl class="info">
        ${[['Project', p.name], ['Contract', c && c.title], ['Report date', r.date && fmt(r.date)], ['Period', [r.periodFrom && fmt(r.periodFrom), r.periodTo && fmt(r.periodTo)].filter(Boolean).join(' to ')], ['Type', (REPORT_TYPES.find(([k]) => k === (r.type || 'progress')) || [])[1]], ['Prepared by', r.author], ['Weather / site', r.weather], ['Workforce', r.workforce], ['Equipment', r.equipment],
            ['Progress', hasNum(r.actual) ? `${r.actual}% actual vs ${pct(r.planned)} planned${variance != null ? ` (${variance >= 0 ? '+' : ''}${variance.toFixed(1)} pts)` : ''}` : '']].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}
      </dl>
      ${sec('Progress of the works', r.works)}${sec('Events that could delay completion', r.issues)}${sec('Measures to overcome delays', r.mitigation)}
      ${sec('Plant and Materials', r.plant)}${sec('Quality documents, inspections and tests', r.quality)}
      ${sec('Variations', r.variations)}${sec('Notices and claims', r.notices)}
      ${sec('Safety statistics', r.hseStats)}${sec('Health and safety', r.hse)}${sec('Environment and public relations', r.environment)}
      ${sec('Instructions given / received', r.instructions)}${sec('Planned for next period', r.next)}`;
  }
  function reportDetail(p, r) {
    return `<div class="report-detail">
      ${checksHTML(reportChecks(p, r), r.type === 'supervision' ? 'FIDIC progress-report items (guide for supervision reports)' : 'FIDIC monthly progress report check', r.type !== 'supervision')}
      ${reportBody(p, r)}
      <h4>Attachments (photos, test results, minutes)</h4>${filesHTML(r.files, `report:${r.id}`)}
      <div class="row" style="margin-top:10px"><button class="btn" data-print-report="${r.id}">Print…</button> <button class="btn" data-pdf-report="${r.id}">Save as PDF…</button></div>
    </div>`;
  }

  function deadlinesTab(p) {
    const items = tracker.all().filter((t) => t.projectId === p.id).sort((a, b) => a.due.localeCompare(b.due));
    return `<p class="muted small">Deadlines linked to this project. Add more from the Time-bar calculator (choose this project there), from a contract's key dates, or in the Deadline tracker.</p>
      ${items.length ? `<table><tr><th>Due</th><th>Item</th><th>Clause</th><th>Status</th></tr>
        ${items.map((i) => `<tr><td class="date">${fmt(i.due)}</td><td>${esc(i.title)}</td><td class="clause">${esc(i.clause || '')}</td><td>${statusPill(i.due, i.done)}</td></tr>`).join('')}</table>`
        : '<div class="empty">No deadlines linked to this project.</div>'}
      <div class="row" style="margin-top:12px"><button class="btn" data-go-calc>Open Time-bar calculator</button></div>`;
  }

  function bindCancel() {
    document.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', () => { ui.editing = null; show(current(), true); }));
  }
  const current = () => location.hash.slice(1);

  after.project = (id) => {
    const p = get(id);
    const on = (sel, fn) => document.querySelectorAll(sel).forEach((el) => el.addEventListener('click', (e) => fn(el, e)));
    const rerender = () => show(`project:${id}`, true);
    on('[data-go-projects]', () => { ui.editing = null; show('projects'); });
    if (!p) return;
    bindCancel();
    on('[data-tab]', (el) => { ui.tab = el.dataset.tab; ui.editing = null; ui.openReport = null; rerender(); });
    on('[data-go-calc]', () => {
      const st = load('fidic.calc.v1', { edition: '2017', start: todayISO(), name: '', actual: {} });
      st.projectId = p.id; save('fidic.calc.v1', st); show('calc');
    });

    // Project edit / delete
    on('[data-edit-project]', () => { ui.editing = { type: 'project', id: p.id }; rerender(); });
    on('[data-del-project]', async () => {
      if (!await ask(`Delete project "${p.name}"?`, { detail: `This deletes ${(p.contracts || []).length} contract(s), ${(p.reports || []).length} report(s), the app's copies of attached files and the linked deadlines. You can't undo this.`, ok: 'Delete Project', danger: true })) return;
      const files = [...(p.contracts || []), ...(p.reports || [])].flatMap((x) => x.files || []);
      if (desktop) for (const f of files) await window.fidic.deleteAttachment(f.stored);
      setAll(all().filter((x) => x.id !== p.id));
      tracker.set(tracker.all().filter((t) => t.projectId !== p.id));
      ui.editing = null; show('projects');
    });
    const pf = document.getElementById('projForm');
    if (pf) pf.addEventListener('submit', (e) => {
      e.preventDefault();
      put({ ...get(id), ...readForm(pf, projectFields) });
      ui.editing = null; rerender();
    });

    // Contracts
    on('[data-new-contract]', () => { ui.editing = { type: 'contract' }; rerender(); document.getElementById('f_title')?.focus(); });
    on('[data-edit-contract]', (el) => { ui.editing = { type: 'contract', id: el.dataset.editContract }; rerender(); });
    on('[data-del-contract]', async (el) => {
      const proj = get(id); const c = proj.contracts.find((x) => x.id === el.dataset.delContract);
      if (!await ask(`Delete contract "${c.title}"?`, { detail: "The app's copies of its attached files are deleted too. Your original files are not touched.", ok: 'Delete Contract', danger: true })) return;
      if (desktop) for (const f of c.files || []) await window.fidic.deleteAttachment(f.stored);
      proj.contracts = proj.contracts.filter((x) => x.id !== c.id); put(proj); rerender();
    });
    const cf = document.getElementById('conForm');
    if (cf) cf.addEventListener('submit', (e) => {
      e.preventDefault();
      const proj = get(id); const vals = readForm(cf, contractFields);
      if (ui.editing.id) proj.contracts = proj.contracts.map((c) => (c.id === ui.editing.id ? { ...c, ...vals } : c));
      else proj.contracts = [...(proj.contracts || []), { id: uid(), files: [], ...vals }];
      put(proj); ui.editing = null; rerender();
    });
    on('[data-track-contract]', (el) => {
      const c = get(id).contracts.find((x) => x.id === el.dataset.trackContract);
      const existing = new Set(tracker.all().map((t) => `${t.projectId}|${t.title}|${t.due}`));
      let n = 0;
      contractKeyDates(c).forEach(([t, cl, d]) => {
        const title = `${c.title}: ${t}`;
        if (!existing.has(`${p.id}|${title}|${d}`)) { tracker.add({ title, clause: cl, due: d, projectId: p.id, done: d < todayISO() }); n++; }
      });
      el.textContent = n ? `Added ${n} deadline(s) (past dates marked done)` : 'Already in tracker'; el.disabled = true; updateBadge();
    });

    // Reports
    on('[data-new-report]', () => { ui.editing = { type: 'report' }; ui.openReport = null; rerender(); });
    on('[data-edit-report]', (el) => { ui.editing = { type: 'report', id: el.dataset.editReport }; rerender(); });
    on('[data-view-report]', (el) => { ui.openReport = ui.openReport === el.dataset.viewReport ? null : el.dataset.viewReport; rerender(); });
    on('[data-del-report]', async (el) => {
      const proj = get(id); const r = proj.reports.find((x) => x.id === el.dataset.delReport);
      if (!await ask(`Delete report no. ${r.number || ''}${r.date ? ` (${fmt(r.date)})` : ''}?`, { detail: "The app's copies of its attachments are deleted too.", ok: 'Delete Report', danger: true })) return;
      if (desktop) for (const f of r.files || []) await window.fidic.deleteAttachment(f.stored);
      proj.reports = proj.reports.filter((x) => x.id !== r.id); put(proj); rerender();
    });
    const rf = document.getElementById('repForm');
    if (rf) {
      const fields = reportFields;
      rf.addEventListener('submit', (e) => {
        e.preventDefault();
        const proj = get(id); const vals = readForm(rf, fields);
        if (isISO(vals.periodFrom) && isISO(vals.periodTo) && vals.periodFrom > vals.periodTo) { toast('"Period from" must be on or before "Period to".', 'error'); return; }
        for (const k of ['planned', 'actual']) if (vals[k] !== '' && (vals[k] < 0 || vals[k] > 100)) { toast('Progress must be between 0 and 100%.', 'error'); return; }
        let rid = ui.editing.id;
        if (rid) proj.reports = proj.reports.map((r) => (r.id === rid ? { ...r, ...vals } : r));
        else { rid = uid(); proj.reports = [...(proj.reports || []), { id: rid, files: [], created: new Date().toISOString(), ...vals }]; }
        put(proj); ui.editing = null; ui.openReport = rid; rerender();
      });
    }
    const fillPrintArea = (rid) => {
      const proj = get(id); const r = proj.reports.find((x) => x.id === rid);
      const area = document.getElementById('printArea');
      area.innerHTML = `<h1>${r.type === 'supervision' ? 'Supervision Report' : 'Progress Report'} No. ${esc(r.number || '')}</h1><div class="muted">${esc(proj.name)}${proj.code ? ` (${esc(proj.code)})` : ''}</div>${reportBody(proj, r)}
        ${(r.files || []).length ? `<h4>Attachments</h4><ul>${r.files.map((f) => `<li>${esc(f.name)}</li>`).join('')}</ul>` : ''}
        <p class="muted small" style="margin-top:30px">Generated by FIDIC Companion on ${fmt(todayISO())}</p>`;
      return `${proj.code || proj.name} report ${r.number || ''}`.trim();
    };
    on('[data-print-report]', (el) => { fillPrintArea(el.dataset.printReport); window.print(); });
    on('[data-pdf-report]', async (el) => {
      const name = fillPrintArea(el.dataset.pdfReport);
      if (!window.fidic?.savePDF) { window.print(); return; }
      const res = await window.fidic.savePDF(name);
      if (res && res.saved) toast('PDF saved.');
      else if (res && res.error) toast(`Could not save the PDF: ${res.error}`, 'error');
    });

    // Attachments
    on('[data-attach]', async (el) => {
      const [kind, oid] = el.dataset.attach.split(':');
      const added = await window.fidic.attachFiles(kind);
      if (!added || !added.length) return;
      const proj = get(id); const coll = kind === 'contract' ? proj.contracts : proj.reports;
      const item = coll.find((x) => x.id === oid);
      item.files = [...(item.files || []), ...added];
      put(proj); rerender();
    });
    on('[data-unattach]', async (el) => {
      const [owner, idx] = el.dataset.unattach.split('|');
      const [kind, oid] = owner.split(':');
      const proj = get(id); const coll = kind === 'contract' ? proj.contracts : proj.reports;
      const item = coll.find((x) => x.id === oid); const f = item.files[+idx];
      if (!await ask(`Remove "${f.name}"?`, { detail: "The app's copy is deleted. Your original file is not touched.", ok: 'Remove', danger: true })) return;
      if (desktop) await window.fidic.deleteAttachment(f.stored);
      item.files.splice(+idx, 1); put(proj); rerender();
    });
    on('[data-open]', async (el) => {
      if (!desktop) return;
      const res = await window.fidic.openAttachment(el.dataset.open);
      if (res) toast(`Couldn't open the file: ${res}`, 'error');
    });
  };
});
