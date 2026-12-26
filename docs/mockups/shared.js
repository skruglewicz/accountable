// Made-up data and chart drawing shared by the three mockups, so every figure is worked out from
// the same deals. This is throwaway mockup code, not part of the app.
(() => {
  const TODAY = '2026-12-26';
  const STAGES = [
    { id: 'New', prob: 10, color: '#06D6A0', tint: '#D5F7ED' },
    { id: 'Qualified', prob: 25, color: '#FFC145', tint: '#FFF1D4' },
    { id: 'Proposal', prob: 50, color: '#F78C6B', tint: '#FDE6DF' },
    { id: 'Negotiation', prob: 75, color: '#118AB2', tint: '#D6EBF2' },
    { id: 'Won', prob: 100, color: '#073B4C', tint: '#DAE3E6' },
    { id: 'Lost', prob: 0, color: '#4A6B78', tint: '#E3EAEC' },
  ];
  const deal = (stage) => ([name, org, value, close, prob, furthest]) => ({
    stage, name, org, value, close,
    prob: prob ?? STAGES.find((s) => s.id === stage).prob, furthest: furthest ?? stage,
  });
  const deals = [
    ...[['Warehouse network upgrade', 'Tarn Logistics', 42000, '2027-02-26'],
      ['Staff onboarding portal', 'Kestrel Hotels', 18500, '2027-03-12'],
      ['Data backup service', 'Quillfeather Books', 9800, '2027-02-05'],
      ['Security review', 'Ostler Bank', 36000, '2027-03-19', 20],
      ['Help desk contract', 'Fennimore Foods', 54000, '2027-03-05'],
      ['Clinic booking system', 'Larkmead Health', 61000, '2027-03-26'],
      ['Website support', 'Birch & Hollow', 7500, '2026-12-18']].map(deal('New')),
    ...[['Fleet reporting', 'Tarn Logistics', 38000, '2027-01-29'],
      ['Payroll migration', 'Copperline Energy', 67000, '2027-02-19', 35],
      ['Store Wi-Fi rollout', 'Marlowe Outfitters', 45500, '2027-02-12'],
      ['Compliance training', 'Ostler Bank', 24000, '2027-01-22'],
      ['Supplier portal', 'Fennimore Foods', 52000, '2026-12-21'],
      ['Archive scanning', 'Pell & Rowe Law', 16500, '2027-02-02']].map(deal('Qualified')),
    ...[['Managed IT, three years', 'Kestrel Hotels', 96000, '2027-01-28'],
      ['Case management setup', 'Pell & Rowe Law', 58000, '2027-01-19', 60],
      ['Plant sensor network', 'Greywater Works', 73500, '2027-02-09'],
      ['Finance reporting', 'Copperline Energy', 41000, '2026-12-14'],
      ['Student records move', 'Ashdown College', 29500, '2027-01-15']].map(deal('Proposal')),
    ...[['Patient records support', 'Larkmead Health', 88000, '2027-01-08', 80],
      ['Till system replacement', 'Marlowe Outfitters', 64000, '2027-01-12'],
      ['Office move support', 'Juniper Studios', 22500, '2026-12-23'],
      ['Customer data cleanup', 'Hallam Insurance', 47000, '2027-01-06', 90]].map(deal('Negotiation')),
    ...[['Cloud migration', 'Hallam Insurance', 78000, '2026-12-22'], ['Phone system', 'Ashdown College', 26500, '2026-12-17'],
      ['Stock control setup', 'Quillfeather Books', 19000, '2026-12-09'], ['Annual support', 'Juniper Studios', 31000, '2026-12-03'],
      ['Disaster recovery', 'Ostler Bank', 84000, '2026-11-24'], ['Reception screens', 'Kestrel Hotels', 14500, '2026-11-13'],
      ['Route planning', 'Tarn Logistics', 33500, '2026-11-05'],
      ['Network refresh', 'Greywater Works', 57000, '2026-10-27'], ['Email move', 'Pell & Rowe Law', 12500, '2026-10-15'], ['Laptop supply', 'Larkmead Health', 39000, '2026-10-06'], ['Print service', 'Ashdown College', 8500, '2026-10-02'],
      ['Access control', 'Copperline Energy', 46000, '2026-09-22'], ['Shop analytics', 'Marlowe Outfitters', 21000, '2026-09-08'],
      ['Safety audit', 'Greywater Works', 28500, '2026-08-25'], ['Cold store alerts', 'Fennimore Foods', 35000, '2026-08-14'], ['Design file store', 'Juniper Studios', 17500, '2026-08-04'],
      ['Claims dashboard', 'Hallam Insurance', 52000, '2026-07-28'], ['Guest Wi-Fi', 'Kestrel Hotels', 24500, '2026-07-16'], ['Order tracking', 'Birch & Hollow', 11000, '2026-07-09'], ['Van telematics', 'Tarn Logistics', 19500, '2026-07-02'],
      ['Branch cabling', 'Ostler Bank', 43000, '2026-06-18'], ['Contract templates', 'Pell & Rowe Law', 9500, '2026-06-05'],
      ['Meter readings app', 'Copperline Energy', 38500, '2026-05-27'], ['Nurse rota', 'Larkmead Health', 22000, '2026-05-14'], ['Library catalog', 'Ashdown College', 13500, '2026-05-06'],
      ['Recipe database', 'Fennimore Foods', 27000, '2026-04-21'], ['Render farm support', 'Juniper Studios', 16000, '2026-04-09'],
      ['Policy archive', 'Hallam Insurance', 31500, '2026-03-26'], ['Loyalty cards', 'Marlowe Outfitters', 18000, '2026-03-17'], ['Pump monitoring', 'Greywater Works', 14000, '2026-03-04'],
      ['Barcode labels', 'Quillfeather Books', 23500, '2026-02-19'],
      ['Server room cooling', 'Ostler Bank', 29000, '2026-01-28'], ['Kiosk repairs', 'Birch & Hollow', 7000, '2026-01-13']].map(deal('Won')),
    ...[['Call center software', 'Hallam Insurance', 72000, '2026-12-11', 0, 'Negotiation'], ['Solar site network', 'Copperline Energy', 49000, '2026-11-19', 0, 'Proposal'],
      ['Loading bay cameras', 'Tarn Logistics', 27500, '2026-10-22', 0, 'Qualified'], ['Campus Wi-Fi', 'Ashdown College', 83000, '2026-09-15', 0, 'Proposal'],
      ['Menu screens', 'Fennimore Foods', 15500, '2026-07-21', 0, 'New'], ['Lab booking', 'Larkmead Health', 34000, '2026-05-20', 0, 'Qualified']].map(deal('Lost')),
  ];

  const days = (iso) => Math.round((Date.parse(iso) - Date.parse(TODAY)) / 864e5);
  const isOpen = (d) => d.stage !== 'Won' && d.stage !== 'Lost';
  deals.forEach((d) => { d.lateBy = isOpen(d) && days(d.close) < 0 ? -days(d.close) : 0; });
  const total = (list) => list.reduce((n, d) => n + d.value, 0);
  const expected = (list) => Math.round(list.reduce((n, d) => n + d.value * d.prob, 0) / 100);
  const money = (n) => '$' + n.toLocaleString('en-US');
  const short = (n) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : '$' + Math.round(n / 1000) + 'K');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const date = (iso) => `${+iso.slice(8)} ${MON[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  const open = deals.filter(isOpen);
  const columns = STAGES.map((s) => {
    const list = deals.filter((d) => d.stage === s.id);
    return { ...s, list, total: total(list), expected: expected(list) };
  });
  const months = MON.map((m, i) => {
    const list = deals.filter((d) => d.stage === 'Won' && +d.close.slice(5, 7) === i + 1);
    return { label: m, count: list.length, value: total(list) };
  });
  const order = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won'];
  const funnel = order.map((id, i) => {
    const list = deals.filter((d) => order.indexOf(d.furthest) >= i);
    return { ...STAGES[i], value: total(list), count: list.length };
  });
  const [prev, now] = months.slice(-2);
  const change = (diff, text) => (diff === 0 ? 'Same as November' : `${text} ${diff > 0 ? 'more' : 'less'} than November`);
  const figures = [
    { label: 'Revenue won this month', value: money(now.value), note: change(now.value - prev.value, money(Math.abs(now.value - prev.value))) },
    { label: 'Deals won this month', value: String(now.count), note: change(now.count - prev.count, String(Math.abs(now.count - prev.count))).replace('less', 'fewer') },
    { label: 'Open pipeline', value: money(total(open)), note: plural(open.length, 'open deal') },
    { label: 'Expected revenue', value: money(expected(open)), note: 'Value times probability' },
  ];

  const followUps = [
    ['Send the revised quote', 'Finance reporting', '2026-12-21'],
    ['Call about the move date', 'Office move support', '2026-12-23'],
    ['Chase the signed order form', 'Supplier portal', '2026-12-24'],
    ['Confirm the kickoff agenda', 'Cloud migration', '2026-12-26'],
    ['Check in after the holiday', 'Priya Shah', '2026-12-29'],
    ['Send two customer references', 'Patient records support', '2026-12-30'],
    ['Agree the contract wording', 'Customer data cleanup', '2027-01-04'],
    ['Book a site visit', 'Plant sensor network', '2027-01-05'],
  ].map(([what, on, due]) => ({ what, on, due, in: days(due) }));
  const activity = [
    ['call', 'Talked through the rollout plan', 'Till system replacement', 'Today, 9:40'],
    ['stage', 'Moved from Proposal to Negotiation', 'Customer data cleanup', '24 Dec 2026'],
    ['email', 'Sent the draft contract', 'Customer data cleanup', '24 Dec 2026'],
    ['stage', 'Moved from Negotiation to Won', 'Cloud migration', '22 Dec 2026'],
    ['note', 'Budget is approved for the new year', 'Payroll migration', '21 Dec 2026'],
    ['call', 'Asked for a later start date', 'Omar Bell', '18 Dec 2026'],
    ['stage', 'Moved from Negotiation to Won', 'Phone system', '17 Dec 2026'],
    ['email', 'Shared the proposal', 'Case management setup', '16 Dec 2026'],
    ['note', 'Needs sign-off from the head of IT', 'Security review', '15 Dec 2026'],
    ['stage', 'Moved from Qualified to Proposal', 'Student records move', '14 Dec 2026'],
  ];

  const PATHS = {
    dashboard: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z',
    organizations: 'M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 13h3',
    contacts: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c0-4 3-6 7-6s7 2 7 6',
    deals: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
    pipeline: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z',
    plus: 'M12 5v14M5 12h14', late: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    call: 'M6 4h3l2 5-2 1.5a11 11 0 0 0 4.500 4.500L15 13l5 2v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2z',
    email: 'M4 6h16v12H4zM4 7l8 6 8-6', note: 'M6 4h12v16H6zM9 9h6M9 13h6', stage: 'M4 12h14M13 7l5 5-5 5',
  };
  const icon = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;
  const late = (d) => (d.lateBy ? `<span class="late">${icon('late', 13)}Late by ${plural(d.lateBy, 'day')}</span>` : '');
  const due = (f) => (f.in < 0 ? `<span class="late">${icon('late', 13)}Overdue by ${plural(-f.in, 'day')}</span>` : f.in === 0 ? '<b>Today</b>' : `<span class="num muted">${date(f.due)}</span>`);

  const nav = () => ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline'].map((n) => {
    const id = n.toLowerCase();
    return `<a href="#${id === 'pipeline' ? id : 'dashboard'}" data-nav="${id}">${icon(id, 20)}<span>${n}</span></a>`;
  }).join('');
  const tasks = () => followUps.map((f) => `<li><input type="checkbox" aria-label="Mark done: ${f.what}"><div><div class="what">${f.what}</div><a class="muted" href="#">${f.on}</a></div><div class="due">${due(f)}</div></li>`).join('');
  const log = () => activity.map(([t, what, on, when]) => `<li><span class="ico">${icon(t, 16)}</span><div><div>${what}</div><a class="muted" href="#">${on}</a> <span class="when num muted">${when}</span></div></li>`).join('');

  // Charts are drawn at the width of their container, so text is never stretched.
  const svg = (el, h, label, draw) => {
    const w = el.clientWidth;
    el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${draw(w)}</svg>`;
  };
  const tipAttr = (a, b) => `data-tip="${a}|${b}"`;
  const scale = (max, step) => { const top = Math.ceil(max / step) * step; return { top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) }; };

  function line(el, { h = 220, color = '#073B4C', width = 2.5, fill, every = false } = {}) {
    const { top, ticks } = scale(Math.max(...months.map((m) => m.value)), 50000);
    svg(el, h, 'Revenue won each month in 2026', (w) => {
      const L = 48, R = 30, T = 24, B = 28;
      const x = (i) => L + 26 + (i * (w - L - R - 26)) / 11, y = (v) => T + (1 - v / top) * (h - T - B);
      const pts = months.map((m, i) => `${x(i)},${y(m.value)}`).join(' L');
      // Labels go under the low points, so the line never runs through them.
      const low = (i) => i < 11 && months[i].value < months[i + 1].value && (i === 0 || months[i].value < months[i - 1].value);
      const best = months.reduce((b, m, i) => (m.value > months[b].value ? i : b), 0);
      return `${fill ? `<defs><linearGradient id="f" x2="0" y2="1"><stop stop-color="${fill}" stop-opacity=".28"/><stop offset="1" stop-color="${fill}" stop-opacity="0"/></linearGradient></defs>` : ''}
        ${ticks.map((t) => `<path d="M${L} ${y(t)}H${w}" stroke="#E3EAEC"/><text class="tick" x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t ? short(t) : '$0'}</text>`).join('')}
        ${fill ? `<path d="M${pts} L${x(11)},${y(0)} L${x(0)},${y(0)}Z" fill="url(#f)"/>` : ''}
        <path d="M${pts}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>
        ${months.map((m, i) => `${every || i === 11 || i === best ? `<circle cx="${x(i)}" cy="${y(m.value)}" r="5" fill="#073B4C" stroke="#fff" stroke-width="2"/><text class="mark" x="${x(i)}" y="${y(m.value) + (low(i) ? 22 : -12)}" text-anchor="middle">${short(m.value)}</text>` : ''}
          ${w > 480 || i % 2 ? `<text class="tick" x="${x(i)}" y="${h - 6}" text-anchor="middle">${m.label}</text>` : ''}
          <rect class="hit" x="${x(i) - 20}" y="0" width="40" height="${h}" ${tipAttr(m.label + ' 2026', money(m.value))}/>`).join('')}`;
    });
  }
  function bars(el, { h = 220, color = '#073B4C', rest = color, units = false, size = 26 } = {}) {
    const top = Math.max(...months.map((m) => m.count));
    svg(el, h, 'Deals won each month in 2026', (w) => {
      const T = 24, B = 28, step = w / 12, bw = Math.min(size, step - 6), unit = (h - T - B) / top;
      return months.map((m, i) => {
        const x = i * step + (step - bw) / 2, y = h - B - m.count * unit, c = i === 11 ? color : rest;
        const shape = units
          ? Array.from({ length: m.count }, (_, k) => `<rect x="${x}" y="${h - B - (k + 1) * unit + 3}" width="${bw}" height="${unit - 3}" rx="5" fill="${c}"/>`).join('')
          : `<path d="M${x} ${h - B}V${y + 5}q0-5 5-5h${bw - 10}q5 0 5 5V${h - B}z" fill="${c}"/>`;
        return `${shape}<text class="mark" x="${x + bw / 2}" y="${y - 7}" text-anchor="middle">${m.count}</text>
          <text class="tick" x="${x + bw / 2}" y="${h - 6}" text-anchor="middle">${m.label}</text>
          <rect class="hit" x="${i * step}" y="0" width="${step}" height="${h}" ${tipAttr(m.label + ' 2026', plural(m.count, 'deal') + ' won')}/>`;
      }).join('');
    });
  }

  function init(draw) {
    document.querySelectorAll('[data-slot]').forEach((el) => { el.innerHTML = { nav, tasks, log }[el.dataset.slot](); });
    document.querySelectorAll('.tasks').forEach((el) => el.insertAdjacentHTML('afterend', '<button class="quiet all">Show all 11 follow-ups</button>'));
    const show = () => {
      const view = location.hash === '#pipeline' ? 'pipeline' : 'dashboard';
      document.querySelectorAll('[data-view]').forEach((el) => { el.hidden = el.dataset.view !== view; });
      document.querySelectorAll('[data-nav]').forEach((el) => (el.dataset.nav === view ? el.setAttribute('aria-current', 'page') : el.removeAttribute('aria-current')));
      if (view === 'dashboard') draw();
    };
    const tip = Object.assign(document.createElement('div'), { id: 'tip' });
    document.body.append(tip);
    addEventListener('pointermove', (e) => {
      const at = e.target.closest?.('[data-tip]');
      tip.style.opacity = at ? 1 : 0;
      if (!at) return;
      const [a, b] = at.dataset.tip.split('|');
      tip.innerHTML = `${a}<b>${b}</b>`;
      tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px';
      tip.style.top = e.clientY + 14 + 'px';
    });
    addEventListener('hashchange', show);
    new ResizeObserver(show).observe(document.body);
    // Record links go nowhere in a mockup.
    addEventListener('click', (e) => { if (e.target.closest('a[href="#"]')) e.preventDefault(); });
    document.fonts.ready.then(show);
    show();
  }

  window.M = { TODAY, columns, months, funnel, figures, followUps, open, total, expected, money, short, date, plural, icon, late, svg, tipAttr, line, bars, init };
})();
