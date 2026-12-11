/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Copy,
  Edit2,
  HelpCircle,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Send,
  Square,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import { api, ApiError } from '../utils/api';
import { recordDailyActivity } from '../utils/streak';
import { IdrisAvatar } from './IdrisBrandMark';
import {
  deleteConversation,
  getAllConversations,
  getConversation,
  saveConversation,
  type IdrisChatMessage,
  type IdrisConversationRecord,
} from '../utils/idrisStore';
import { parseStreamingMarkdownBlocks } from './idrisMarkdown';
import { ToolConfirmDialog } from './tools/ToolShell';

export const IDRIS_SESSION_STORAGE_KEY = 'crovo_idris_active_conv_id';

export interface IdrisContextPayload {
  grade?: string;
  subject?: string;
  levelNumber?: number;
  levelName?: string;
  lessonTitle?: string;
  questionText?: string;
  correctAnswer?: string;
  codeSnippet?: string;
  explanation?: string;
}

interface IdrisTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialContext?: IdrisContextPayload | null;
  pageMode?: boolean;
  onClearContext?: () => void;
}

interface CurriculumStarter {
  id: string;
  tag: string;
  title: string;
  prompt: string;
  icon: 'code' | 'book';
}

const CURRICULUM_STARTERS: CurriculumStarter[] = [
  {
    id: 'java-qureo',
    tag: 'Java · QUREO',
    title: 'شرح الحلقات التكرارية والمصفوفات في Java',
    prompt: 'اشرح لي الحلقات التكرارية (for / while) والمصفوفات في Java ضمن منهج QUREO بمثال بسيط وواضح.',
    icon: 'code',
  },
  {
    id: 'python-qureo',
    tag: 'Python · QUREO',
    title: 'الفرق بين List و Dictionary في Python',
    prompt: 'اشرح الفرق بين القوائم (List) والقواميس (Dictionary) في Python مع أمثلة عملية من منهج QUREO.',
    icon: 'code',
  },
  {
    id: 'finance-bac1',
    tag: 'الثقافة المالية · أولى بكالوريا',
    title: 'أساسيات الميزانية والادخار الشخصي',
    prompt: 'لخّص أهم مفاهيم التخطيط المالي وإعداد الميزانية والادخار في مادة الثقافة المالية لأولى بكالوريا.',
    icon: 'book',
  },
  {
    id: 'finance-bac2',
    tag: 'الثقافة المالية · تانية بكالوريا',
    title: 'مبادئ الاستثمار وإدارة المخاطر المالية',
    prompt: 'اشرح مبادئ الاستثمار وتنويع المخاطر في الثقافة المالية لتانية بكالوريا بأسلوب مبسط مع مثال حسابي.',
    icon: 'book',
  },
];

let msgSeq = 0;
function nextMsgId(prefix: 'u' | 'm'): string {
  msgSeq += 1;
  return `${prefix}-${Date.now()}-${msgSeq}`;
}

function copyTextSafe(text: string): void {
  const fallbackCopy = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      // Ignore if blocked
    }
  };

  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text).catch(fallbackCopy);
  } else {
    fallbackCopy();
  }
}

