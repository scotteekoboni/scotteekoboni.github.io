// Working sales tools. Each tool: inputs (CSV text) -> calc(rows) -> view. No server; data stays in the browser.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => Number(String(v ?? '').replace(/[$,\s]/g, '')) || 0;
const usd = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n);
const DAY = 864e5, now = new Date(); const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ago = n => iso(addDays(today, -n));
const date = s => { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s).trim()); return m ? new Date(+m[1], m[2] - 1, +m[3], 12) : null; };
const fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const my = d => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
const days = (a, b) => Math.round((b - a) / DAY);
const key = s => String(s ?? '').toLowerCase().replace(/&/g, 'and').replace(/\b(the|inc|llc|corp)\b/g, '').replace(/[^a-z0-9]/g, '');
const low = s => String(s).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
const first = n => String(n ?? '').replace(/^(dr|prof|mr|ms|mrs)\.?\s+/i, '').split(' ')[0] || 'there';

function csv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else if (c === undefined) q = false, i--; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell.trim()); cell = ''; }
    else if (c === '\n' || c === undefined) { row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  const head = (rows.shift() || []).map(h => h.toLowerCase());
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
// Next date (today or later) that falls on month-day "MM-DD"
function nextMD(md) {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(String(md).trim()); if (!m) return null;
  const d = new Date(today.getFullYear(), m[1] - 1, +m[2], 12);
  return d < today ? new Date(today.getFullYear() + 1, m[1] - 1, +m[2], 12) : d;
}
const mail = (to, subject, body) => `mailto:${encodeURIComponent(to || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const draft = (title, d) => `<div class="ai">${esc(title)}</div><div class="email"><div class="hdr">Subject: ${esc(d.subject)}</div>${esc(d.body)}</div>
  <div style="margin-top:14px"><a class="btn p" href="${esc(mail(d.to, d.subject, d.body))}">Open in email</a></div>`;
const none = (cols, msg) => `<tr><td colspan="${cols}">${msg}</td></tr>`;
const pick = (i, sel) => `data-i="${i}" tabindex="0"${i === sel ? ' class="sel"' : ''}`;
const md = d => iso(d).slice(5);

const TOOLS = [
{
  id: 'usage-expansion-agent', name: 'Usage & Expansion Agent',
  inputs: {
    'Purchase history': `account,contact,product,units,uses_per_unit,purchased
Harborview University,Elena Ruiz,IV training arm,12,900,${ago(610)}
Westbrook College,Priya Shah,Suture pads,60,40,${ago(200)}
Lakeshore Medical School,Marcus Bell,Ultrasound trainer,3,5000,${ago(420)}
Mesa Ridge Hospital,Tom Alvarez,Airway trainer,6,2000,${ago(300)}`,
    'Students and class schedule': `account,product,students_per_class,classes_per_year,uses_per_student
Harborview University,IV training arm,48,24,5
Westbrook College,Suture pads,36,20,5
Lakeshore Medical School,Ultrasound trainer,54,16,4
Mesa Ridge Hospital,Airway trainer,20,18,4`
  },
  calc([buys, classes], o) {
    const rows = buys.map(b => {
      const c = classes.find(x => key(x.account) === key(b.account) && key(x.product) === key(b.product)), bought = date(b.purchased);
      if (!c || !bought) return null;
      const perYear = num(c.students_per_class) * num(c.classes_per_year) * num(c.uses_per_student), life = num(b.units) * num(b.uses_per_unit);
      if (!perYear || !life) return null;
      const used = perYear * Math.max(0, days(bought, today)) / 365, wear = used / life, ratio = num(c.students_per_class) / num(b.units);
      const out = addDays(today, Math.round((life - used) / perYear * 365));
      const flag = wear >= .8 ? 'Reorder' : ratio > 10 ? 'Expansion' : 'On track';
      return { ...b, perYear, wear, ratio, out, flag, students: num(c.students_per_class) };
    }).filter(Boolean);
    const rank = { Reorder: 0, Expansion: 1, 'On track': 2 };
    return rows.sort((a, b) => rank[a.flag] - rank[b.flag] || b.wear - a.wear);
  },
  view(rows, sel) {
    const r = rows[sel], n = rows.filter(x => x.flag !== 'On track').length;
    const why = x => x.flag === 'Reorder' ? (x.out <= today ? 'Past rated life' : `Runs out about ${fmt(x.out)}`) : x.flag === 'Expansion' ? `${Math.round(x.ratio)} students share each unit` : 'No action needed';
    const body = r && (r.flag === 'Expansion'
      ? `Hi ${first(r.contact)},\n\nWith about ${r.students} students per class, I estimate ${Math.round(r.ratio)} are sharing each ${low(r.product)}.\n\nWould more units give everyone enough hands-on time?\n\nScott`
      : r.flag === 'Reorder' ? `Hi ${first(r.contact)},\n\nBased on your class schedule, I estimate your ${low(r.product)} order from ${my(date(r.purchased))} is about ${Math.min(100, Math.round(r.wear * 100))}% through its rated life.\n\nHow are they holding up? I can quote replacements before the next class.\n\nScott`
      : `Hi ${first(r.contact)},\n\nChecking in on your ${low(r.product)}. How is it working for your classes?\n\nScott`);
    return { pill: `<span class="pill a">${n} opportunit${n === 1 ? 'y' : 'ies'} flagged</span>`,
      main: `<h1>Who is ready to buy again?</h1><div class="sub">Usage estimated from purchases, student numbers and class schedules.</div>
      <table><thead><tr><th>Account</th><th>Estimated use</th><th>Flag</th></tr></thead><tbody>${rows.map((x, i) => `<tr ${pick(i, sel)}><td><b>${esc(x.account)}</b><div class="small">${esc(x.units)} × ${esc(x.product)}</div></td>
      <td><div class="meter"><i class="${x.wear >= .8 ? 'hi' : ''}" style="width:${Math.min(100, x.wear * 100)}%"></i></div><span class="small">${Math.round(x.wear * 100)}% of rated life</span></td>
      <td><span class="pill ${x.flag === 'Reorder' ? 'a' : x.flag === 'Expansion' ? 'g' : ''}">${x.flag}</span><div class="small">${esc(why(x))}</div></td></tr>`).join('') || none(3, 'No matching rows. Check that account and product names match in both lists.')}</tbody></table>`,
      side: r ? draft(`Draft for ${r.account}`, { to: '', subject: r.product + ' check-in', body }) : '' };
  }
},
{
  id: 'pre-show-meeting-planner', name: 'Pre-Show Meeting Planner',
  opts: { show: ['Conference', 'National Sim Conference'], booth: ['Booth', '412'], times: ['Times to offer', 'Tue 10:30 or Wed 2:00'] },
  inputs: {
    'Conference attendee list': `name,title,company,email
Dr. Elena Ruiz,Simulation Director,Harborview University Health,elena@example.com
Jon Park,Exhibitor,Acme Displays,jon@example.com
Marcus Bell,VP Education,Lakeshore Medical Group,marcus@example.com
Priya Shah,Dean of Nursing,Westbrook College of Nursing,priya@example.com
Ana Costa,Student,State University,ana@example.com
Tom Alvarez,Clinical Educator,Mesa Ridge Hospital,tom@example.com
Lee Wong,Consultant,Wong Advisory,lee@example.com`,
    'CRM accounts (status: open deal, customer or target)': `company,status,value
Harborview University Health,open deal,184000
Lakeshore Medical Group,open deal,62000
Westbrook College of Nursing,customer,45000
Mesa Ridge Hospital,target,0`
  },
  calc([people, crm]) {
    const rank = { 'open deal': 0, customer: 1, target: 2 }, map = new Map(crm.map(c => [key(c.company), c]));
    const rows = people.map(p => { const c = map.get(key(p.company)); const s = c && c.status.toLowerCase(); return s in rank ? { ...p, status: s, value: num(c.value) } : null; }).filter(Boolean)
      .sort((a, b) => rank[a.status] - rank[b.status] || b.value - a.value);
    rows.total = people.length; return rows;
  },
  view(rows, sel, o) {
    const r = rows[sel], lab = { 'open deal': ['g', 'Open deal'], customer: ['t', 'Customer'], target: ['', 'Target account'] };
    const line = { 'open deal': "Since we're already working on a proposal together, it would be a good chance to try the equipment hands-on.", customer: "I'd like to hear how things are going with your equipment and show you what's new.", target: "We haven't met yet, and I'd like to learn how your team trains today." };
    return { pill: `<span class="pill t">${esc(o.show)}</span>`,
      main: `<h1>Who to meet at the show</h1><div class="sub">${rows.total} attendees checked against the CRM. ${rows.length} worth a meeting:</div>
      <table><thead><tr><th>Attendee</th><th>Why they matter</th></tr></thead><tbody>${rows.map((x, i) => `<tr ${pick(i, sel)}><td><b>${esc(x.name)}</b><div class="small">${esc(x.title)}, ${esc(x.company)}</div></td><td><span class="pill ${lab[x.status][0]}">${lab[x.status][1]}${x.value ? ' · ' + usd(x.value) : ''}</span></td></tr>`).join('') || none(2, 'No attendees match your CRM accounts.')}</tbody></table>`,
      side: r ? draft(`Invite for ${r.name}`, { to: r.email, subject: `20 minutes at ${o.show}?`, body: `Hi ${first(r.name)},\n\nI saw you're attending ${o.show}. ${line[r.status]}\n\nCould you stop by Booth ${o.booth}? I have ${o.times} open.\n\nScott` }) : '' };
  }
},
{
  id: 'trade-show-scorecard', name: 'Trade Show Scorecard',
  inputs: {
    'Shows': `show,date,cost
National Sim Conference,${ago(330)},24000
Nurse Educators Summit,${ago(300)},9000
Regional Hospital Assoc.,${ago(270)},6000
Medical Education Expo,${ago(240)},31000
Healthcare Innovation Week,${ago(210)},18000`,
    'Leads (one row per badge scan)': 'show,company\n' + [['National Sim Conference', 'Harborview,Lakeshore,Pinecrest,Oak Hill,Bayview,Summit,Northgate,Elmwood'], ['Nurse Educators Summit', 'Westbrook,Cedar Valley,Fairmont,Ridgeway,Lakeshore'], ['Regional Hospital Assoc.', 'Mesa Ridge,St. Anne,Clearwater'], ['Medical Education Expo', 'Riverside,Kingsley,Harlan,Ashford,Milton,Dover,Weston,Granby,Colby,Hollis'], ['Healthcare Innovation Week', 'Tilton,Marlow,Benton,Carver,Stratton,Whitby']].flatMap(([s, c]) => c.split(',').map(x => s + ',' + x)).join('\n'),
    'Closed deals': `company,closed,revenue
Harborview,${ago(150)},184000
Lakeshore,${ago(120)},142000
Pinecrest,${ago(90)},84000
Westbrook,${ago(140)},91000
Cedar Valley,${ago(60)},47000
Mesa Ridge,${ago(80)},52000
Riverside,${ago(50)},46000`
  },
  calc([shows, leads, deals]) {
    const S = shows.map(s => ({ ...s, d: date(s.date), cost: num(s.cost), leads: 0, rev: 0 })).filter(s => s.d);
    const by = new Map(S.map(s => [key(s.show), s]));
    leads.forEach(l => { const s = by.get(key(l.show)); if (s) s.leads++; });
    // Each deal is credited once: to the first show that scanned the company, if it closed within 12 months.
    deals.forEach(d => {
      const c = date(d.closed); if (!c) return;
      const s = leads.filter(l => key(l.company) === key(d.company)).map(l => by.get(key(l.show))).filter(x => x && c >= x.d && days(x.d, c) <= 365).sort((a, b) => a.d - b.d)[0];
      if (s) s.rev += num(d.revenue);
    });
    return S.map(s => ({ ...s, roi: s.cost ? s.rev / s.cost : 0 })).sort((a, b) => b.roi - a.roi);
  },
  view(rows) {
    const v = r => r.roi >= 5 ? ['g', 'Keep'] : r.roi >= 1 ? ['a', 'Scale back'] : ['r', 'Cut'], best = rows[0], cut = rows.filter(r => r.roi < 1);
    const x = n => (n >= 5 || !n ? Math.round(n) : n.toFixed(1)) + '×';
    return { pill: `<span class="pill t">${rows.length} shows</span>`,
      main: `<h1>Which shows paid off?</h1><div class="sub">Badge scans matched to deals that closed within 12 months.</div>
      <table><thead><tr><th>Show</th><th class="n">Cost</th><th class="n">Leads</th><th class="n">Closed revenue</th><th class="n">Return</th><th>Next year</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.show)}</b></td><td class="n">${usd(r.cost)}</td><td class="n">${r.leads}</td><td class="n"><b>${usd(r.rev)}</b></td><td class="n"><b>${x(r.roi)}</b></td><td><span class="pill ${v(r)[0]}">${v(r)[1]}</span></td></tr>`).join('') || none(6, 'Add shows to see results.')}</tbody></table>
      ${best && cut.length && best.roi >= 1 ? `<div class="card" style="margin-top:16px"><div class="ai">Recommendation</div>Move the ${usd(cut.reduce((a, r) => a + r.cost, 0))} from ${esc(cut.map(r => r.show).join(' and '))} to ${esc(best.show)}, which returned ${x(best.roi)} its cost.</div>` : ''}` };
  }
},
{
  id: 'budget-cycle-radar', name: 'Budget-Cycle Radar',
  inputs: { 'Accounts (fiscal_year_start as MM-DD)': `account,contact,fiscal_year_start,request_due_days_before,proposal
Harborview University Health,Elena Ruiz,${md(addDays(today, 110))},90,184000
Westbrook College of Nursing,Priya Shah,${md(addDays(today, 128))},90,45000
Lakeshore Medical Group,Marcus Bell,${md(addDays(today, 165))},120,62000
Mesa Ridge Hospital,Tom Alvarez,${md(addDays(today, 245))},100,38000
Pinecrest Medical Center,Dana Whitfield,${md(addDays(today, 320))},90,71000` },
  calc([acc]) {
    return acc.map(a => {
      let fy = nextMD(a.fiscal_year_start); if (!fy) return null;
      const lead = num(a.request_due_days_before) || 90; let due = addDays(fy, -lead);
      if (due < today) { fy = new Date(fy.getFullYear() + 1, fy.getMonth(), fy.getDate(), 12); due = addDays(fy, -lead); }
      const open = addDays(due, -60); return { ...a, due, open, isOpen: open <= today, value: num(a.proposal) };
    }).filter(Boolean).sort((a, b) => a.due - b.due);
  },
  view(rows, sel) {
    const s = new Date(today.getFullYear(), today.getMonth(), 1, 12), end = new Date(s.getFullYear() + 1, s.getMonth(), 1, 12), span = end - s;
    const pos = d => Math.max(0, Math.min(100, (d - s) / span * 100)), n = rows.filter(r => r.isOpen).length, r = rows[0];
    const months = [...Array(12)].map((_, i) => new Date(s.getFullYear(), s.getMonth() + i, 1).toLocaleDateString('en-US', { month: 'narrow' }));
    return { pill: `<span class="pill a">${n} window${n === 1 ? '' : 's'} open now</span>`,
      main: `<h1>Pitch these accounts now</h1><div class="sub">Bar: the 60 days before budget requests are due. Dark: open now. Orange line: today.</div>
      <div class="gantt"><div></div>${months.map(m => `<div class="m">${m}</div>`).join('')}${rows.map(x => `<div class="nm">${esc(x.account)}</div><div class="cell"><span class="wb ${x.isOpen ? 'hot' : ''}" style="left:${pos(x.open)}%;width:${pos(x.due) - pos(x.open)}%"></span><span class="today" style="left:${pos(today)}%"></span></div>`).join('')}</div>
      ${r ? `<div class="card" style="margin-top:16px"><div class="ai">Next up: ${esc(r.account)}</div>Budget requests are due <b>${fmt(r.due)}</b> (${days(today, r.due)} days). ${r.isOpen ? `Ask ${esc(r.contact)} to include your ${usd(r.value)} proposal now, or it waits until next year.` : `The window opens ${fmt(r.open)}.`}</div>` : 'Add accounts to see their windows.'}` };
  }
},
{
  id: 'lost-deal-win-back', name: 'Lost-Deal Win-Back',
  inputs: {
    'Lost deals': `account,contact,product,value,lost,reason
Cedar Valley College,Mark Lin,Skills lab trainers,64000,${ago(420)},No budget
St. Anne's Hospital,Rosa Diaz,Birthing simulator,91000,${ago(330)},Champion left
Riverside Health,Sam Ortiz,Ultrasound trainers,120000,${ago(270)},Chose competitor
Oak Hill Clinic,Jo Reed,IV arms,18000,${ago(60)},No budget
Fairmont University,Al Grant,Airway trainers,33000,${ago(400)},Not interested`,
    'What has changed (log news as you hear it)': `account,change,date
Cedar Valley College,New fiscal year started,${ago(40)}
St. Anne's Hospital,New education director,${ago(25)}
Riverside Health,Competitor contract ending,${ago(12)}
Oak Hill Clinic,New fiscal year started,${ago(20)}`
  },
  calc([lost, changes]) {
    const rows = lost.map(l => {
      const d = date(l.lost); if (!d) return null; const age = days(d, today);
      const c = changes.map(x => ({ ...x, d: date(x.date) })).filter(x => x.d && key(x.account) === key(l.account) && x.d > d).sort((a, b) => b.d - a.d)[0];
      return c && age >= 180 && age <= 730 ? { ...l, d, value: num(l.value), change: c.change } : null;
    }).filter(Boolean).sort((a, b) => b.value - a.value);
    rows.total = lost.length; return rows;
  },
  view(rows, sel) {
    const r = rows[sel];
    return { pill: `<span class="pill t">${rows.total} lost deals checked</span>`,
      main: `<h1>Worth reopening</h1><div class="sub">Lost 6 to 24 months ago, and something has changed since.</div>
      <table><thead><tr><th>Account</th><th>Why we lost</th><th>What changed</th><th class="n">Value</th></tr></thead><tbody>${rows.map((x, i) => `<tr ${pick(i, sel)}><td><b>${esc(x.account)}</b><div class="small">Lost ${my(x.d)}</div></td><td>${esc(x.reason)}</td><td><b style="color:var(--green)">${esc(x.change)}</b></td><td class="n"><b>${usd(x.value)}</b></td></tr>`).join('') || none(4, 'Nothing to reopen yet.')}</tbody></table>
      <div class="card" style="margin-top:18px"><b>${usd(rows.reduce((a, x) => a + x.value, 0))}</b> in past deals worth another conversation.</div>`,
      side: r ? draft(`Draft for ${r.account}`, { to: '', subject: r.product, body: `Hi ${first(r.contact)},\n\nWe spoke about ${low(r.product)} in ${my(r.d)} and the timing wasn't right.\n\nI thought it might be worth another look now. Is this back on your list?\n\nHappy to update the quote.\n\nScott` }) : '' };
  }
},
{
  id: 'buyer-roi-calculator', name: 'Buyer ROI Calculator', sliders: true,
  opts: { nurses: ['New nurses per year', 180, 10, 400, 5], weeks: ['Weeks of training saved', 2, .5, 8, .5], wage: ['Cost per nurse per week', 3100, 500, 6000, 100], cost: ['Equipment cost', 240000, 10000, 500000, 5000] },
  calc: (_, o) => { const year = o.nurses * o.weeks * o.wage; return { year, months: o.cost / (year / 12) }; },
  view(r, _, o) {
    const top = Math.max(r.year, o.cost) * 1.1, X = m => 64 + m * 40.5, Y = v => 260 - v / top * 235, hit = r.months <= 12;
    const f = (k, v) => k === 'wage' || k === 'cost' ? '$' + v.toLocaleString() : v;
    return { left: `<h1>Your numbers</h1><div class="sub">Move a slider. The chart updates.</div>${Object.entries(this.opts).map(([k, [l, , a, b, s]]) => `<div class="f"><label for="o-${k}">${l}<span>${f(k, o[k])}</span></label><input id="o-${k}" data-o="${k}" type="range" min="${a}" max="${b}" step="${s}" value="${o[k]}"></div>`).join('')}`,
      pill: `<button class="btn" data-act="link">Copy link</button> <button class="btn p" data-act="print">Save as PDF</button>`,
      main: `<div class="kpis"><div class="kpi"><b>${usd(r.year)}</b><span>saved per year</span></div><div class="kpi"><b>${r.months < 1 ? 'Under 1' : r.months.toFixed(1)} months</b><span>to pay back</span></div></div>
      <svg viewBox="0 0 560 300" width="100%" font-size="14" fill="#64748b" role="img" aria-label="Savings over 12 months against equipment cost">
      ${[0, 1, 2, 3].map(i => `<line x1="64" x2="550" y1="${Y(top * i / 3)}" y2="${Y(top * i / 3)}" stroke="#e2e8f0"/><text x="56" y="${Y(top * i / 3) + 5}" text-anchor="end">${usd(top * i / 3)}</text>`).join('')}
      <line x1="64" x2="550" y1="${Y(o.cost)}" y2="${Y(o.cost)}" stroke="#b45309" stroke-width="2" stroke-dasharray="6 5"/><text x="548" y="${Y(o.cost) - 8}" text-anchor="end" fill="#b45309" font-weight="700" stroke="#fff" stroke-width="4" paint-order="stroke">Cost ${usd(o.cost)}</text>
      <line x1="64" y1="260" x2="550" y2="${Y(r.year)}" stroke="#0f766e" stroke-width="3.5"/>
      ${hit ? `<circle cx="${X(r.months)}" cy="${Y(o.cost)}" r="7" fill="#fff" stroke="#0f766e" stroke-width="3"/>` : ''}
      ${[0, 3, 6, 9, 12].map(m => `<text x="${X(m)}" y="284" text-anchor="${m === 12 ? 'end' : 'middle'}">${m === 12 ? '12 mo' : m}</text>`).join('')}</svg>` };
  }
}];

