export interface IdrisMarkdownBlock {
  type: 'paragraph' | 'heading' | 'list' | 'blockquote' | 'table' | 'code' | 'math';
  content: string;
  level?: 1 | 2 | 3;
  ordered?: boolean;
  items?: string[];
  headers?: string[];
  rows?: string[][];
  lang?: string;
  isOpenFence?: boolean;
}

function isTableDividerLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length >= 1 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

export function parseStreamingMarkdownBlocks(content: string): IdrisMarkdownBlock[] {
  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: IdrisMarkdownBlock[] = [];

  let inCode = false;
  let codeLang = '';
  let codeLines: string[] = [];
  let textLines: string[] = [];

  const flushTextLines = (rawLines: string[]) => {
    let i = 0;
    while (i < rawLines.length) {
      const line = rawLines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Block math $$...$$
      if (trimmed.startsWith('$$')) {
        if (trimmed.endsWith('$$') && trimmed.length > 4) {
          blocks.push({ type: 'math', content: trimmed.slice(2, -2).trim() });
          i += 1;
          continue;
        }
        const mathBuf: string[] = [trimmed.slice(2)];
        i += 1;
        while (i < rawLines.length && !rawLines[i].trim().endsWith('$$')) {
          mathBuf.push(rawLines[i]);
          i += 1;
        }
        if (i < rawLines.length) {
          mathBuf.push(rawLines[i].trim().slice(0, -2));
          i += 1;
        }
        blocks.push({ type: 'math', content: mathBuf.join('\n').trim() });
        continue;
      }

      // Headings H1 - H3
      const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        blocks.push({
          type: 'heading',
          level: headingMatch[1].length as 1 | 2 | 3,
          content: headingMatch[2].trim(),
        });
        i += 1;
        continue;
      }

      // Markdown GFM Table
      if (
        trimmed.includes('|') &&
        i + 1 < rawLines.length &&
        isTableDividerLine(rawLines[i + 1])
      ) {
        const headers = splitTableRow(line);
        i += 2;
        const rows: string[][] = [];
        while (i < rawLines.length && rawLines[i].trim().includes('|')) {
          rows.push(splitTableRow(rawLines[i]));
          i += 1;
        }
        blocks.push({ type: 'table', content: '', headers, rows });
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < rawLines.length && rawLines[i].trim().startsWith('>')) {
          quoteLines.push(rawLines[i].trim().replace(/^>\s?/, ''));
          i += 1;
        }
        blocks.push({ type: 'blockquote', content: quoteLines.join('\n') });
        continue;
      }

      // Unordered List
      if (/^[-*•]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < rawLines.length && /^[-*•]\s+/.test(rawLines[i].trim())) {
          items.push(rawLines[i].trim().replace(/^[-*•]\s+/, ''));
          i += 1;
        }
        blocks.push({ type: 'list', ordered: false, items, content: '' });
        continue;
      }

      // Ordered List
      if (/^\d+[.)]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < rawLines.length && /^\d+[.)]\s+/.test(rawLines[i].trim())) {
          items.push(rawLines[i].trim().replace(/^\d+[.)]\s+/, ''));
          i += 1;
        }
        blocks.push({ type: 'list', ordered: true, items, content: '' });
        continue;
      }

      // Paragraph
      const paraLines: string[] = [];
      while (i < rawLines.length) {
        const curTrimmed = rawLines[i].trim();
        if (
          !curTrimmed ||
          curTrimmed.startsWith('$$') ||
          /^(#{1,3})\s+/.test(curTrimmed) ||
          curTrimmed.startsWith('>') ||
          /^[-*•]\s+/.test(curTrimmed) ||
          /^\d+[.)]\s+/.test(curTrimmed) ||
          (curTrimmed.includes('|') &&
            i + 1 < rawLines.length &&
            isTableDividerLine(rawLines[i + 1]))
        ) {
          break;
        }
        paraLines.push(rawLines[i]);
        i += 1;
      }
      if (paraLines.length > 0) {
        blocks.push({ type: 'paragraph', content: paraLines.join('\n') });
      } else {
        i += 1;
      }
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inCode) {
      if (trimmed.startsWith('```')) {
        if (textLines.length > 0) {
          flushTextLines(textLines);
          textLines = [];
        }
        inCode = true;
        codeLang = trimmed.slice(3).trim().toUpperCase() || 'CODE';
        codeLines = [];
      } else {
        textLines.push(line);
      }
    } else if (trimmed === '```' || trimmed.startsWith('```')) {
      blocks.push({
        type: 'code',
        lang: codeLang,
        content: codeLines.join('\n'),
        isOpenFence: false,
      });
      inCode = false;
      codeLang = '';
      codeLines = [];
    } else {
      codeLines.push(line);
    }
  }

  if (inCode) {
    blocks.push({
      type: 'code',
      lang: codeLang,
      content: codeLines.join('\n'),
      isOpenFence: true,
    });
  } else if (textLines.length > 0) {
    flushTextLines(textLines);
  }

  return blocks;
}
