(function () {
  const root = document.getElementById('tulip-help');
  if (!root) return;
  const panel = root.querySelector('section');
  const toggle = root.querySelector(':scope > button');
  const log = root.querySelector('[role="log"]');
  const form = root.querySelector('form');
  const input = form.querySelector('input');
  const data = JSON.parse(root.dataset.shop || '{}');
  const items = data.items || [];
  const categories = [
    ['Flower & Chocolate Boxes', 15], ['Tulips', 15], ['Mixed Bouquets', 15], ['Weddings & Events', 15]
  ];
  const money = n => `${Number(n).toFixed(2)} JD`;
  const add = (html, cls) => { const p = document.createElement('p'); if (cls) p.className = cls; p.innerHTML = html; log.appendChild(p); log.scrollTop = log.scrollHeight; };
  const norm = s => (s || '').toLowerCase().replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه');
  function answer(raw) {
    const q = norm(raw);
    if (/category|categories|فئ|كاتيجور|تصنيف/.test(q)) return `We have <b>${categories.length} categories</b>: ${categories.map(x => x[0]).join(', ')}.`;
    if (/product|products|برودكت|منتج|كم.*متوفر|available/.test(q)) { const available = items.filter(x => x.available).length; return `The catalog has <b>60 core products</b> across 4 categories. <b>${available} products</b> are currently available for ordering.`; }
    if (/best|seller|مبيع|اكثر.*طلب|الأكثر/.test(q)) { if (!data.best || !data.best.length) return `There are no paid Tulip orders recorded this month yet, so a best-seller ranking is not available.`; const names = data.best.map(id => (items.find(x => x.id === id) || {}).name).filter(Boolean); return `This month’s top paid products are: <b>${names.join(', ')}</b>.`; }
    if (/deal|discount|خصم|عرض|voucher|كوبون/.test(q)) return `Current monthly deals are shown in the Deals section. You can also use the voucher <b>Lujain17</b> at checkout if it is active.`;
    const occasion = /wedding|عرس|زفاف|حفله|event/.test(q) ? 'Weddings & Events' : /birthday|ميلاد|عيد/.test(q) ? 'Mixed Bouquets' : /love|romance|حب|رومان/.test(q) ? 'Flower & Chocolate Boxes' : null;
    const budget = q.match(/(?:under|below|اقل من|تحت)\s*(\d+)/); const limit = budget ? Number(budget[1]) : Infinity;
    const picks = items.filter(x => x.available && x.price <= limit && (!occasion || x.name.toLowerCase().includes(occasion.split(' ')[0].toLowerCase()))).slice(0, 3);
    if (occasion || /suggest|recommend|اقتراح|باقه|باقة|ورد|flower/.test(q)) {
      const list = (picks.length ? picks : items.filter(x => x.available && x.price <= limit).slice(0,3)).map(x => `<a href="${x.url}">${x.name} · ${money(x.price)}</a>`).join('<br>');
      return `For ${occasion || 'your occasion'}, I suggest:<br>${list || 'Tell me your budget and occasion so I can narrow it down.'}`;
    }
    if (/price|سعر|بكم/.test(q)) return 'Tell me the flower name or your budget and I’ll find matching products with prices.';
    return 'Ask me about categories, products, prices, availability, occasions, deals, shipping, payment, or monthly best sellers.';
  }
  function open() { panel.hidden = false; toggle.setAttribute('aria-expanded', 'true'); input.focus(); }
  function close() { panel.hidden = true; toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', open); panel.querySelector('header button').addEventListener('click', close);
  root.querySelectorAll('nav button').forEach(btn => btn.addEventListener('click', () => { open(); const q = btn.textContent; add(q, 'user'); add(answer(q), 'assistant'); }));
  form.addEventListener('submit', e => { e.preventDefault(); const q = input.value.trim(); if (!q) return; add(q, 'user'); add(answer(q), 'assistant'); input.value = ''; });
}());
