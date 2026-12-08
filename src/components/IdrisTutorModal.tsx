/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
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
  AlertTriangle,
} from 'lucide-react';
import { api, ApiError } from '../utils/api';
import { IdrisAvatar } from './IdrisBrandMark';
import {
  getAllConversations,
  getConversation,
  saveConversation,
  deleteConversation,
  type IdrisConversationRecord,
  type IdrisChatMessage,
} from '../utils/idrisStore';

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

interface ParsedBlock {
  type: 'text' | 'code';
  content: string;
  lang?: string;
  isOpenFence?: boolean;
}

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
    return `أهلاً بك! نركّز الآن على **${topic}**${metaSuffix}.\n\nاسألني عن أي سطر في الكود أو فكرة السؤال وسأشرحها لك بوضوح وخطوة بخطوة.`;
  }

  return `أهلاً بك! معك **إدريس** في منصة **CROVO SPACE**.\n\nاسألني في أي درس أو كود من مناهج **Java** أو **Python** أو **الثقافة المالية** لأولى وتانية بكالوريا، أو افتح أي تمرين من المكتبة واضغط «اسأل إدريس» لأتابعه معك مباشرة.`;
}

function parseStreamingMarkdownBlocks(content: string): ParsedBlock[] {
  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: ParsedBlock[] = [];
  let inCode = false;
  let currentLang = '';
  let textBuffer: string[] = [];
  let codeBuffer: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inCode) {
      if (trimmed.startsWith('```')) {
        if (textBuffer.length > 0) {
          blocks.push({ type: 'text', content: textBuffer.join('\n') });
          textBuffer = [];
        }
        inCode = true;
        currentLang = trimmed.slice(3).trim().toUpperCase() || 'CODE';
        codeBuffer = [];
      } else {
        textBuffer.push(line);
      }
    } else if (trimmed === '```' || trimmed.startsWith('```')) {
      blocks.push({
        type: 'code',
        lang: currentLang,
        content: codeBuffer.join('\n'),
        isOpenFence: false,
      });
      inCode = false;
      currentLang = '';
      codeBuffer = [];
    } else {
      codeBuffer.push(line);
    }
  }

  if (inCode) {
    blocks.push({
      type: 'code',
      lang: currentLang,
      content: codeBuffer.join('\n'),
      isOpenFence: true,
    });
  } else if (textBuffer.length > 0) {
    blocks.push({ type: 'text', content: textBuffer.join('\n') });
  }

  return blocks;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {token.slice(2, -2)}
        </strong>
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
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

interface MessageBodyProps {
  content: string;
  isUser: boolean;
  isStreaming?: boolean;
}

const MessageBody: React.FC<MessageBodyProps> = React.memo(({ content, isUser, isStreaming }) => {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

  const blocks = useMemo(
    () => (isUser ? [] : parseStreamingMarkdownBlocks(content)),
    [content, isUser]
  );

  if (isUser) {
    return <div className="whitespace-pre-wrap break-words">{content}</div>;
  }

  return (
    <div className="space-y-2.5">
      {blocks.map((block, segIdx) => {
        const isLastBlock = segIdx === blocks.length - 1;
        if (block.type === 'code') {
          return (
            <div
              key={segIdx}
              className={`clay-inset rounded-2xl overflow-hidden border border-white/80 ${
                isStreaming && isLastBlock ? 'crovo-stream-fade' : ''
              }`}
            >
              <div className="px-3 py-1.5 bg-white/55 border-b border-slate-200/60 flex items-center justify-between gap-2">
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
                  className="text-[10px] font-bold font-ios text-slate-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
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
                className="p-3 text-[11px] sm:text-xs font-['JetBrains_Mono'] leading-relaxed text-indigo-800 whitespace-pre-wrap break-words overflow-x-auto text-left"
              >
                <code>{block.content}</code>
              </pre>
            </div>
          );
        }

        return (
          <div key={segIdx} className="space-y-1.5 whitespace-pre-wrap break-words leading-relaxed">
            {block.content.split('\n').map((line, lIdx) => {
              const trimmed = line.trim();
              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pr-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
                    <div className="flex-1 min-w-0">
                      {renderInlineFormatting(trimmed.slice(2))}
                    </div>
                  </div>
                );
              }
              return <div key={lIdx}>{renderInlineFormatting(line)}</div>;
            })}
          </div>
        );
      })}
    </div>
  );
});

MessageBody.displayName = 'MessageBody';

