import {
  computeLineDiff,
  evaluateRegexMatches,
  formatJsonText,
} from '../utils/studentToolsLogic';

export type ToolsWorkerRequest =
  | { id: number; type: 'diff'; aText: string; bText: string; ignoreWhitespace: boolean }
  | { id: number; type: 'json'; raw: string; mode: 'format' | 'minify' | 'sort'; indent: '2' | '4' | 't' }
  | { id: number; type: 'regex'; pattern: string; flags: string; text: string; replaceWith: string };

self.onmessage = (event: MessageEvent<ToolsWorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'diff') {
      const result = computeLineDiff(msg.aText, msg.bText, msg.ignoreWhitespace);
      self.postMessage({ id: msg.id, ok: true, result });
      return;
    }
    if (msg.type === 'json') {
      const result = formatJsonText(msg.raw, msg.mode, msg.indent);
      self.postMessage({ id: msg.id, ok: true, result });
      return;
    }
    if (msg.type === 'regex') {
      const result = evaluateRegexMatches(msg.pattern, msg.flags, msg.text, msg.replaceWith);
      self.postMessage({ id: msg.id, ok: true, result });
    }
  } catch (err) {
    self.postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Worker execution failed',
    });
  }
};
