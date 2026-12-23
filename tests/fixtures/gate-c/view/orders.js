function mount(container, orders) {
  window.orderMounts = (window.orderMounts || 0) + 1;
  const button = document.createElement('button');
  button.textContent = orders ? '扣款 ' + new Set(orders).size + ' 笔' : '再试一次';
  button.onclick = () => { button.textContent = '订单已存在'; };
  container.append(button);
}
