import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const noticeFile = fileURLToPath(new URL('../NOTICE', import.meta.url));
// Pin only the reviewed third-party section, including its final LF.
const digest = '1ead73a29f8b2ad4fb53f78a2c0ee83c04239039b03ac43b0c3dd67ef72b3fae';

export function noticeComment() {
  let source: string;
  try {
    if (!lstatSync(noticeFile).isFile()) throw new Error();
    source = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(noticeFile));
  } catch {
    throw new Error('无法读取随包 NOTICE，请重新安装 Learning Toolkit');
  }
  const start = source.search(/^以下 MIT 文本/m);
  const section = source.slice(start).replaceAll('\r\n', '\n');
  if (start < 0 || section.includes('--') || createHash('sha256').update(section).digest('hex') !== digest) {
    throw new Error('随包 NOTICE 的第三方声明不完整或已更改，请重新安装 Learning Toolkit');
  }
  return `<!--\n${section}-->`;
}
