(() => {
  const section = document.querySelector('#deals');
  if (!section) return;
  let cards = [...section.querySelectorAll('.deal')];
  cards.forEach(card => {
    card.querySelector('[data-preview]').onclick = () => card.querySelector('dialog').showModal();
  });
  function tick() {
    for (const card of cards) {
      const seconds = Math.ceil((Date.parse(card.dataset.end) - Date.now()) / 1000);
      if (seconds <= 0) {
        card.remove();
        cards = cards.filter(item => item !== card);
        section.hidden = !cards.length;
        continue;
      }
      const values = [seconds/86400, seconds/3600%24, seconds/60%60, seconds%60];
      card.querySelectorAll('.deal-time b').forEach((node,i) => {
        node.textContent = String(Math.floor(values[i])).padStart(2,'0');
      });
    }
  }

  tick();
  setInterval(tick,1000);
})();

