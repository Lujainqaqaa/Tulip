(function(){"use strict";var filter=document.querySelector(".shop-filters"),backdrop=document.querySelector(".filters-backdrop");function filters(open){if(!filter)return;filter.classList.toggle("open",open);if(backdrop)backdrop.classList.toggle("open",open);document.body.style.overflow=open?"hidden":"";}document.addEventListener("click",function(e){var add=e.target.closest("[data-nop-add]");if(add&&window.AjaxCart){e.preventDefault();AjaxCart.addproducttocart_catalog(add.dataset.nopAdd);}if(e.target.closest("[data-fleur-filter-open]"))filters(true);if(e.target.closest("[data-fleur-filter-close]"))filters(false);});document.addEventListener("keydown",function(e){if(e.key==="Escape"&&filter&&filter.classList.contains("open"))filters(false);});})();
(() => {
  const drawer = document.querySelector('.cart-drawer');
  const overlay = document.querySelector('.cart-overlay');
  if (!drawer || !overlay) return;
  const close = drawer.querySelector('.cart-close');
  let opener, overflow;
  function toggle(open) {
    drawer.inert = !open;
    drawer.classList.toggle('open',open);
    overlay.classList.toggle('open',open);
    drawer.setAttribute('aria-hidden',String(!open));
    opener?.setAttribute('aria-expanded',String(open));
    if (open) {
      overflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      close.focus({preventScroll:true});
    } else {
      document.body.style.overflow = overflow;
      opener?.focus({preventScroll:true});
    }
  }
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-cart-open]');
    if (trigger && drawer.querySelector('#flyout-cart')) {
      e.preventDefault();
      opener = trigger;
      toggle(true);
    } else if (e.target === overlay || e.target === close) toggle(false);
  });
  document.addEventListener('keydown', e => {
    if (drawer.inert) return;
    if (e.key === 'Escape') toggle(false);
    if (e.key !== 'Tab') return;
    const last = [...drawer.querySelectorAll('a,button')].pop();
    if (e.shiftKey && document.activeElement === close) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); close.focus(); }
  });
  drawer.addEventListener('submit',async e => {
    const form = e.target.closest('.bag-remove');
    if (!form) return;
    e.preventDefault();
    if (drawer.getAttribute('aria-busy') === 'true') return;
    drawer.setAttribute('aria-busy','true');
    try {
      const response = await fetch(form.action,{method:'POST',body:new FormData(form)});
      if (!response.ok) throw new Error();
      const doc = new DOMParser().parseFromString(await response.text(),'text/html');
      const next = doc.querySelector('#flyout-cart');
      if (!next || next.querySelector('[data-line="'+form.elements.removefromcart.value+'"]')) throw new Error();
      drawer.querySelector('#flyout-cart').replaceWith(next);
      document.querySelectorAll('.cart-qty').forEach(el=>el.textContent=next.dataset.countItems);
      if (!drawer.inert) close.focus({preventScroll:true});
      if (location.pathname === new URL(form.action).pathname) location.reload();
    } catch {
      drawer.querySelector('[role=status]').textContent='Could not remove this item. Please check your cart.';
    } finally {drawer.removeAttribute('aria-busy');}
  });
})();

// Keep nopCommerce's cart form, validation and checkout handlers intact.
(() => {
    const form = document.querySelector('.tulip-basket #shopping-cart-form');
    if (!form) return;
    const find = selector => form.querySelector(selector);
    const label = (selector, text) => {
        const node = find(selector);
        if (node) node.textContent = text;
    };
    find('colgroup')?.remove();
    for (const [key, title] of Object.entries({'product-picture':'Image',product:'Product','unit-price':'Price',quantity:'Quantity',subtotal:'Total','remove-from-cart':'Remove'}))
        label('th.' + key, title);
    form.querySelectorAll('.product-quantity .quantity').forEach(control => {
        const plus = control.classList.contains('up');
        control.textContent = plus ? '+' : '−';
        control.tabIndex = 0;
        control.setAttribute('role','button');
        control.setAttribute('aria-label', plus ? 'Increase quantity' : 'Decrease quantity');
        control.onkeydown = e => {
            if (['Enter',' '].includes(e.key)) { e.preventDefault(); control.click(); }
        };
    });
    const bar = document.createElement('div');
    bar.className = 'basket-toolbar';
    find('.table-wrapper')?.after(bar);
    for (const selector of ['.coupon-box','#updatecart']) {
        const control = find(selector);
        if (control) bar.append(control);
    }
    if (find('#discountcouponcode')) find('#discountcouponcode').placeholder = 'Enter Your Coupon Code';
    label('#applydiscountcouponcode','Apply Coupon');
    label('#updatecart','Update Cart');
    label('.remove-discount-button','× Remove');
    label('#checkout','Proceed To Checkout');
    find('.totals')?.insertAdjacentHTML('afterbegin','<h2>Cart Totals</h2>');
    const extras = document.createElement('details');
    extras.innerHTML = '<summary>Gift cards & shipping options</summary>';
    bar.after(extras);
    for (const selector of ['.giftcard-box','.common-buttons']) {
        const control = find(selector);
        if (control) extras.append(control);
    }
})();

(() => {
    const enquiry = document.querySelector('textarea[name="Enquiry"]');
    if (!enquiry || enquiry.value.trim()) return;
    const plan = new Map([['monthly','Monthly Posy'],['fortnightly','Signature Duo'],['weekly','Weekly Luxe']]).get(new URLSearchParams(location.search).get('plan'));
    if (!plan) return;
    const subject = document.querySelector('input[name="Subject"]');
    if (subject && !subject.value) subject.value = 'Tulip subscription — ' + plan;
    enquiry.value = 'I would like to subscribe to ' + plan + '. Please confirm my first delivery date and payment options.';
})();

(() => {
    const form = document.querySelector('textarea[name="Enquiry"]');
    if (!form || form.value.trim()) return;
    const query = new URLSearchParams(location.search);
    const moment = query.get('moment');
    const budget = Number(query.get('budget'));
    if (!moment || !/^[a-zA-Z &]{1,30}$/.test(moment) || !Number.isInteger(budget) || budget < 1 || budget > 9999) return;
    const subject = document.querySelector('input[name="Subject"]');
    if (subject && !subject.value) subject.value = 'Bouquet request — ' + moment;
    form.value = 'Hi Tulip! Could you suggest a bouquet for this occasion (' + moment + ')? My budget is ' + budget + ' JD.';
})();

(() => {
    const video = document.querySelector('.tulip-film video');
    const toggle = document.querySelector('.film-toggle');
    if (!video || !toggle) return;
    function sync() {
        toggle.textContent = video.paused ? '▶' : 'Ⅱ';
        toggle.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video');
    }
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        video.autoplay = false;
        video.pause();
    }
    toggle.addEventListener('click', () => video.paused ? video.play().catch(sync) : video.pause());
    sync();
})();
