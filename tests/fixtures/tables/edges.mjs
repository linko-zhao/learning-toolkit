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

export const tableEdgeFixture = [
  ['# 窄屏宽度边界'], wideTwo, quote(wideTwo, '> '), quote(wideTwo, '> > '),
  wideFour, quote(wideFour, '> '), short, short.map(line => line.normalize('NFD')),
  quote(twoColumns('का'.repeat(12)), '> > '),
  quote(twoColumns('O'.repeat(18)), '> > > '),
  quote(twoColumns('HTTP_HEADER_ACCEPT'), '> > > '),
  ...Array.from('QDNU', letter => quote(twoColumns(letter.repeat(18)), '> > > ')),
  quote(twoColumns('I'.repeat(18)), '> > > '),
].map(block => block.join('\n')).join('\n\n');

export const tableEdgeCues = [true, true, true, true, true, false, false, true, true, false,
  true, true, true, true, false];
