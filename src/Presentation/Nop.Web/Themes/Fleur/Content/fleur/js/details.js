(() => {
  const root = document.querySelector('.tulip-details');
  if (!root) return;
  const find = s => root.querySelector(s);
  const status = find('[role=status]');
  const clock = find('.td-clock');
  const end = Date.parse(clock.dataset.end);
  function updateClock() {
    const t = Math.max(0, Math.floor((end-Date.now())/1000));
    const parts = [t/86400,t/3600%24,t/60%60,t%60];
    clock.querySelectorAll('strong').forEach((el,i) => el.textContent=String(Math.floor(parts[i])).padStart(2,'0'));
  }
  updateClock();
  setInterval(updateClock,1000);
  const qty = find('#td-qty');
  function setQty(n) {
    qty.value = Math.max(1,Math.min(99,Math.floor(n)||1));
  }
  qty.onchange = () => setQty(+qty.value);
  root.querySelectorAll('[data-change]').forEach(btn => btn.onclick = () => setQty(+qty.value + Number(btn.dataset.change)));
  find('[data-share]').onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); status.textContent='Link copied'; }
    catch { status.textContent=location.href; }
  };
  const buttons = [...root.querySelectorAll('.td-nav button')];
  const panels = root.querySelectorAll('.td-panel');
  buttons.forEach((button,i) => button.onclick = () => {
    buttons.forEach((b,j) => {
      b.setAttribute('aria-pressed',String(i===j));
      panels[j].hidden = i!==j;
    });
  });
  find('.td-reviews').onclick = () => {
    buttons[2].click();
    find('.td-tabs').scrollIntoView({block:'center'});
  };
  const modal = find('dialog');
  const other = modal.querySelector('select');
  other.onchange = () => {
    const item = other.selectedOptions[0];
    find('[data-comparison]').textContent = [item.textContent,item.dataset.tone,item.dataset.cost].join(' · ');
  };
  find('[data-compare]').onclick = () => {other.onchange();modal.showModal();};
  modal.querySelector('button').onclick = () => modal.close();
})();