const mem = {};
const store = { get: k => { try { return JSON.parse(localStorage.getItem('kit:' + k)) || mem[k]; } catch { return mem[k]; } }, set: (k, v) => { mem[k] = v; try { v ? localStorage.setItem('kit:' + k, JSON.stringify(v)) : localStorage.removeItem('kit:' + k); } catch {} } };
let tool, sel = 0;
function state(t) {
  const s = store.get(t.id) || {}, o = {};
  for (const [k, v] of Object.entries(t.opts || {})) o[k] = s.o?.[k] ?? v[1];
  if (t.sliders) for (const [k, v] of new URLSearchParams(location.hash.split('?')[1] || '')) if (k in o) { const n = Number(v), [, , a, b] = t.opts[k]; if (Number.isFinite(n)) o[k] = Math.min(b, Math.max(a, n)); }
  return { o, text: Object.entries(t.inputs || {}).map(([k, v]) => s.text?.[k] ?? v) };
}
function render() {
  const { o, text } = state(tool), rows = tool.calc(text.map(csv), o);
  if (Array.isArray(rows) && sel >= rows.length) sel = 0;
  const v = tool.view(rows, sel, o);
  $('#stage').innerHTML = `<div class="win"><div class="bar"><span class="dots"><i></i><i></i><i></i></span><b>${esc(tool.name)}</b><span class="right">${v.pill} ${tool.inputs ? '<button class="btn" data-act="data" style="padding:5px 11px;font-size:14px;margin-left:6px">Your data</button>' : ''}</span></div>
    <div class="body">${v.left ? `<div class="main" style="flex:none;width:380px;border-right:1px solid var(--line)">${v.left}</div>` : ''}<div class="main">${v.main}</div>${v.side ? `<div class="side">${v.side}</div>` : ''}</div></div>`;
}
function route() {
  const id = location.hash.slice(1).split('?')[0]; tool = TOOLS.find(t => t.id === id) || TOOLS[0]; sel = 0;
  $('#nav').innerHTML = TOOLS.map(t => `<a href="#${t.id}"${t === tool ? ' class="on"' : ''}>${esc(t.name)}</a>`).join(''); render();
}
function openData() {
  const { o, text } = state(tool);
  $('#dlg').innerHTML = `<h2>Your data</h2><div class="small">Paste CSV or load a file. Keep the column names in the first row. Dates are YYYY-MM-DD.</div>
    ${tool.opts ? Object.entries(tool.opts).map(([k, [l]]) => `<label>${l}<br><input name="${k}" value="${esc(o[k])}" style="font:inherit;font-weight:400;padding:7px;width:100%"></label>`).join('') : ''}
    ${Object.keys(tool.inputs).map((k, i) => `<label for="t${i}">${esc(k)}</label><textarea id="t${i}" spellcheck="false">${esc(text[i])}</textarea><input type="file" accept=".csv,text/csv" data-f="${i}" aria-label="Load CSV for ${esc(k)}">`).join('')}
    <div style="margin-top:18px;display:flex;gap:8px"><button class="btn p" data-act="save">Update</button><button class="btn" data-act="reset">Back to sample data</button><button class="btn" data-act="close">Cancel</button></div>`;
  $('#dlg').showModal();
}
document.addEventListener('click', async e => {
  const act = e.target.closest('[data-act]')?.dataset.act, row = e.target.closest('tr[data-i]');
  if (row) { sel = +row.dataset.i; render(); }
  if (act === 'data') openData();
  if (act === 'close') $('#dlg').close();
  if (act === 'reset') { store.set(tool.id, null); $('#dlg').close(); render(); }
  if (act === 'save') {
    const s = { o: {}, text: {} };
    document.querySelectorAll('#dlg input[name]').forEach(i => s.o[i.name] = i.value);
    Object.keys(tool.inputs).forEach((k, i) => s.text[k] = $('#t' + i).value);
    store.set(tool.id, s); $('#dlg').close(); render();
  }
  if (act === 'print') print();
  if (act === 'link') {
    const u = location.href.split('#')[0] + '#' + tool.id + '?' + new URLSearchParams(state(tool).o);
    try { await navigator.clipboard.writeText(u); e.target.textContent = 'Copied'; } catch { prompt('Copy this link', u); }
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr[data-i]')) { const i = e.target.dataset.i; sel = +i; render(); $(`tr[data-i="${i}"]`)?.focus(); } });
document.addEventListener('input', e => {
  const k = e.target.dataset.o; if (!k) return;
  const o = { ...state(tool).o, [k]: +e.target.value }; store.set(tool.id, { o });
  history.replaceState(null, '', '#' + tool.id);
  // Redraw only the results so the slider being dragged stays in place.
  const v = tool.view(tool.calc([], o), 0, o), t = document.createElement('div'); t.innerHTML = v.left;
  e.target.previousElementSibling.innerHTML = t.querySelector('#o-' + k).previousElementSibling.innerHTML;
  document.querySelectorAll('#stage .main')[1].innerHTML = v.main;
});
document.addEventListener('change', async e => { const i = e.target.dataset.f; if (i !== undefined && e.target.files[0]) $('#t' + i).value = await e.target.files[0].text(); });
addEventListener('hashchange', route); route();