export const IdrisTutorModal: React.FC<IdrisTutorModalProps> = ({
  isOpen,
  onClose,
  initialContext,
  pageMode = false,
  onClearContext,
}) => {
  const [conversations, setConversations] = useState<IdrisConversationRecord[]>([]);
  const [currentConvId, setCurrentConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<IdrisChatMessage[]>([
    { id: nextMsgId('m'), role: 'model', content: buildContextGreeting(initialContext) },
  ]);
  const [context, setContext] = useState<IdrisContextPayload | null>(initialContext || null);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState<string | null>(null);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedMessageIndex, setCopiedMessageIndex] = useState<number | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamedReplyRef = useRef<string>('');

  // Load conversations on mount
  useEffect(() => {
    if (!isOpen) return;
    void (async () => {
      const list = await getAllConversations();
      setConversations(list);
      if (list.length > 0 && !currentConvId) {
        const latest = list[0];
        setCurrentConvId(latest.id);
        setMessages(latest.messages);
        setContext(latest.context || null);
      } else if (list.length === 0) {
        const newId = nextMsgId('m');
        const initialRecord: IdrisConversationRecord = {
          id: newId,
          title: 'محادثة جديدة مع إدريس',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          context: initialContext || null,
          messages: [{ id: nextMsgId('m'), role: 'model', content: buildContextGreeting(initialContext) }],
        };
        await saveConversation(initialRecord);
        setConversations([initialRecord]);
        setCurrentConvId(newId);
      }
    })();
  }, [isOpen]);

  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent, scrollToBottom]);

  // Save current conversation whenever messages change
  useEffect(() => {
    if (!currentConvId || messages.length <= 1) return;
    void (async () => {
      const existing = await getConversation(currentConvId);
      const firstUserMsg = messages.find((m) => m.role === 'user');
      let title = existing?.title || 'محادثة جديدة';
      if ((!existing || existing.title === 'محادثة جديدة' || existing.title === 'محادثة جديدة مع إدريس') && firstUserMsg) {
        title = firstUserMsg.content.slice(0, 32).trim() || 'محادثة إدريس';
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
      context: initialContext || null,
      messages: [{ id: nextMsgId('m'), role: 'model', content: buildContextGreeting(initialContext) }],
    };
    await saveConversation(freshRecord);
    setConversations(await getAllConversations());
    setCurrentConvId(newId);
    setMessages(freshRecord.messages);
    setContext(initialContext || null);
    setTutorError(null);
    setLastFailedPrompt(null);
    setSidebarOpen(false);
    onClearContext?.();
  }, [initialContext, onClearContext]);

  const handleSelectConversation = useCallback(async (convId: string) => {
    abortControllerRef.current?.abort();
    const record = await getConversation(convId);
    if (!record) return;
    setCurrentConvId(record.id);
    setMessages(record.messages);
    setContext(record.context || null);
    setTutorError(null);
    setLastFailedPrompt(null);
    setSidebarOpen(false);
  }, []);

  const handleDeleteConversation = useCallback(async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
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
  }, [currentConvId, handleSelectConversation, handleNewChat]);

  const handleRenameConversation = useCallback(async (convId: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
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

  const sendPrompt = useCallback(
    async (text: string, options: { appendUserBubble: boolean }) => {
      const clean = text.trim();
      if (!clean || loading) return;

      const userMsg: IdrisChatMessage = {
        id: nextMsgId('u'),
        role: 'user',
        content: clean,
      };

      const nextMsgs = options.appendUserBubble ? [...messages, userMsg] : messages;
      if (options.appendUserBubble) {
        setMessages(nextMsgs);
      }

      setLoading(true);
      setStreamingContent('');
      setTutorError(null);
      setLastFailedPrompt(null);
      streamedReplyRef.current = '';

      const ctrl = new AbortController();
      abortControllerRef.current = ctrl;

      const sanitizedHistory = nextMsgs
        .slice(0, -1)
        .map((m) => ({ role: m.role, content: m.content }));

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
          } else {
            setMessages((prev) => [
              ...prev,
              {
                id: nextMsgId('m'),
                role: 'model',
                content: 'تم إيقاف التوليد بناءً على طلبك. اكتب سؤالك متى شئت!',
              },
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
            : 'تعذر الوصول إلى المدرس الذكي إدريس حالياً. تحقّق من الاتصال وأعد المحاولة.';
        setTutorError(errorReply);
        setLastFailedPrompt(clean);
      } finally {
        if (abortControllerRef.current === ctrl) {
          abortControllerRef.current = null;
        }
        setLoading(false);
      }
    },
    [loading, messages, context]
  );

  const handleSend = useCallback(
    async (textToSend?: string) => {
      const text = (textToSend !== undefined ? textToSend : input).trim();
      if (!text || loading) return;
      if (textToSend === undefined) setInput('');
      await sendPrompt(text, { appendUserBubble: true });
    },
    [input, loading, sendPrompt]
  );

  const handleRetryLast = useCallback(() => {
    if (!lastFailedPrompt || loading) return;
    void sendPrompt(lastFailedPrompt, { appendUserBubble: false });
  }, [lastFailedPrompt, loading, sendPrompt]);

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
    return conversations.filter((c) => c.title.toLowerCase().includes(q));
  }, [conversations, searchQuery]);

  if (!isOpen) return null;

  const workspaceCard = (
    <div
      className={
        pageMode
          ? 'w-full bg-[#EEF2F7] rounded-3xl clay-card border border-white/90 flex flex-col flex-1 min-h-[calc(100dvh-155px)] overflow-hidden relative'
          : 'w-full sm:max-w-4xl bg-[#EEF2F7] rounded-t-3xl sm:rounded-3xl clay-card border border-white/90 flex flex-col h-[92dvh] sm:h-[84vh] max-h-[90vh] overflow-hidden animate-modal-pop relative'
      }
    >
      {/* Top Header Bar */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#F1F5FA] border-b border-white/85 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="سجل المحادثات"
            aria-label="فتح أو إغلاق سجل المحادثات"
            className="p-2 rounded-xl clay-btn text-slate-700 hover:text-indigo-700 transition-colors flex items-center justify-center cursor-pointer min-h-[40px] shrink-0"
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          {pageMode && (
            <button
              type="button"
              data-testid="idris-back-btn"
              onClick={handleClose}
              title="العودة"
              aria-label="العودة إلى الصفحة السابقة"
              className="px-2.5 py-2 rounded-xl clay-btn text-slate-700 hover:text-indigo-700 transition-colors flex items-center gap-1 text-xs font-black font-ios cursor-pointer min-h-[40px] shrink-0"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">العودة</span>
            </button>
          )}

          <IdrisAvatar size="md" withSticker className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm sm:text-base font-black font-ios text-slate-900 leading-tight">
                إدريس | IDRIS
              </h1>
              <span className="text-[10px] font-bold font-decorative px-2 py-0.5 rounded-full clay-inset text-indigo-700">
                المعلم الذكي
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-600 font-ios truncate">
              مساعدك في مناهج البكالوريا · CROVO SPACE
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleNewChat()}
            className="clay-purple-soft px-3 py-2 rounded-xl text-xs font-bold font-ios inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4 text-indigo-600" />
            <span className="hidden sm:inline">محادثة جديدة</span>
          </button>
          {!pageMode && (
            <button
              type="button"
              onClick={handleClose}
              className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-slate-700 hover:text-rose-600 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Container with Collapsible History Sidebar */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar Overlay for Mobile */}
        {sidebarOpen && (
          <div
            className="absolute inset-0 z-30 bg-slate-900/30 backdrop-blur-xs sm:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* History Sidebar */}
        <aside
          className={`absolute sm:relative z-40 top-0 bottom-0 right-0 w-72 sm:w-80 bg-[#EAF0F8] border-l border-white/80 flex flex-col transition-transform duration-200 ease-out shadow-lg sm:shadow-none ${
            sidebarOpen ? 'translate-x-0' : 'translate-x-full sm:translate-x-0 sm:w-0 sm:overflow-hidden sm:border-l-0'
          }`}
        >
          <div className="p-3 border-b border-white/80 space-y-2 shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black font-ios text-slate-800">سجل المحادثات السابقة</h2>
              <button
                type="button"
                onClick={() => void handleNewChat()}
                className="w-8 h-8 rounded-lg clay-btn text-indigo-700 flex items-center justify-center cursor-pointer"
                title="محادثة جديدة"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في المحادثات..."
                className="w-full clay-inset rounded-xl py-1.5 pr-9 pl-3 text-xs font-ios text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {filteredConversations.length === 0 ? (
              <div className="text-center py-10 px-4 text-xs font-ios text-slate-500">
                لا توجد محادثات محفوظة
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = conv.id === currentConvId;
                const isEditing = editingConvId === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => void handleSelectConversation(conv.id)}
                    className={`group relative p-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-2 ${
                      isActive ? 'clay-pill-active text-indigo-700 font-bold shadow-xs' : 'clay-btn text-slate-700 hover:bg-white/60'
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
                          className="w-full bg-white px-2 py-1 rounded text-xs font-bold text-slate-900 outline-none"
                        />
                      ) : (
                        <div className="text-xs font-ios truncate">{conv.title}</div>
                      )}
                      <div className="text-[10px] font-mono opacity-60 mt-0.5">
                        {new Date(conv.updatedAt).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingConvId(conv.id);
                          setEditingTitle(conv.title);
                        }}
                        className="w-7 h-7 rounded-lg clay-btn flex items-center justify-center text-slate-600 hover:text-indigo-600"
                        title="إعادة تسمية"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => void handleDeleteConversation(conv.id, e)}
                        className="w-7 h-7 rounded-lg clay-btn flex items-center justify-center text-rose-600 hover:text-rose-700"
                        title="حذف المحادثة"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Chat Workspace */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[#F4F7FB]">
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
            {messages.map((m, idx) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id || idx}
                  className={`flex items-start gap-2.5 sm:gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                      isUser ? 'clay-apple-blue text-white' : 'clay-card bg-indigo-50 text-indigo-700'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <IdrisAvatar size="sm" />}
                  </div>

                  <div
                    className={`max-w-[84%] sm:max-w-[76%] p-3.5 sm:p-4 rounded-3xl text-xs sm:text-sm font-ios leading-relaxed ${
                      isUser
                        ? 'clay-apple-blue text-white rounded-tr-sm'
                        : 'clay-card bg-[#EEF2F7] text-slate-800 rounded-tl-sm border border-white/90 shadow-sm'
                    }`}
                  >
                    <MessageBody content={m.content} isUser={isUser} />

                    {m.wasStopped && (
                      <div className="mt-2 text-[10px] text-amber-600 font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>تم إيقاف التوليد</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {streamingContent !== null && (
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="w-8 h-8 rounded-2xl clay-card bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 shadow-xs">
                  <IdrisAvatar size="sm" />
                </div>
                <div className="max-w-[84%] sm:max-w-[76%] p-3.5 sm:p-4 rounded-3xl text-xs sm:text-sm font-ios leading-relaxed clay-card bg-[#EEF2F7] text-slate-800 rounded-tl-sm border border-white/90 shadow-sm">
                  <MessageBody content={streamingContent} isUser={false} isStreaming />
                </div>
              </div>
            )}

            {loading && streamingContent === null && (
              <div className="flex items-center gap-2 text-xs font-ios text-indigo-600 py-2 px-3 clay-inset w-fit rounded-2xl">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>إدريس يكتب الرد الآن...</span>
              </div>
            )}

            {tutorError && (
              <div className="clay-inset p-3.5 rounded-2xl bg-rose-50/80 border border-rose-200 text-rose-700 text-xs font-ios flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{tutorError}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={handleRetryLast}
                    className="clay-btn px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-white cursor-pointer shrink-0"
                  >
                    إعادة المحاولة
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-3 sm:p-4 bg-[#F1F5FA] border-t border-white/85 shrink-0">
            <div className="flex items-center gap-2 clay-inset p-1.5 rounded-2xl">
              <textarea
                ref={inputRef}
                data-testid="idris-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="اسأل إدريس في دروس ومناهج البكالوريا والأكواد..."
                rows={1}
                className="flex-1 bg-transparent resize-none rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none max-h-28 min-h-[40px] leading-snug font-ios"
              />
              {loading ? (
                <button
                  type="button"
                  data-testid="idris-stop-btn"
                  onClick={abortInflightRequest}
                  title="إيقاف التوليد"
                  aria-label="إيقاف التوليد"
                  className="clay-btn px-3.5 min-h-[40px] rounded-xl text-rose-600 font-bold flex items-center gap-1.5 shrink-0 text-xs font-ios cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-rose-600 shrink-0" />
                  <span className="hidden sm:inline">إيقاف</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="idris-send-btn"
                  disabled={!input.trim()}
                  onClick={() => void handleSend()}
                  aria-label="إرسال السؤال"
                  className={`min-h-[40px] px-3.5 sm:px-4 rounded-xl font-bold flex items-center justify-center gap-1.5 shrink-0 text-xs font-ios transition-all ${
                    input.trim()
                      ? 'clay-apple-blue text-white cursor-pointer'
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
    </div>
  );

  if (pageMode) {
    return (
      <section
        data-testid="idris-tutor-page"
        dir="rtl"
        className="max-w-6xl w-full mx-auto px-3 sm:px-6 pt-3 pb-24 flex-1 flex flex-col"
      >
        {workspaceCard}
      </section>
    );
  }

  return (
    <div
      data-testid="idris-tutor-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/45 backdrop-blur-xs"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      {workspaceCard}
    </div>
  );
};
