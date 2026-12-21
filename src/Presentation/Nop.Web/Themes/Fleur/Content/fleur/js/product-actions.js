(() => {
  // PayPal serializes the standard nopCommerce form before adding the item.
  const form = document.getElementById('product-details-form');
  const details = form?.closest('.tulip-details');
  if (details?.dataset.order) {
    const order = JSON.parse(details.dataset.order);
    const syncPayment = () => {
      form.elements.namedItem(order.qtyKey).value = details.querySelector('#td-qty').value;
      for (const option of order.options) {
        const choice = details.querySelector(option.label === 'Size' ? '#td-size' : 'input[name=tone]:checked');
        let input = form.elements.namedItem(option.key);
        if (!input) {
          input = document.createElement('input');
          input.type = 'hidden';
          input.name = option.key;
          form.append(input);
        }
        input.value = option.choices[choice?.value] || '';
      }
    };
    details.addEventListener('input', syncPayment);
    details.addEventListener('change', syncPayment);
    details.addEventListener('click', () => queueMicrotask(syncPayment));
    syncPayment();
  }
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-order-action]');
    if (!button) return;
    const root = button.closest('article,.tulip-details');
    const status = root.querySelector('[role=status]');
    const buttons = root.querySelectorAll('[data-order-action]');
    if (!root.dataset.order) {
      status.textContent = 'This product is currently unavailable.';
      return;
    }
    const order = JSON.parse(root.dataset.order);
    const action = order[button.dataset.orderAction];
    const qty = root.querySelector('#td-qty');
    if (qty && !qty.reportValidity()) return;
    const data = new URLSearchParams();
    data.set('__RequestVerificationToken', document.querySelector('input[name=__RequestVerificationToken]').value);
    data.set(order.qtyKey, qty?.value || '1');
    for (const option of order.options) {
      const choice = option.label === 'Size' ? root.querySelector('#td-size') : root.querySelector('input[name=tone]:checked');
      const value = choice ? option.choices[choice.value] : option.initial;
      if (!value) {
        status.textContent = 'Please select a valid ' + option.label + '.';
        return;
      }
      data.set(option.key, value);
    }
    buttons.forEach(b => b.disabled = true);
    status.textContent = 'Adding…';
    try {
      const response = await fetch(action.url, {
        method:'POST', body:data, headers:{'X-Requested-With':'XMLHttpRequest'}
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (result.success || result.redirect === action.destination) {
        location.assign(action.destination);
        return;
      }
      status.textContent = Array.isArray(result.message) ? result.message.join(' ') : result.message || 'Unable to add this item.';
    } catch {
      status.textContent = 'Unable to add this item. Please try again.';
    } finally {
      buttons.forEach(b => b.disabled = false);
    }
  });
})();
