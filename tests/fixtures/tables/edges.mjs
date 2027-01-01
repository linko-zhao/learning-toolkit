const twoColumns = heading => [
  `| ${heading} | 末 |`,
  '| --- | --- |',
  '| A | B |',
];
const wideTwo = twoColumns('W'.repeat(18));
const wideFour = [
  '| WWWW | WWWW | WWW | WWW |',
  '| --- | --- | --- | --- |',
  '| A | B | C | D |',
];
const short = ['| Café Café | Café Café |', '| --- | --- |', '| A | B |'];
const quote = (table, prefix) => table.map(line => prefix + line);
const codes = (first, second) => ['| 参数 | 对照 |', '| --- | --- |', `| \`${first}\` | \`${second}\` |`];

export const tableEdgeFixture = [
  ['# 窄屏宽度边界'], wideTwo, quote(wideTwo, '> '), quote(wideTwo, '> > '),
  wideFour, quote(wideFour, '> '), short, short.map(line => line.normalize('NFD')),
  quote(twoColumns('का'.repeat(12)), '> > '),
  quote(twoColumns('O'.repeat(18)), '> > > '),
  quote(twoColumns('HTTP_HEADER_ACCEPT'), '> > > '),
  ...Array.from('QDNU', letter => quote(twoColumns(letter.repeat(18)), '> > > ')),
  quote(twoColumns('I'.repeat(18)), '> > > '),
  codes('ttl_ttl_ttl_ttl', 'rtt_rtt_rtt_rtt'), codes('ttl', 'rtt'),
  quote(['| 列 | 列 |', '| --- | --- |', '| 已经核验的值 | 已经核验的值 |'], '> > > > '),
  quote(['| 序 | 序 |', '| --- | --- |', '| 确认状态 | 确认状态 |'], '> > > > '),
].map(block => block.join('\n')).join('\n\n');

// Font fallback can move का and HTTP_HEADER_ACCEPT across the 320px
// overflow boundary. Both still need a conditional cue in static output.
export const tableEdgeOverflow = [true, true, true, true, true, false, false, 'font-dependent', true, 'font-dependent',
  true, true, true, true, false, true, false, true, false];
export const tableEdgeCues = tableEdgeOverflow.map(overflow => overflow !== false);
