// Course-side fixture for the eight frozen L01 simulations. No model or tool calls.
function mount(container, { input, prediction, steps }) {
  container.innerHTML = `
    <section tabindex="-1" aria-label="模拟回放">
      <strong>教学模拟</strong> <select aria-label="定位实验场景"></select>
      <p></p>
      <form><fieldset><legend></legend></fieldset>
        <button>检查预测</button> <button type="reset">复位</button>
      </form>
      <output></output>
      <div hidden>
        <button>上一步</button> <button>播放</button> <button>下一步</button>
        <span></span><p role="status"></p><pre></pre>
      </div>
    </section>`;
  const get = selector => container.querySelector(selector);
  get('p').textContent = input;
  get('legend').textContent = prediction.question;
  const form = get('form');
  prediction.choices.forEach((choice, i) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'prediction';
    radio.value = String(i);
    radio.required = true;
    label.append(radio, choice);
    get('fieldset').append(label);
  });

  const [previous, play, next] = container.querySelectorAll('section > div button');
  let index = 0;
  let timer;
  function pause() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = '播放';
  }
  function show(i) {
    index = i;
    const step = steps[i];
    previous.disabled = i === 0;
    next.disabled = i === steps.length - 1;
    play.disabled = next.disabled || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (next.disabled) pause();
    get('span').textContent = '第 ' + i + ' / ' + (steps.length - 1) + ' 步';
    get('[role=status]').textContent = step.explanation;
    get('pre').textContent = step.snapshot;
  }
  previous.onclick = () => { pause(); show(index - 1); };
  next.onclick = () => { pause(); show(index + 1); };
  play.onclick = () => {
    if (timer) return pause();
    timer = setInterval(() => show(index + 1), 1750);
    play.textContent = '暂停';
  };
  form.onreset = form.onchange = () => {
    pause();
    get('output').textContent = '';
    get('div').hidden = true;
  };
  form.onsubmit = event => {
    event.preventDefault();
    pause();
    const selected = Number(form.elements.prediction.value);
    get('output').textContent = (selected === prediction.answer ? '预测正确。' : '预测不正确。') + prediction.feedback[selected];
    get('div').hidden = false;
    show(0);
  };

  // Mounting is synchronous. Collect successfully mounted peers in document order.
  const host = container.getRootNode().host;
  host.dataset.mar = host.previousElementSibling.querySelector('a[download]').textContent;
  queueMicrotask(() => {
    const peers = [...document.querySelectorAll('[data-mar]')];
    const jump = get('select');
    for (const peer of peers) jump.add(new Option(peer.dataset.mar, peer.dataset.mar, false, peer === host));
    jump.onchange = () => {
      pause();
      const destination = peers[jump.selectedIndex].shadowRoot.querySelector('section');
      jump.selectedIndex = peers.indexOf(host);
      destination.focus({ preventScroll: true });
      destination.scrollIntoView({ block: 'start' });
    };
  });
}
