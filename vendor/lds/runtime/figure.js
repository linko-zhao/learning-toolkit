(() => {
  if (!window.HTMLDialogElement?.prototype.showModal) return;

  function button(label) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'lds-button';
    control.textContent = label;
    return control;
  }

  // Keep the original in flow. Local SVG references must resolve inside the copy.
  function copyImage(image) {
    const copy = image.cloneNode(true);
    copy.removeAttribute('id');
    if (copy instanceof HTMLImageElement) {
      copy.loading = 'eager';
      if (image.currentSrc) {
        copy.removeAttribute('srcset');
        copy.src = image.currentSrc;
      }
      return copy;
    }
    const ids = new Map();
    let serial = 0;
    for (const node of copy.querySelectorAll('[id]')) {
      let id;
      do { id = 'lds-view-' + ++serial; } while (document.getElementById(id));
      ids.set(node.id, id);
      node.id = id;
    }
    for (const node of [copy, ...copy.querySelectorAll('*')]) {
      for (const attr of node.attributes) {
        if (['aria-labelledby', 'aria-describedby'].includes(attr.name)) {
          attr.value = attr.value.split(/\s+/).map(id => ids.get(id) || id).join(' ');
        } else if (attr.localName === 'href' && attr.value.startsWith('#')) {
          const id = ids.get(attr.value.slice(1));
          if (id) attr.value = '#' + id;
        } else if (attr.value.includes('url(')) {
          attr.value = attr.value.replace(/url\(\s*['"]?#([^'")\s]+)['"]?\s*\)/g,
            (value, id) => ids.has(id) ? 'url(#' + ids.get(id) + ')' : value);
        }
      }
    }
    return copy;
  }

  // A viewBox-only SVG in an img gets a browser default naturalWidth (often 300).
  function originalWidth(image) {
    if (image instanceof SVGSVGElement) {
      return image.width.baseVal.unitType === SVGLength.SVG_LENGTHTYPE_PERCENTAGE
        ? image.viewBox.baseVal.width : image.width.baseVal.value;
    }
    const src = image.currentSrc || image.src;
    if (/^data:image\/svg\+xml[;,]/i.test(src)) {
      try {
        const comma = src.indexOf(',');
        const data = decodeURIComponent(src.slice(comma + 1));
        const xml = /;base64$/i.test(src.slice(0, comma)) ? atob(data) : data;
        const svg = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
        if (!svg.hasAttribute('width') || svg.getAttribute('width').endsWith('%')) {
          return svg.viewBox.baseVal.width || image.naturalWidth;
        }
      } catch { /* Fall back to the browser's intrinsic size. */ }
    }
    return image.naturalWidth;
  }

  function figureSource(figure) {
    for (let owner = figure; owner; owner = owner.parentElement?.closest('.lds-figure')) {
      for (const source of owner.querySelectorAll('.lds-figure-source')) {
        if (source.closest('.lds-figure') === owner) return source.textContent.trim();
      }
    }
  }

  let activeViewer;
  function openViewer(trigger, image, title, description) {
    if (activeViewer?.open) return;
    const { scrollX, scrollY, innerWidth, innerHeight } = window;
    const dialog = document.createElement('dialog');
    dialog.className = 'lds-viewer';
    dialog.setAttribute('aria-label', title);
    const toolbar = document.createElement('div');
    const fit = button('适屏');
    const original = button('原始尺寸');
    const close = button('关闭');
    toolbar.append(fit, original, close);
    const stage = document.createElement('div');
    stage.className = 'lds-viewer-stage';
    stage.tabIndex = 0;
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-label', '图解，原始尺寸下可滚动');
    const copy = copyImage(image);
    stage.append(copy);
    const caption = document.createElement('div');
    caption.className = 'lds-viewer-caption';
    caption.textContent = description;
    caption.tabIndex = 0;
    dialog.append(toolbar, stage, caption);

    function resize(fitted) {
      fit.setAttribute('aria-pressed', String(fitted));
      original.setAttribute('aria-pressed', String(!fitted));
      copy.style.width = fitted ? '100%' : (originalWidth(image) || image.clientWidth) + 'px';
      copy.style.height = fitted ? '100%' : 'auto';
      stage.scrollTo(0, 0);
    }
    fit.onclick = () => resize(true);
    original.onclick = () => resize(false);
    close.onclick = () => dialog.close();
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const end = caption.tabIndex === 0 ? caption : stage;
      // Clicking or resizing can leave focus on the caption even with tabindex="-1".
      const atEnd = event.target === end || event.target === caption;
      // Clicking toolbar whitespace or padding can focus the dialog itself.
      if (event.target === dialog || (event.shiftKey ? event.target === fit : atEnd)) {
        event.preventDefault();
        (event.shiftKey ? end : fit).focus();
      }
    });
    dialog.onclick = event => {
      if (event.target !== dialog) return;
      const { top, bottom, left, right } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
    };
    const observer = new ResizeObserver(() => {
      caption.tabIndex = caption.scrollHeight > caption.clientHeight ? 0 : -1;
    });
    dialog.onclose = () => {
      observer.disconnect();
      dialog.remove();
      // A new viewer may already be open when the queued close event arrives.
      if (activeViewer !== dialog) return;
      activeViewer = null;
      document.documentElement.classList.remove('lds-viewing', 'lds-viewing-gutter');
      trigger.focus({ preventScroll: true });
      if (innerWidth === window.innerWidth && innerHeight === window.innerHeight) {
        window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
      } else {
        trigger.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    };
    document.body.append(dialog);
    if (document.documentElement.clientWidth < innerWidth) document.documentElement.classList.add('lds-viewing-gutter');
    document.documentElement.classList.add('lds-viewing');
    resize(true);
    activeViewer = dialog;
    dialog.showModal();
    observer.observe(caption);
  }

  for (const media of document.querySelectorAll('.lds-figure > :is(.lds-figure-media, .lds-figure-scroll)')) {
    const image = media.querySelector(':scope > :is(img, svg)');
    if (!image) continue;
    const figure = media.parentElement;
    const caption = figure.querySelector(':scope > figcaption');
    const description = (caption?.querySelector('.lds-figure-caption') ?? caption)?.textContent.trim();
    let header = figure.querySelector(':scope > .lds-figure-header');
    const title = header?.querySelector(':is(h3,h4)')?.textContent.trim()
      || image.alt || image.querySelector('title')?.textContent || description || '图解';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'lds-icon-button lds-figure-open';
    trigger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5M7 10h6m-3-3v6" stroke-linecap="round"/></svg>';
    trigger.setAttribute('aria-label', '放大查看 ' + title);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.onclick = () => {
      const current = media.querySelector(':scope > :is(img, svg)');
      if (current) openViewer(trigger, current, title, [description, figureSource(figure)].filter(Boolean).join(' '));
    };
    if (!header) {
      header = document.createElement('header');
      header.className = 'lds-figure-header';
      media.before(header);
    }
    header.append(trigger);
  }
})();
