function mount(container, data) {
  const cache = new Set()
  let count = 0
  let hits = 0
  const button = document.createElement("button")
  button.type = "button"
  const status = document.createElement("p")
  status.setAttribute("aria-live", "polite")
  function reset() {
    cache.clear()
    count = hits = 0
    status.textContent = "缓存为空。"
    button.textContent = "请求 " + data[0]
  }
  button.onclick = () => {
    if (count === data.length) return reset()
    const key = data[count++]
    const hit = cache.has(key)
    if (hit) hits++
    cache.add(key)
    status.textContent = "第 " + count + " 次请求 " + key +
      (hit ? " 命中" : " 未命中") + "，当前缓存为 " + [...cache].join("、") +
      "。累计命中 " + hits + " 次，共请求 " + count + " 次。"
    if (count === data.length) {
      status.textContent += "命中率为 " + (100 * hits / count) + "%。"
      button.textContent = "重新开始"
    } else {
      button.textContent = "请求 " + data[count]
    }
  }
  reset()
  container.append(button, status)
}
