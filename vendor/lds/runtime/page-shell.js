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
  const historyNavigation = window.navigation;
  function hashTarget() {
    const element = fragmentTarget(location.hash);
    return entries.find(({ target }) => target === element)?.target;
  }
  const offset = target => parseFloat(getComputedStyle(target).scrollMarginBlockStart);
  let anchored;
  let pinnedScroll;
  let realign = false;
  let checkRestoredFragment = false;
  let historyTraversal = false;
  let pendingFrameId = 0;
  let currentId;

  function track(target) {
    anchored = target;
    pinnedScroll = undefined;
    viewport.toggleAttribute('data-lds-anchored', Boolean(target));
  }

  function fragmentDistance(target, max, top = target.getBoundingClientRect().top) {
    const destination = scrollY + top - offset(target);
    return Math.abs(scrollY - Math.min(max, Math.max(0, destination)));
  }

  function detachedFragment(target, detached) {
    const key = historyNavigation?.currentEntry?.key;
    if (!key || !target) return false;
    // Scope the marker to this entry without changing caller-owned history state.
    const storageKey = `lds:detached-fragment:${key}`;
    try {
      if (detached === true) sessionStorage.setItem(storageKey, target.id);
      else if (detached === false) sessionStorage.removeItem(storageKey);
      else return sessionStorage.getItem(storageKey) === target.id;
    } catch {
      // With no session storage, only the restored geometry is available.
    }
    return false;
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
    const max = Math.max(0, viewport.scrollHeight - innerHeight);
    if (checkRestoredFragment) {
      checkRestoredFragment = false;
      const target = hashTarget();
      const rect = target?.getBoundingClientRect();
      // A restored scroll position can be the clamped end of a fragment jump.
      // Keep that fragment only when the browser actually restored its destination.
      const aligned = !detachedFragment(target) && max > 2 && rect && rect.height > 0
        && rect.top < innerHeight && rect.bottom > 0
        && fragmentDistance(target, max, rect.top) <= 2;
      track(aligned ? target : undefined);
      realign = false;
    }
    if (anchored) {
      const moved = pinnedScroll !== undefined && Math.abs(scrollY - Math.min(max, pinnedScroll)) > 2;
      // Native fragment scrolling can follow a layout shift after the first frame.
      // Keep that new position only if the target is still aligned.
      const away = fragmentDistance(anchored, max) > 2;
      if (away && (moved || (pinnedScroll === undefined && !realign))) {
        if (moved && anchored === hashTarget()) detachedFragment(anchored, true);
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
    } else if (max > 2 && scrollY >= max - 2) {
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
    const height = `${header.getBoundingClientRect().height}px`;
    if (viewport.style.getPropertyValue('--lds-header-height') === height) return;
    viewport.style.setProperty('--lds-header-height', height);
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
      if (target === hashTarget()) detachedFragment(target, false);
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
  historyNavigation?.addEventListener('currententrychange', event => {
    if (event.navigationType) historyTraversal = event.navigationType === 'traverse';
  });
  window.addEventListener('popstate', () => {
    // Same-fragment navigation can scroll without a hashchange. Record the native
    // destination now, before another resize can change it ahead of the next frame.
    const target = hashTarget();
    if (detachedFragment(target)) {
      if (historyTraversal) {
        track(undefined);
        realign = false;
        scheduleUpdate();
        return;
      }
      detachedFragment(target, false);
    }
    if (target && !anchored) {
      track(target);
      realign = false; // Let updateCurrent verify the browser's restored position.
      scheduleUpdate();
    } else if (anchored && target === anchored && pinnedScroll !== undefined) {
      pinnedScroll = scrollY + anchored.getBoundingClientRect().top - offset(anchored);
    }
  });
  window.addEventListener('hashchange', () => {
    const target = hashTarget();
    const nextAnchor = detachedFragment(target) ? undefined : target;
    if (nextAnchor !== anchored) {
      track(nextAnchor);
      realign = false; // The browser owns fragment scrolling and saved history positions.
    }
    scheduleUpdate();
  });
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleReflow);
  // Content can grow or shrink at the bottom of the page without a scroll event.
  new ResizeObserver(scheduleUpdate).observe(shell);
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  if (navigationType === 'navigate') {
    track(hashTarget());
    realign = Boolean(anchored);
  }
  window.addEventListener('pageshow', event => {
    if (!event.persisted && navigationType !== 'reload' && navigationType !== 'back_forward') return;
    checkRestoredFragment = true;
    // Sample on the next frame, after the browser has restored the scroll position.
    scheduleUpdate();
  });
  if (header) {
    updateHeaderHeight();
    new ResizeObserver(updateHeaderHeight).observe(header);
  }
  scheduleUpdate();
})();
