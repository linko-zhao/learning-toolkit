(() => {
  const shell = document.querySelector('.lds-page-shell:has(> .lds-toc)');
  if (!shell) return;
  const toc = shell.querySelector(':scope > .lds-toc');
  const summary = toc.querySelector('summary');
  const links = [...toc.querySelectorAll('a[href^="#"]')];
  function fragmentTarget(hash) {
    const fragment = hash.slice(1);
    const literal = document.getElementById(fragment);
    if (literal || !fragment.includes('%')) return literal;
    try {
      return document.getElementById(decodeURIComponent(fragment.replace(/%(?![a-f0-9]{2})/gi, '%25')));
    } catch {
      // A malformed escape must not disable the rest of the TOC.
      return null;
    }
  }
  const entries = links.map(link => ({ link, target: fragmentTarget(link.hash) })).filter(({ target }) => target);
  for (const { target } of entries) target.tabIndex = -1;
  const desktop = matchMedia('(min-width: 75rem)');
  const header = document.querySelector('.lds-page-header');
  const compactNav = header?.querySelector('.lds-compact-nav');
  const viewport = document.documentElement;
  function hashTarget() {
    const element = fragmentTarget(location.hash);
    return entries.find(({ target }) => target === element)?.target;
  }
  const offset = target => parseFloat(getComputedStyle(target).scrollMarginBlockStart);
  let anchored;
  let pinnedScroll;
  let realign = false;
  let pendingFrameId = 0;
  let currentId;

  function track(target) {
    anchored = target;
    pinnedScroll = undefined;
    viewport.toggleAttribute('data-lds-anchored', Boolean(target));
  }

  function setCurrent(id) {
    if (id === currentId) return;
    currentId = id;
    for (const { link, target } of entries) {
      if (target.id === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (compactNav) {
      compactNav.value = '';
      const option = [...compactNav.options].find(option => option.value === id);
      compactNav.title = option ? `当前章节：${option.textContent}` : '';
    }
  }

  function updateCurrent() {
    pendingFrameId = 0;
    if (anchored) {
      const max = Math.max(0, viewport.scrollHeight - innerHeight);
      const moved = pinnedScroll !== undefined && Math.abs(scrollY - Math.min(max, pinnedScroll)) > 2;
      // Native fragment scrolling can follow a layout shift after the first frame.
      // Keep that new position only if the target is still aligned.
      const destination = scrollY + anchored.getBoundingClientRect().top - offset(anchored);
      const away = Math.abs(scrollY - Math.min(max, Math.max(0, destination))) > 2;
      if (away && (moved || (pinnedScroll === undefined && !realign))) {
        track(undefined);
      } else {
        if (realign) anchored.scrollIntoView({ block: 'start', behavior: 'instant' });
        pinnedScroll = scrollY;
      }
    }
    realign = false;
    const threshold = entries[0] ? offset(entries[0].target) : 0;
    let current = entries[0]?.target;
    if (anchored) {
      current = anchored;
    } else if (viewport.scrollHeight > innerHeight + 2 && innerHeight + scrollY >= viewport.scrollHeight - 2) {
      current = entries.at(-1)?.target;
    } else {
      for (const { target } of entries) {
        if (target.getBoundingClientRect().top <= threshold + 1) current = target;
        else break;
      }
    }
    if (current) setCurrent(current.id);
  }

  function scheduleUpdate() {
    if (!pendingFrameId) pendingFrameId = requestAnimationFrame(updateCurrent);
  }

  function scheduleReflow() {
    realign = true;
    scheduleUpdate();
  }

  function updateHeaderHeight() {
    viewport.style.setProperty('--lds-header-height', `${header.getBoundingClientRect().height}px`);
    scheduleReflow();
  }

  toc.open = desktop.matches;
  desktop.addEventListener('change', event => {
    const tocFocused = toc.contains(document.activeElement);
    const navFocused = document.activeElement === compactNav;
    toc.open = event.matches;
    if (!event.matches && tocFocused) {
      track(undefined);
      if (compactNav) compactNav.focus();
      else summary.focus();
    } else if (event.matches && navFocused) {
      summary.focus();
    }
    scheduleReflow();
  });
  toc.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !toc.open) return;
    event.preventDefault();
    toc.open = false;
    summary.focus();
  });
  for (const { link, target } of entries) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      setCurrent(target.id);
      track(target);
      if (!desktop.matches) toc.open = false;
      scheduleReflow();
      requestAnimationFrame(() => {
        // Native fragment navigation may already have focused the target; never reclaim focus after Tab.
        if (document.activeElement === link || document.activeElement === compactNav || document.activeElement === document.body) {
          target.focus({ preventScroll: true });
        }
      });
    });
  }
  if (compactNav) {
    compactNav.addEventListener('change', () => {
      const entry = entries.find(({ target }) => target.id === compactNav.value);
      if (entry) entry.link.click();
      compactNav.value = '';
    });
    compactNav.disabled = false;
    viewport.setAttribute('data-lds-compact-nav', '');
  }
  window.addEventListener('popstate', () => {
    // Same-fragment navigation can scroll without a hashchange. Record the native
    // destination now, before another resize can change it ahead of the next frame.
    const target = hashTarget();
    if (target && !anchored) {
      track(target);
      realign = false; // Let updateCurrent verify the browser's restored position.
      scheduleUpdate();
    } else if (anchored && target === anchored && pinnedScroll !== undefined) {
      pinnedScroll = scrollY + anchored.getBoundingClientRect().top - offset(anchored);
    }
  });
  window.addEventListener('hashchange', () => {
    if (hashTarget() !== anchored) {
      track(hashTarget());
      realign = false; // The browser owns fragment scrolling and saved history positions.
    }
    scheduleUpdate();
  });
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleReflow);
  // Content can grow or shrink at the bottom of the page without a scroll event.
  new ResizeObserver(scheduleUpdate).observe(shell);
  if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    track(hashTarget());
    realign = Boolean(anchored);
  }
  if (header) {
    updateHeaderHeight();
    new ResizeObserver(updateHeaderHeight).observe(header);
  }
  scheduleUpdate();
})();
