(() => {
  const root = document.querySelector('.category-catalog');
  if (!root) return;
  const grid = root.querySelector('.catalog-cards');
  const cards = [...grid.querySelectorAll('article')];
  const form = root.querySelector('.catalog-filter');
  const sort = root.querySelector('[data-sort]');
  const ranges = [...form.querySelectorAll('input[type=range]')];
  const fields = [...form.querySelectorAll('fieldset[data-key]')];
  const price = card => Number(card.dataset.price);
  for (const field of fields) {
    const key = field.dataset.key;
    const options = new Map();
    cards.forEach(card => card.dataset[key].split('|').forEach(value => options.set(value,(options.get(value)||0)+1)));
    for (const [value,count] of options) {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.value = value;
      label.append(box, value + ' (' + count + ')');
      field.append(label);
    }
  }
  const currency = form.dataset.currency;
  function update() {
    const [low,high] = ranges.map(r=>Number(r.value));
    form.querySelector('output').textContent = low + ' – ' + high + ' ' + currency;
    const filters = fields.map(field=>[field.dataset.key,[...field.querySelectorAll(':checked')].map(b=>b.value)]);
    let total = 0;
    for (const card of cards) {
      card.hidden = price(card)<low || price(card)>high || !filters.every(([key,values]) =>
        !values.length || values.some(v=>card.dataset[key].split('|').includes(v)));
      if (!card.hidden) total++;
    }
    root.querySelector('[data-catalog-count]').textContent = total + ' of ' + cards.length + ' products';
    root.querySelector('[data-empty]').hidden = total !== 0;
  }
  form.oninput = e => {
    if (+ranges[0].value > +ranges[1].value) ranges[e.target===ranges[0]?1:0].value=e.target.value;
    update();
  };
  form.onreset = () => requestAnimationFrame(update);
  sort.onchange = () => {
    const sorted = [...cards];
    if (sort.value==='name') sorted.sort((a,b)=>a.dataset.name.localeCompare(b.dataset.name));
    if (sort.value==='low' || sort.value==='high') sorted.sort((a,b)=>(price(a)-price(b))*(sort.value==='low'?1:-1));
    grid.append(...sorted);
  };
  cards.forEach(card => {
    const popup = card.querySelector('dialog');
    card.querySelector('[data-preview]').onclick = () => popup.showModal();
    popup.querySelector('[data-close]').onclick = () => popup.close();
  });
  update();
})();