function buildContextGreeting(ctx: IdrisContextPayload | null | undefined): string {
  if (ctx && (ctx.lessonTitle || ctx.questionText || ctx.levelName)) {
    const topic = ctx.lessonTitle || ctx.levelName || 'التمرين الحالي';
    const metaParts = [ctx.subject, ctx.grade, ctx.levelNumber ? `المستوى ${ctx.levelNumber}` : null].filter(Boolean);
    const metaSuffix = metaParts.length > 0 ? ` (${metaParts.join(' · ')})` : '';
    return `نركّز الآن على **${topic}**${metaSuffix}.\n\nاسألني عن أي سطر في الكود أو فكرة السؤال وسأشرحها لك خطوة بخطوة.`;
  }

  return '';
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|\$[^$\n]+\$)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={idx} className="italic text-slate-800">
          {token.slice(1, -1)}
        </em>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          dir="ltr"
          className="inline-block mx-0.5 px-1.5 py-0.5 rounded-md bg-indigo-50/90 border border-indigo-200/70 text-indigo-800 font-['JetBrains_Mono'] text-[11px] sm:text-xs"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('$') && token.endsWith('$') && token.length > 2) {
      return (
        <span
          key={idx}
          dir="ltr"
          className="inline-block mx-0.5 px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-900 font-mono text-xs"
        >
          {token.slice(1, -1)}
        </span>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

interface StreamingChatBubbleProps {
  content: string;
  isUser: boolean;
  isStreaming?: boolean;
}

export const StreamingChatBubble: React.FC<StreamingChatBubbleProps> = React.memo(
  ({ content, isUser, isStreaming }) => {
    const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

    const blocks = useMemo(
      () => (isUser ? [] : parseStreamingMarkdownBlocks(content)),
      [content, isUser]
    );

    if (isUser) {
      return <div className="whitespace-pre-wrap break-words leading-relaxed">{content}</div>;
    }

    return (
      <div className="space-y-3 text-slate-800">
        {blocks.map((block, segIdx) => {
          const isLastBlock = segIdx === blocks.length - 1;
          const activeStreamClass = isStreaming && isLastBlock ? 'crovo-stream-blur-in' : '';
          if (block.type === 'code') {
            return (
              <div
                key={segIdx}
                className={`clay-inset rounded-2xl overflow-hidden border border-white/80 ${activeStreamClass}`}
              >
                <div className="px-3 py-1.5 bg-white/65 border-b border-slate-200/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-indigo-700">
                    {block.lang || 'CODE'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      copyTextSafe(block.content);
                      setCopiedCodeIdx(segIdx);
                      window.setTimeout(() => setCopiedCodeIdx(null), 1500);
                    }}
                    className="min-h-[30px] px-2 rounded-lg text-[10px] font-bold font-ios text-slate-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCodeIdx === segIdx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>نسخ الكود</span>
                      </>
                    )}
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="p-3 text-[11px] sm:text-xs font-['JetBrains_Mono'] leading-relaxed text-indigo-900 whitespace-pre-wrap break-words overflow-x-auto text-left"
                >
                  <code>{block.content}</code>
                </pre>
              </div>
            );
          }

          if (block.type === 'math') {
            return (
              <div
                key={segIdx}
                dir="ltr"
                className={`clay-inset rounded-xl px-3.5 py-2.5 text-center font-mono text-xs sm:text-sm font-bold text-slate-900 overflow-x-auto ${activeStreamClass}`}
              >
                {block.content}
              </div>
            );
          }

          if (block.type === 'heading') {
            const cls =
              block.level === 1
                ? 'text-base sm:text-lg font-black text-slate-900'
                : block.level === 2
                ? 'text-sm sm:text-base font-black text-slate-900'
                : 'text-xs sm:text-sm font-extrabold text-indigo-900';
            return (
              <div key={segIdx} className={`${cls} leading-snug pt-0.5 ${activeStreamClass}`}>
                {renderInlineFormatting(block.content)}
              </div>
            );
          }

          if (block.type === 'blockquote') {
            return (
              <blockquote
                key={segIdx}
                className={`border-r-4 border-indigo-500 bg-indigo-50/55 rounded-l-xl pr-3 pl-2.5 py-2 text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed ${activeStreamClass}`}
              >
                {renderInlineFormatting(block.content)}
              </blockquote>
            );
          }

          if (block.type === 'list' && block.items) {
            return block.ordered ? (
              <ol
                key={segIdx}
                className={`space-y-1.5 list-decimal pr-5 text-xs sm:text-sm leading-relaxed ${activeStreamClass}`}
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="break-words">
                    {renderInlineFormatting(item)}
                  </li>
                ))}
              </ol>
            ) : (
              <ul
                key={segIdx}
                className={`space-y-1.5 pr-1 text-xs sm:text-sm leading-relaxed ${activeStreamClass}`}
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
                    <span className="flex-1 min-w-0 break-words">{renderInlineFormatting(item)}</span>
                  </li>
                ))}
              </ul>
            );
          }

          if (block.type === 'table' && block.headers) {
            return (
              <div
                key={segIdx}
                className={`overflow-x-auto rounded-xl border border-slate-200/80 bg-white/75 ${activeStreamClass}`}
              >
                <table className="w-full border-collapse text-xs text-right">
                  <thead>
                    <tr className="bg-indigo-50/80 border-b border-slate-200">
                      {block.headers.map((h, hIdx) => (
                        <th key={hIdx} className="px-3 py-2 font-black text-slate-900 whitespace-nowrap">
                          {renderInlineFormatting(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(block.rows || []).map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-slate-200/60 last:border-b-0">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 text-slate-700 align-top">
                            {renderInlineFormatting(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }

          return (
            <div
              key={segIdx}
              className={`whitespace-pre-wrap break-words leading-relaxed ${activeStreamClass}`}
            >
              {renderInlineFormatting(block.content)}
            </div>
          );
        })}
      </div>
    );
  }
);

StreamingChatBubble.displayName = 'StreamingChatBubble';

export const IdrisTutorModal: React.FC<IdrisTutorModalProps> = ({
  isOpen,
  onClose,
  initialContext,
  pageMode = false,
  onClearContext,
}) => {
  const [conversations, setConversations] = useState<IdrisConversationRecord[]>([]);
  const [currentConvId, setCurrentConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<IdrisChatMessage[]>(() => {
    const greeting = buildContextGreeting(initialContext);
    return greeting ? [{ id: nextMsgId('m'), role: 'model', content: greeting }] : [];
  });
  const [context, setContext] = useState<IdrisContextPayload | null>(initialContext || null);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState<string | null>(null);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [pendingDeleteConvId, setPendingDeleteConvId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamedReplyRef = useRef<string>('');
  const sendingLockRef = useRef(false);
  const messagesRef = useRef<IdrisChatMessage[]>(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const persistActiveConvPointer = useCallback((convId: string) => {
    try {
      sessionStorage.setItem(IDRIS_SESSION_STORAGE_KEY, convId);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Load conversations on mount or open
  useEffect(() => {
    if (!isOpen) return;
    void (async () => {
      const list = await getAllConversations();
      setConversations(list);

      let storedActiveId: string | null = null;
      try {
        storedActiveId = sessionStorage.getItem(IDRIS_SESSION_STORAGE_KEY);
      } catch {
        storedActiveId = null;
      }

      if (initialContext) {
        const newId = nextMsgId('m');
        const greeting = buildContextGreeting(initialContext);
        const initialMessages: IdrisChatMessage[] = greeting
          ? [{ id: nextMsgId('m'), role: 'model', content: greeting }]
          : [];
        const ctxRecord: IdrisConversationRecord = {
          id: newId,
          title: initialContext.lessonTitle || initialContext.subject || 'شرح تمرين',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          context: initialContext,
          messages: initialMessages,
        };
        await saveConversation(ctxRecord);
        const updatedList = await getAllConversations();
        setConversations(updatedList);
        setCurrentConvId(newId);
        setMessages(initialMessages);
        setContext(initialContext);
        persistActiveConvPointer(newId);
        return;
      }

      const preferred =
        (storedActiveId && list.find((c) => c.id === storedActiveId)) ||
        (list.length > 0 ? list[0] : null);

      if (preferred && !currentConvId) {
        setCurrentConvId(preferred.id);
        setMessages(preferred.messages);
        setContext(preferred.context || null);
        persistActiveConvPointer(preferred.id);
      } else if (list.length === 0) {
        const newId = nextMsgId('m');
        const initialRecord: IdrisConversationRecord = {
          id: newId,
          title: 'محادثة جديدة',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          context: null,
          messages: [],
        };
        await saveConversation(initialRecord);
        setConversations([initialRecord]);
        setCurrentConvId(newId);
        setMessages([]);
        persistActiveConvPointer(newId);
      }
    })();
  }, [isOpen, initialContext]);

  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent, scrollToBottom]);

  // Auto-resize textarea vertically
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(136, Math.max(44, el.scrollHeight))}px`;
  }, [input]);

  // Save current conversation whenever user/assistant messages exist
  useEffect(() => {
    if (!currentConvId || messages.length === 0) return;
    void (async () => {
      const existing = await getConversation(currentConvId);
      const firstUserMsg = messages.find((m) => m.role === 'user');
      let title = existing?.title || 'محادثة جديدة';
      if (
        (!existing || existing.title === 'محادثة جديدة' || existing.title === 'محادثة جديدة مع إدريس') &&
        firstUserMsg
      ) {
        title = firstUserMsg.content.slice(0, 36).trim() || 'محادثة إدريس';
      }
      const record: IdrisConversationRecord = {
        id: currentConvId,
        title,
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: Date.now(),
        context,
        messages,
      };
      await saveConversation(record);
      const updatedList = await getAllConversations();
      setConversations(updatedList);
    })();
  }, [messages, currentConvId, context]);

  const handleNewChat = useCallback(async () => {
    abortControllerRef.current?.abort();
    const newId = nextMsgId('m');
    const freshRecord: IdrisConversationRecord = {
      id: newId,
      title: 'محادثة جديدة',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      context: null,
      messages: [],
    };
    await saveConversation(freshRecord);
    setConversations(await getAllConversations());
    setCurrentConvId(newId);
    setMessages([]);
    setContext(null);
    setTutorError(null);
    setLastFailedPrompt(null);
    persistActiveConvPointer(newId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
    onClearContext?.();
  }, [onClearContext, persistActiveConvPointer]);

  const handleSelectConversation = useCallback(
    async (convId: string) => {
      abortControllerRef.current?.abort();
      const record = await getConversation(convId);
      if (!record) return;
      setCurrentConvId(record.id);
      setMessages(record.messages);
      setContext(record.context || null);
      setTutorError(null);
      setLastFailedPrompt(null);
      persistActiveConvPointer(record.id);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    },
    [persistActiveConvPointer]
  );

  const confirmDeleteConversation = useCallback(async () => {
    const convId = pendingDeleteConvId;
    setPendingDeleteConvId(null);
    if (!convId) return;
    await deleteConversation(convId);
    const nextList = await getAllConversations();
    setConversations(nextList);
    if (currentConvId === convId) {
      if (nextList.length > 0) {
        await handleSelectConversation(nextList[0].id);
      } else {
        await handleNewChat();
      }
    }
  }, [pendingDeleteConvId, currentConvId, handleSelectConversation, handleNewChat]);

  const handleRenameConversation = useCallback(async (convId: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setEditingConvId(null);
      return;
    }
    const existing = await getConversation(convId);
    if (existing) {
      existing.title = trimmed;
      await saveConversation(existing);
      setConversations(await getAllConversations());
    }
    setEditingConvId(null);
  }, []);

  const abortInflightRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      abortInflightRequest();
    };
  }, [abortInflightRequest]);

  const sendPrompt = useCallback(
    async (text: string, options: { appendUserBubble: boolean }) => {
      const clean = text.trim();
      if (!clean || loading || sendingLockRef.current) return;
      sendingLockRef.current = true;

      const currentMsgs = messagesRef.current;
      let historySource = currentMsgs;

      if (options.appendUserBubble) {
        const userMsg: IdrisChatMessage = {
          id: nextMsgId('u'),
          role: 'user',
          content: clean,
        };
        const nextMsgs = [...currentMsgs, userMsg];
        messagesRef.current = nextMsgs;
        setMessages(nextMsgs);
      } else {
        const lastIdx = currentMsgs.length - 1;
        if (lastIdx >= 0 && currentMsgs[lastIdx].role === 'user') {
          historySource = currentMsgs.slice(0, lastIdx);
        } else if (
          lastIdx >= 1 &&
          currentMsgs[lastIdx].role === 'model' &&
          currentMsgs[lastIdx].wasStopped &&
          currentMsgs[lastIdx - 1].role === 'user'
        ) {
          historySource = currentMsgs.slice(0, lastIdx - 1);
        }
      }

      setLoading(true);
      setStreamingContent(null);
      setTutorError(null);
      setLastFailedPrompt(null);
      streamedReplyRef.current = '';

      recordDailyActivity(auth.currentUser?.uid || null);
      const validGrade =
        context?.grade === 'bac1' || context?.grade === 'bac2' ? context.grade : undefined;
      const validSection =
        context?.subject === 'js' || context?.subject === 'py' || context?.subject === 'fin'
          ? context.subject
          : undefined;
      void api
        .trackEvent({
          eventType: 'idris_chat',
          grade: validGrade,
          section: validSection,
          chapterNum: context?.levelNumber,
        })
        .catch(() => {});

      const ctrl = new AbortController();
      abortControllerRef.current = ctrl;

      const sanitizedHistory = historySource.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      try {
        const res = await api.tutorChatStream(
          {
            message: clean,
            history: sanitizedHistory,
            context: context || undefined,
          },
          {
            onDelta: (_chunk, accumulated) => {
              streamedReplyRef.current = accumulated;
              setStreamingContent(accumulated);
            },
          },
          ctrl ? { signal: ctrl.signal } : undefined
        );

        const finalText = (res.reply || streamedReplyRef.current).trim();
        setStreamingContent(null);
        streamedReplyRef.current = '';

        if (!finalText) {
          setTutorError('لم يصل رد مكتمل من إدريس. يمكنك إعادة المحاولة مباشرة.');
          setLastFailedPrompt(clean);
        } else {
          setMessages((prev) => [
            ...prev,
            { id: nextMsgId('m'), role: 'model', content: finalText },
          ]);
        }
      } catch (err: unknown) {
        const partial = streamedReplyRef.current.trim();
        setStreamingContent(null);
        streamedReplyRef.current = '';

        if (err instanceof ApiError && err.isCancelled) {
          if (partial.length > 0) {
            setMessages((prev) => [
              ...prev,
              { id: nextMsgId('m'), role: 'model', content: partial, wasStopped: true },
            ]);
          }
          return;
        }

        if (partial.length > 0) {
          setMessages((prev) => [
            ...prev,
            { id: nextMsgId('m'), role: 'model', content: partial, wasStopped: true },
          ]);
        }

        const errorReply =
          err instanceof Error && err.message
            ? err.message
            : 'تعذر الوصول إلى إدريس حاليًا. تحقّق من الاتصال وأعد المحاولة.';
        setTutorError(errorReply);
        setLastFailedPrompt(clean);
      } finally {
        sendingLockRef.current = false;
        if (abortControllerRef.current === ctrl) {
          abortControllerRef.current = null;
        }
        setLoading(false);
      }
    },
    [loading, context]
  );

  const handleSend = useCallback(
    async (textToSend?: string) => {
      const text = (textToSend !== undefined ? textToSend : input).trim();
      if (!text || loading || sendingLockRef.current) return;
      if (textToSend === undefined) setInput('');
      await sendPrompt(text, { appendUserBubble: true });
    },
    [input, loading, sendPrompt]
  );

  const handleRetryLast = useCallback(() => {
    if (!lastFailedPrompt || loading) return;
    void sendPrompt(lastFailedPrompt, { appendUserBubble: false });
  }, [lastFailedPrompt, loading, sendPrompt]);

  const autoSentContextRef = useRef<string | null>(null);

  useEffect(() => {
    if (!initialContext || !isOpen || messages.length > 2) return;
    const ctxKey = JSON.stringify(initialContext);
    if (autoSentContextRef.current === ctxKey) return;
    autoSentContextRef.current = ctxKey;

    const promptText = `أرجو الشرح المفصل والتوجيه لهذا السؤال أو التمرين:
- الصف: ${initialContext.grade || 'غير محدد'}
- المادة: ${initialContext.subject || 'برمجة / عام'}
- المستوى: ${initialContext.levelName || initialContext.levelNumber || 'غير محدد'}
- الدرس أو التمرين: ${initialContext.lessonTitle || 'سؤال المنهج'}
- نص السؤال: ${initialContext.questionText || 'غير محدد'}
${initialContext.correctAnswer ? `- الإجابة الصحيحة / الحل: ${initialContext.correctAnswer}` : ''}
${initialContext.codeSnippet ? `- كود البرمجة:\n\`\`\`\n${initialContext.codeSnippet}\n\`\`\`` : ''}
${initialContext.explanation ? `- الشرح التوضيحي: ${initialContext.explanation}` : ''}

من فضلك اشرح لي هذا السؤال خطوة بخطوة بطريقة مبسطة تناسب طالب البكالوريا.`;

    const t = window.setTimeout(() => {
      void handleSend(promptText);
    }, 350);
    return () => window.clearTimeout(t);
  }, [initialContext, isOpen, messages.length, handleSend]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleClose = () => {
    abortInflightRequest();
    setLoading(false);
    setStreamingContent(null);
    onClose();
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      if (c.title.toLowerCase().includes(q)) return true;
      return c.messages.some((m) => m.content.toLowerCase().includes(q));
    });
  }, [conversations, searchQuery]);

  if (!isOpen) return null;

  const isCleanEmptyStart = messages.length === 0 && streamingContent === null && !loading;

  const workspaceCard = (
    <div
      className={
        pageMode
          ? 'w-full bg-[#EEF2F7] rounded-2xl sm:rounded-3xl clay-card border border-white/90 flex flex-col flex-1 h-full min-h-0 overflow-hidden relative'
          : 'w-full sm:max-w-4xl bg-[#EEF2F7] rounded-t-3xl sm:rounded-3xl clay-card border border-white/90 flex flex-col h-[94dvh] sm:h-[86vh] max-h-[92vh] overflow-hidden animate-modal-pop relative'
      }
    >
      {/* Clean Minimal Pinned Top Header */}
      <header className="sticky top-0 z-30 px-3 sm:px-5 py-2.5 sm:py-3 pt-[max(0.625rem,env(safe-area-inset-top,0px))] bg-[#F3F6FB] border-b border-white/85 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {pageMode && (
            <button
              type="button"
              data-testid="idris-back-btn"
              onClick={handleClose}
              title="العودة"
              aria-label="العودة إلى الصفحة السابقة"
              className="min-h-[42px] px-2.5 sm:px-3 rounded-xl clay-btn text-slate-700 hover:text-indigo-700 inline-flex items-center gap-1 text-xs font-black font-ios cursor-pointer shrink-0"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">العودة</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="سجل المحادثات"
            aria-label="فتح أو إغلاق سجل المحادثات"
            className="w-10 h-10 rounded-xl clay-btn text-slate-700 hover:text-indigo-700 flex items-center justify-center cursor-pointer shrink-0"
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <IdrisAvatar size="sm" withSticker className="shrink-0" />
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black font-ios text-slate-900 leading-tight truncate">
              إدريس | IDRIS
            </h1>
            <p className="text-[10px] sm:text-[11px] text-slate-600 font-ios truncate">
              {loading
                ? 'جاري كتابة الإجابة...'
                : context?.lessonTitle || context?.subject || 'مساعد مناهج البكالوريا · CROVO SPACE'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleNewChat()}
            className="clay-purple-soft min-h-[40px] px-2.5 sm:px-3.5 rounded-xl text-xs font-black font-ios inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="hidden sm:inline">محادثة جديدة</span>
          </button>

          {!pageMode && (
            <button
              type="button"
              onClick={handleClose}
              aria-label="إغلاق"
              className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-slate-700 hover:text-rose-600 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Split Area: Persistent/Collapsible Sidebar + Chat Canvas */}
      <div className="flex flex-1 overflow-hidden relative min-h-0">
        {sidebarOpen && (
          <div
            className="absolute inset-0 z-30 bg-slate-900/35 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* History Sidebar (Slide-over drawer on mobile, collapsible column on desktop) */}
        <aside
          aria-label="سجل المحادثات السابقة"
          className={`absolute lg:relative z-40 top-0 bottom-0 right-0 w-[84vw] max-w-[300px] lg:w-72 bg-[#EAF0F8] border-l border-white/85 flex flex-col transition-all duration-200 shadow-xl lg:shadow-none ${
            sidebarOpen
              ? 'translate-x-0'
              : 'translate-x-full lg:translate-x-0 lg:w-0 lg:max-w-0 lg:overflow-hidden lg:border-l-0'
          }`}
        >
          <div className="p-3 border-b border-white/80 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black font-ios text-slate-800">المحادثات السابقة</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleNewChat()}
                  className="w-8 h-8 rounded-lg clay-btn text-indigo-700 flex items-center justify-center cursor-pointer"
                  title="محادثة جديدة"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="w-8 h-8 rounded-lg clay-btn text-slate-600 flex items-center justify-center cursor-pointer lg:hidden"
                  aria-label="إغلاق القائمة"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في المحادثات..."
                className="w-full min-h-[38px] clay-inset rounded-xl py-1.5 pr-9 pl-3 text-xs font-ios text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {filteredConversations.length === 0 ? (
              <div className="text-center py-10 px-4 text-xs font-ios text-slate-500">
                لا توجد محادثات مطابقة
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = conv.id === currentConvId;
                const isEditing = editingConvId === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => void handleSelectConversation(conv.id)}
                    className={`group p-2.5 rounded-xl cursor-pointer transition flex items-center justify-between gap-2 ${
                      isActive
                        ? 'clay-pill-active text-indigo-700 font-bold'
                        : 'clay-btn text-slate-700 hover:bg-white/65'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <input
                          autoFocus
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onBlur={() => void handleRenameConversation(conv.id, editingTitle)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void handleRenameConversation(conv.id, editingTitle);
                            else if (e.key === 'Escape') setEditingConvId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full bg-white px-2 py-1 rounded-lg text-xs font-bold text-slate-900 outline-none border border-indigo-300"
                        />
                      ) : (
                        <div className="text-xs font-ios truncate">{conv.title}</div>
                      )}
                      <div className="text-[10px] font-mono opacity-65 mt-0.5">
                        {new Date(conv.updatedAt).toLocaleDateString('ar-EG', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingConvId(conv.id);
                          setEditingTitle(conv.title);
                        }}
                        aria-label="إعادة تسمية المحادثة"
                        className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center text-slate-600 hover:text-indigo-700 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDeleteConvId(conv.id);
                        }}
                        aria-label="حذف المحادثة"
                        className="w-8 h-8 rounded-lg clay-btn flex items-center justify-center text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[#F4F7FB] min-w-0">
          {context && (context.lessonTitle || context.subject) && (
            <div className="px-3 sm:px-5 py-2 bg-indigo-50/75 border-b border-indigo-100 flex items-center justify-between gap-2 text-xs font-ios">
              <div className="flex items-center gap-1.5 text-indigo-900 font-bold min-w-0">
                <BookOpen className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                <span className="truncate">
                  السياق: {[context.subject, context.grade, context.lessonTitle].filter(Boolean).join(' · ')}
                </span>
              </div>
              {onClearContext && (
                <button
                  type="button"
                  onClick={() => {
                    setContext(null);
                    onClearContext();
                  }}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-800 shrink-0 cursor-pointer"
                >
                  إخفاء البوست
                </button>
              )}
            </div>
          )}

          {/* Messages Scroll Viewport */}
          <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6">
            <div className="max-w-3xl mx-auto space-y-4">
              {isCleanEmptyStart ? (
                <div className="py-6 sm:py-10 text-center space-y-6">
                  <div className="flex flex-col items-center gap-3">
                    <IdrisAvatar size="lg" withSticker />
                    <div className="space-y-1">
                      <h2 className="text-lg sm:text-2xl font-black font-decorative text-slate-900">
                        كيف أقدر أساعدك في دروسك اليوم؟
                      </h2>
                      <p className="text-xs sm:text-sm font-ios text-slate-600 max-w-md mx-auto leading-relaxed">
                        اسأل إدريس في برمجة Java وPython (منهج QUREO) ومادة الثقافة المالية لأولى وتانية بكالوريا.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-right">
                    {CURRICULUM_STARTERS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => void handleSend(st.prompt)}
                        className="clay-card p-3.5 rounded-2xl border border-white/90 text-right space-y-1.5 hover:ring-2 hover:ring-indigo-300 transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-black font-ios text-indigo-700">
                          <span>{st.tag}</span>
                          {st.icon === 'code' ? (
                            <Code2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <BookOpen className="w-4 h-4 shrink-0" />
                          )}
                        </div>
                        <div className="text-xs sm:text-sm font-bold font-ios text-slate-800 leading-snug">
                          {st.title}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, idx) => {
                  const isUser = m.role === 'user';
                  const msgKey = m.id || `m-${idx}`;
                  return (
                    <div
                      key={msgKey}
                      className={`flex items-start gap-2.5 sm:gap-3 ${
                        isUser ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                          isUser
                            ? 'clay-apple-blue text-white'
                            : 'clay-card bg-white text-indigo-700'
                        }`}
                      >
                        {isUser ? <User className="w-4 h-4" /> : <IdrisAvatar size="sm" />}
                      </div>

                      <div
                        className={`max-w-[88%] sm:max-w-[78%] p-3.5 sm:p-4 rounded-3xl text-xs sm:text-sm font-ios leading-relaxed ${
                          isUser
                            ? 'clay-apple-blue text-white rounded-tr-sm'
                            : 'clay-card bg-[#EEF2F7] text-slate-800 rounded-tl-sm border border-white/90 shadow-sm'
                        }`}
                      >
                        <StreamingChatBubble content={m.content} isUser={isUser} />

                        {!isUser && m.content.trim().length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2">
                            {m.wasStopped ? (
                              <span className="text-[10px] text-amber-700 font-bold inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                <span>تم إيقاف التوليد</span>
                              </span>
                            ) : (
                              <span />
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                copyTextSafe(m.content);
                                setCopiedMsgId(msgKey);
                                window.setTimeout(() => setCopiedMsgId(null), 1400);
                              }}
                              className="text-[11px] font-bold font-ios text-slate-500 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedMsgId === msgKey ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-600">تم نسخ الرد</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>نسخ الرد</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {streamingContent !== null && (
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <div className="w-8 h-8 rounded-2xl clay-card bg-white text-indigo-700 flex items-center justify-center shrink-0 shadow-xs">
                    <IdrisAvatar size="sm" />
                  </div>
                  <div className="max-w-[88%] sm:max-w-[78%] p-3.5 sm:p-4 rounded-3xl text-xs sm:text-sm font-ios leading-relaxed clay-card bg-[#EEF2F7] text-slate-800 rounded-tl-sm border border-white/90 shadow-sm">
                    <StreamingChatBubble content={streamingContent} isUser={false} isStreaming />
                  </div>
                </div>
              )}

              {loading && streamingContent === null && (
                <div
                  data-testid="idris-typing-indicator"
                  className="flex items-start gap-2.5 sm:gap-3"
                >
                  <div className="w-8 h-8 rounded-2xl clay-card bg-white text-indigo-700 flex items-center justify-center shrink-0 shadow-xs">
                    <IdrisAvatar size="sm" />
                  </div>
                  <div className="clay-card bg-[#EEF2F7] border border-white/90 px-4 py-3 rounded-3xl rounded-tl-sm inline-flex items-center gap-2.5 text-xs font-ios text-slate-700">
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-indigo-600 crovo-typing-dot"
                        style={{ animationDelay: '0ms' }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-indigo-600 crovo-typing-dot"
                        style={{ animationDelay: '180ms' }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-indigo-600 crovo-typing-dot"
                        style={{ animationDelay: '360ms' }}
                      />
                    </span>
                    <span>إدريس يجهّز الإجابة...</span>
                  </div>
                </div>
              )}

              {tutorError && (
                <div
                  role="alert"
                  className="clay-inset p-3.5 rounded-2xl bg-rose-50/90 border border-rose-200 text-rose-700 text-xs font-ios flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <HelpCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span className="leading-relaxed">{tutorError}</span>
                  </div>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      data-testid="idris-retry-btn"
                      onClick={handleRetryLast}
                      className="clay-btn min-h-[38px] px-3.5 rounded-xl text-xs font-black text-rose-700 bg-white cursor-pointer shrink-0 inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>إعادة المحاولة</span>
                    </button>
                  )}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Multi-Line Auto-Grow Composer */}
          <div className="p-2.5 sm:p-4 bg-[#F3F6FB] border-t border-white/85 shrink-0 pb-[calc(env(safe-area-inset-bottom,0px)+0.65rem)] sm:pb-4">
            <div className="max-w-3xl mx-auto flex items-end gap-2 clay-inset p-1.5 rounded-2xl">
              <textarea
                ref={inputRef}
                data-testid="idris-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="اكتب سؤالك في Java أو Python أو الثقافة المالية..."
                rows={1}
                className="flex-1 min-w-0 bg-transparent resize-none rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none max-h-36 min-h-[44px] leading-relaxed font-ios"
              />
              {loading ? (
                <button
                  type="button"
                  data-testid="idris-stop-btn"
                  onClick={abortInflightRequest}
                  title="إيقاف التوليد"
                  aria-label="إيقاف التوليد"
                  className="clay-btn px-3.5 min-h-[44px] rounded-xl text-rose-600 font-bold flex items-center gap-1.5 shrink-0 text-xs font-ios cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-rose-600 shrink-0" />
                  <span className="hidden sm:inline">إيقاف</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="idris-send-btn"
                  disabled={!input.trim() || loading}
                  onClick={() => void handleSend()}
                  aria-label="إرسال السؤال"
                  className={`min-h-[44px] px-3.5 sm:px-4 rounded-xl font-black flex items-center justify-center gap-1.5 shrink-0 text-xs font-ios transition-all ${
                    input.trim()
                      ? 'clay-apple-blue text-white cursor-pointer shadow-xs'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">إرسال</span>
                </button>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Delete Conversation Confirmation */}
      <ToolConfirmDialog
        open={pendingDeleteConvId !== null}
        title="حذف المحادثة؟"
        description="سيتم حذف سجل هذه المحادثة نهائيًا من جهازك ولا يمكن استرجاعه."
        confirmLabel="حذف المحادثة"
        onConfirm={() => void confirmDeleteConversation()}
        onCancel={() => setPendingDeleteConvId(null)}
      />
    </div>
  );

  if (pageMode) {
    return (
      <section
        data-testid="idris-tutor-page"
        dir="rtl"
        className="max-w-6xl w-full mx-auto px-1.5 sm:px-5 pt-1.5 sm:pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.4rem)] sm:pb-3 flex-1 min-h-0 flex flex-col"
      >
        {workspaceCard}
      </section>
    );
  }

  return (
    <div
      data-testid="idris-tutor-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/45"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      {workspaceCard}
    </div>
  );
};
