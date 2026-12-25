/** 检索片段：正文的一段，或整块代码 */
export interface Chunk {
  seq: number;
  text: string;
  /** 本段里被高亮或批注的文字，没有则为 null */
  highlight: string | null;
  /** 是否代码块 */
  code: boolean;
}

const BLOCK_END =
  /<\/(?:p|h[1-6]|li|blockquote|div|tr|td|th|section|article)\s*>/gi;
const HIGHLIGHT =
  /<mark\b[^>]*>([\s\S]*?)<\/mark>|<span\b[^>]*highlight-red[^>]*>([\s\S]*?)<\/span>/gi;
const PRE = /<pre\b[^>]*>([\s\S]*?)<\/pre>/gi;
const BR = /<br\s*\/?>/gi;
const TAG = /<[^>]*>/g;
// 用私用区字符当占位符：剥掉标签后的正文里几乎不会出现
const CODE_MARK = /^\uE000CODE(\d+)\uE000$/;
const MAX_CHUNK = 800;
const MIN_CHUNK = 12;

/** 去掉标签，只留文字 */
export function stripTags(html: string): string {
  return html.replace(TAG, '');
}

function fromCodePoint(raw: string, radix: number): string {
  const code = parseInt(raw, radix);
  return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
    ? String.fromCodePoint(code)
    : '';
}

/** 解码常见 HTML 实体 */
export function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => fromCodePoint(hex, 16))
    .replace(/&#(\d+);/g, (_m, dec: string) => fromCodePoint(dec, 10))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

/** 富文本 HTML → 纯文本，保留段落换行 */
export function htmlToText(html: string): string {
  if (!html) return '';
  const withCode = html.replace(PRE, (_m, inner: string) => {
    const code = decodeEntities(stripTags(inner)).trim();
    return code ? `\n${code}\n` : '\n';
  });
  return decodeEntities(
    stripTags(withCode.replace(BR, '\n').replace(BLOCK_END, '\n')),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 超长段落按句读切开，单段不超过 MAX_CHUNK */
function splitLong(text: string): string[] {
  if (text.length <= MAX_CHUNK) return [text];
  const parts: string[] = [];
  let rest = text;
  while (rest.length > MAX_CHUNK) {
    const window = rest.slice(0, MAX_CHUNK);
    let cut = -1;
    for (const mark of ['。', '！', '？', '；', '. ', '! ', '? ', '; ']) {
      cut = Math.max(cut, window.lastIndexOf(mark) + mark.length);
    }
    const at = cut >= MAX_CHUNK / 3 ? cut : MAX_CHUNK;
    parts.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) parts.push(rest);
  return parts.filter((p) => p.length > 0);
}

/** 把一篇条目的正文切成检索片段：段落各成一段，代码块整块保留 */
export function chunkHtml(html: string): Chunk[] {
  if (!html || !html.trim()) return [];

  const highlights: string[] = [];
  for (const m of html.matchAll(HIGHLIGHT)) {
    const raw = decodeEntities(stripTags(m[1] ?? m[2] ?? ''))
      .replace(/\s+/g, ' ')
      .trim();
    if (raw.length >= 2) highlights.push(raw);
  }

  const codeBlocks: string[] = [];
  const marked = html.replace(PRE, (_m, inner: string) => {
    const code = decodeEntities(stripTags(inner))
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (!code) return '\n';
    codeBlocks.push(code);
    return `\n\uE000CODE${codeBlocks.length - 1}\uE000\n`;
  });

  const plain = decodeEntities(
    stripTags(marked.replace(BR, '\n').replace(BLOCK_END, '\n')),
  );

  const pieces: Chunk[] = [];
  for (const raw of plain.split('\n')) {
    const line = raw.replace(/[ \t\u00a0]+/g, ' ').trim();
    if (!line) continue;
    const code = line.match(CODE_MARK);
    if (code) {
      const block = codeBlocks[Number(code[1])];
      if (block) {
        pieces.push({ seq: 0, text: block, highlight: null, code: true });
      }
      continue;
    }
    for (const piece of splitLong(line)) {
      pieces.push({ seq: 0, text: piece, highlight: null, code: false });
    }
  }

  // 太短的段落并入下一段，避免只有一两个字的小标题单独成段
  const merged: Chunk[] = [];
  let pending = '';
  for (const piece of pieces) {
    if (piece.code) {
      if (pending) {
        merged.push({ seq: 0, text: pending, highlight: null, code: false });
        pending = '';
      }
      merged.push(piece);
      continue;
    }
    if (piece.text.length < MIN_CHUNK) {
      pending = pending ? `${pending} ${piece.text}` : piece.text;
      continue;
    }
    merged.push({
      seq: 0,
      text: pending ? `${pending} ${piece.text}` : piece.text,
      highlight: null,
      code: false,
    });
    pending = '';
  }
  if (pending)
    merged.push({ seq: 0, text: pending, highlight: null, code: false });

  return merged.map((chunk, i) => ({
    ...chunk,
    seq: i,
    highlight:
      highlights.filter((h) => chunk.text.includes(h)).join(' / ') || null,
  }));
}
