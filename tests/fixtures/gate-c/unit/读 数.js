const ids = ['A', 'A'];
// 两次请求使用同一个订单号。这里保留一条长注释，用来验证窄屏下只在源码区域横向滚动，页面本身宽度保持不变。
console.log(new Set(ids).size);
