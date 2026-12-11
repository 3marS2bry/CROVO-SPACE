import React, { useDeferredValue, useEffect, useRef, useState } from 'react';
import { Check, Copy, RefreshCw, Upload } from 'lucide-react';
import {
  computeHashes,
  generateSecurePassword,
  generateUuidV4,
} from '../../utils/studentToolsLogic';
import { ToolAlert, useCopyState } from './ToolShell';

type HashTab = 'h' | 'u' | 'p';
const HASH_TEXT_ENCODER = new TextEncoder();

export const HashTool: React.FC = () => {
  const [tab, setTab] = useState<HashTab>('h');
  const [text, setText] = useState('');
  const deferredText = useDeferredValue(text);
  const [hmacKey, setHmacKey] = useState('');
  const fileBytesRef = useRef<Uint8Array | null>(null);
  const mountedRef = useRef(true);
  const fileReadGenRef = useRef(0);
  const [fileNonce, setFileNonce] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [hashes, setHashes] = useState<Array<{ label: string; value: string }>>([]);

  const [uuidText, setUuidText] = useState<string>(() => generateUuidV4());

  const [pwdLen, setPwdLen] = useState(16);
  const [pwdSets, setPwdSets] = useState<Record<'a' | 'A' | '0' | '!', boolean>>({
    a: true,
    A: true,
    '0': true,
    '!': true,
  });
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdOut, setPwdOut] = useState<string>(() =>
    generateSecurePassword(16, ['a', 'A', '0', '!'])
  );

  const { copiedKey, triggerCopy } = useCopyState();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      fileBytesRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const data = fileBytesRef.current ?? HASH_TEXT_ENCODER.encode(deferredText);
    void computeHashes(data, hmacKey || undefined).then((res) => {
      if (!cancelled) setHashes(res);
    });
    return () => {
      cancelled = true;
    };
  }, [deferredText, hmacKey, fileNonce]);

  const handleGeneratePwd = (nextLen = pwdLen, nextSets = pwdSets) => {
    const enabled = (Object.keys(nextSets) as Array<'a' | 'A' | '0' | '!'>).filter(
      (k) => nextSets[k]
    );
    if (enabled.length === 0) {
      setPwdError('اختر نوع أحرف واحدًا على الأقل');
      return;
    }
    setPwdError(null);
    setPwdOut(generateSecurePassword(nextLen, enabled));
  };

  return (
    <div className="clay-card p-3.5 sm:p-6 space-y-4">
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {(
          [
            ['h', 'Hash / HMAC'],
            ['u', 'UUID v4'],
            ['p', 'كلمة مرور'],
          ] as Array<[HashTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[44px] rounded-2xl px-2 sm:px-3 text-[11px] sm:text-sm font-black font-ios cursor-pointer ${
              tab === id ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'h' && (
        <div className="space-y-3">
          <textarea
            value={text}
            onChange={(e) => {
              fileBytesRef.current = null;
              setFileName(null);
              setFileNonce((n) => n + 1);
              setText(e.target.value);
            }}
            placeholder="النص المراد حساب البصمة الرقمية له..."
            rows={4}
            className="w-full p-3.5 sm:p-4 rounded-2xl clay-inset text-sm font-mono text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400 resize-y"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={hmacKey}
              onChange={(e) => setHmacKey(e.target.value)}
              placeholder="مفتاح HMAC (اختياري)"
              dir="ltr"
              className="min-h-[46px] px-4 rounded-2xl clay-inset text-xs sm:text-sm font-mono text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <label className="min-h-[46px] px-4 rounded-2xl clay-btn text-xs sm:text-sm font-bold font-ios text-slate-700 flex items-center justify-center gap-2 cursor-pointer min-w-0">
              <Upload className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="truncate">{fileName || 'أو اختر ملفًا لحساب Hash'}</span>
              <input
                type="file"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  const gen = ++fileReadGenRef.current;
                  if (!f) {
                    fileBytesRef.current = null;
                    setFileName(null);
                    setFileNonce((n) => n + 1);
                    return;
                  }
                  const buf = await f.arrayBuffer();
                  if (!mountedRef.current || gen !== fileReadGenRef.current) return;
                  fileBytesRef.current = new Uint8Array(buf);
                  setFileName(f.name);
                  setFileNonce((n) => n + 1);
                }}
              />
            </label>
          </div>

          <div className="space-y-2.5">
            {hashes.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-600 font-mono">
                  <span className="truncate">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => void triggerCopy(item.value, item.label)}
                    className="min-h-[36px] min-w-[44px] px-2.5 rounded-full clay-btn text-indigo-600 font-ios cursor-pointer shrink-0"
                  >
                    {copiedKey === item.label ? 'تم النسخ' : 'نسخ'}
                  </button>
                </div>
                <div
                  dir="ltr"
                  onClick={() => void triggerCopy(item.value, item.label)}
                  className="clay-inset px-3.5 py-2.5 rounded-xl font-mono text-xs text-slate-900 break-all cursor-pointer"
                >
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'u' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setUuidText(generateUuidV4())}
              className="flex-1 min-w-[140px] min-h-[44px] clay-apple-blue rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>توليد UUID جديد</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setUuidText(Array.from({ length: 5 }, () => generateUuidV4()).join('\n'))
              }
              className="min-h-[44px] clay-btn rounded-2xl px-4 text-xs sm:text-sm font-bold font-ios text-slate-700 cursor-pointer"
            >
              توليد 5
            </button>
          </div>

          <pre
            dir="ltr"
            onClick={() => void triggerCopy(uuidText, 'uuid')}
            className="clay-inset p-4 rounded-2xl text-xs sm:text-sm font-mono text-slate-900 whitespace-pre-wrap break-all cursor-pointer"
          >
            {uuidText}
          </pre>

          <button
            type="button"
            onClick={() => void triggerCopy(uuidText, 'uuid')}
            className="min-h-[44px] clay-purple-soft rounded-2xl px-5 text-xs sm:text-sm font-black font-ios inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedKey === 'uuid' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedKey === 'uuid' ? 'تم النسخ' : 'نسخ'}</span>
          </button>
        </div>
      )}

      {tab === 'p' && (
        <div className="space-y-4">
          <div className="clay-inset px-3.5 sm:px-4 py-3 rounded-2xl flex items-center gap-3">
            <label className="text-xs sm:text-sm font-bold font-ios text-slate-700 whitespace-nowrap">
              الطول: <span className="font-mono text-indigo-700">{pwdLen}</span>
            </label>
            <input
              type="range"
              min={6}
              max={64}
              value={pwdLen}
              dir="ltr"
              onChange={(e) => {
                const n = Number(e.target.value);
                setPwdLen(n);
                handleGeneratePwd(n, pwdSets);
              }}
              className="flex-1 min-w-0 accent-indigo-600"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {(
              [
                ['a', 'حروف صغيرة a-z'],
                ['A', 'حروف كبيرة A-Z'],
                ['0', 'أرقام 0-9'],
                ['!', 'رموز !@#'],
              ] as Array<['a' | 'A' | '0' | '!', string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  const next = { ...pwdSets, [key]: !pwdSets[key] };
                  setPwdSets(next);
                  handleGeneratePwd(pwdLen, next);
                }}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-bold font-ios cursor-pointer ${
                  pwdSets[key] ? 'clay-pill-active text-indigo-700' : 'clay-btn text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {pwdError && <ToolAlert tone="error">{pwdError}</ToolAlert>}

          <div
            dir="ltr"
            className="clay-inset p-4 rounded-2xl font-mono text-sm sm:text-base font-bold text-slate-900 break-all text-center"
          >
            {pwdOut}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleGeneratePwd(pwdLen, pwdSets)}
              className="flex-1 min-w-[140px] min-h-[44px] clay-apple-blue rounded-2xl px-4 text-xs sm:text-sm font-black font-ios text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>توليد كلمة جديدة</span>
            </button>
            <button
              type="button"
              onClick={() => void triggerCopy(pwdOut, 'pwd')}
              disabled={!pwdOut}
              className="min-h-[44px] clay-purple-soft rounded-2xl px-5 text-xs sm:text-sm font-black font-ios inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              {copiedKey === 'pwd' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedKey === 'pwd' ? 'تم النسخ' : 'نسخ'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
