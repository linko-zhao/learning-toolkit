// Only the W01 paths used by the frozen diagnostic, checked against the old preview.
function mount(container, data) {
  const names = { client: '客户端', envoy: 'Envoy', api: 'Go 订单 API', mysql: 'MySQL 订单与 Outbox' };
  const labels = { 'client-envoy': 'HTTP', 'envoy-api': '代理', 'api-mysql': '写入 / 回源' };
  for (const scene of data.scenarios) {
    for (const step of scene.steps) {
      step.objects = (step.nodes ?? []).map(id => names[id]);
      step.routes = (step.edges ?? []).map(id => {
        const [from, to] = id.split('-');
        return { from: names[from], to: names[to], label: labels[id] };
      });
      step.topology = [...step.objects, ...step.routes.map(r => r.from + ' → ' + r.to + '（' + r.label + '；同步）')].join('、');
    }
  }
  container.innerHTML = `
    <section data-mbi-workbench class="lds-workbench">
      <strong>L1 · 教学模拟，不是实测。</strong>
      <div data-mbi-interaction class="lds-workbench-panel" hidden>
        <div class="lds-workbench-observation">逐步诊断五组订单记录 <span data-workbench-step></span></div>
        <div class="lds-workbench-flow lds-workbench-example" data-mbi-diagnostic></div>
        <div class="lds-workbench-line" role="status"><strong data-workbench-status></strong><p data-workbench-explanation></p></div>
        <p id="question"></p>
        <form data-workbench-parameters class="lds-workbench-field">
          <label for="scene">场景</label>
          <select id="scene" data-mbi-scenario data-value-output="scene-label"></select>
          <span id="scene-label" hidden></span>
        </form>
        <form data-workbench-predictions class="lds-workbench-field" aria-describedby="question">
          <label for="prediction">预测结果</label>
          <select id="prediction" name="prediction" data-mbi-prediction data-value-output="prediction-label">
            <option value="">暂不预测</option>
          </select>
          <span id="prediction-label" hidden></span>
        </form>
        <div class="lds-workbench-controls">
          <button data-workbench-previous>上一步</button><button data-workbench-next>下一步</button>
          <button data-workbench-play>播放</button><button data-workbench-reset>复位</button>
        </div>
        <p data-workbench-feedback role="status"></p><p data-mbi-result hidden></p>
      </div>
      <script type="application/json" data-mbi-workbench-config></script>
    </section>`;
  container.querySelector('#question').textContent = data.prediction.question;
  for (const scene of data.scenarios) container.querySelector('#scene').add(new Option(scene.label, scene.id));
  for (const text of data.prediction.options) container.querySelector('#prediction').add(new Option(text, text));
  container.querySelector('[data-mbi-workbench-config]').textContent = JSON.stringify(data);
  initializeReplay(container.getRootNode());
}
