import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Lock,
  MessageSquareText,
  Plus,
  RotateCcw,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { AdminPollItem, AdminPollVoteItem, api } from '../../utils/api';
import { fetchPollVotesAdminCloud, listAllPollsAdminCloud } from '../../utils/cloudStore';

interface AdminPollsTabProps {
  onNotice: (msg: string) => void;
  onConfigUpdated: () => void;
}

function toIsoFromLocal(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function formatArabicDateTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export const AdminPollsTab: React.FC<AdminPollsTabProps> = ({ onNotice, onConfigUpdated }) => {
  const [polls, setPolls] = useState<AdminPollItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [newQuestion, setNewQuestion] = useState('');
  const [newOptions, setNewOptions] = useState<string[]>(['', '', '']);
  const [startsAtLocal, setStartsAtLocal] = useState('');
  const [endsAtLocal, setEndsAtLocal] = useState('');
  const [allowMessage, setAllowMessage] = useState(false);

  const [confirmCloseId, setConfirmCloseId] = useState<string | null>(null);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [votesModalPoll, setVotesModalPoll] = useState<AdminPollItem | null>(null);
  const [votesList, setVotesList] = useState<AdminPollVoteItem[]>([]);
  const [loadingVotes, setLoadingVotes] = useState(false);

  const loadPolls = useCallback(async () => {
    setLoading(true);
    try {
      const apiRes = await api.adminPolls();
      setPolls(apiRes.polls);
    } catch {
      try {
        const cloudPolls = await listAllPollsAdminCloud();
        setPolls(cloudPolls);
      } catch (err) {
        onNotice(err instanceof Error ? err.message : 'تعذر تحميل الاستفتاءات.');
      }
    } finally {
      setLoading(false);
    }
  }, [onNotice]);

  useEffect(() => {
    void loadPolls();
  }, [loadPolls]);

  const handleOptionChange = (index: number, value: string) => {
    setNewOptions((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const handleAddOptionField = () => {
    if (newOptions.length >= 12) return;
    setNewOptions((prev) => [...prev, '']);
  };

  const handleRemoveOptionField = (index: number) => {
    if (newOptions.length <= 2) return;
    setNewOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = newOptions.map((s) => s.trim()).filter(Boolean);
    if (newQuestion.trim().length < 3) {
      onNotice('اكتب سؤال الاستفتاء أولاً.');
      return;
    }
    if (opts.length < 2) {
      onNotice('اكتب خيارين على الأقل للاستفتاء.');
      return;
    }
    const startsAt = toIsoFromLocal(startsAtLocal);
    const endsAt = toIsoFromLocal(endsAtLocal);
    if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
      onNotice('وقت انتهاء الاستفتاء يجب أن يكون بعد وقت البداية.');
      return;
    }

    try {
      await api.adminCreatePoll({
        question: newQuestion.trim(),
        options: opts,
        startsAt,
        endsAt,
        allowMessage,
      });
      setNewQuestion('');
      setNewOptions(['', '', '']);
      setStartsAtLocal('');
      setEndsAtLocal('');
      setAllowMessage(false);
      onNotice('تم إنشاء الاستفتاء ونشره بنجاح.');
      onConfigUpdated();
      await loadPolls();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر إنشاء الاستفتاء.');
    }
  };

  const handleToggleOpen = async (poll: AdminPollItem) => {
    try {
      await api.adminUpdatePoll(poll.id, { isOpen: !poll.isOpen });
      setConfirmCloseId(null);
      onNotice(poll.isOpen ? 'تم إغلاق التصويت.' : 'تم فتح التصويت.');
      onConfigUpdated();
      await loadPolls();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر التحديث.');
    }
  };

  const handleReset = async (id: string) => {
    try {
      await api.adminResetPoll(id);
      setConfirmResetId(null);
      onNotice('تم تصفير أصوات الاستفتاء بنجاح.');
      onConfigUpdated();
      await loadPolls();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر التصفير.');
    }
  };

  const handleDeletePoll = async (id: string) => {
    try {
      await api.adminDeletePoll(id);
      setConfirmDeleteId(null);
      if (votesModalPoll?.id === id) setVotesModalPoll(null);
      onNotice('تم حذف الاستفتاء نهائياً.');
      onConfigUpdated();
      await loadPolls();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر حذف الاستفتاء.');
    }
  };

  const handleOpenVotesViewer = async (poll: AdminPollItem) => {
    setVotesModalPoll(poll);
    setLoadingVotes(true);
    setVotesList([]);
    try {
      const res = await api.adminGetPollVotes(poll.id);
      setVotesList(res.votes || []);
    } catch {
      try {
        const cloudVotes = await fetchPollVotesAdminCloud(poll.id);
        setVotesList(cloudVotes);
      } catch (err) {
        onNotice(err instanceof Error ? err.message : 'تعذر جلب رسائل المصوتين.');
      }
    } finally {
      setLoadingVotes(false);
    }
  };

  const handleExportJson = async (poll: AdminPollItem) => {
    try {
      const data = await api.adminExportPollJson(poll.id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `poll-${poll.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'تعذر التصدير.');
    }
  };

  const handleExportCsv = (poll: AdminPollItem) => {
    const header = 'option_key,label,votes,percent';
    const lines = poll.options.map(
      (o) => `${o.key},"${o.label.replace(/"/g, '""')}",${o.votes},${o.percent}%`
    );
    const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poll-${poll.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 text-xs font-ios" data-testid="admin-polls-tab">
      {/* Create New Poll */}
      <form onSubmit={handleCreatePoll} className="clay-card p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-black font-decorative text-sm text-slate-900">
            <Plus className="w-4 h-4 text-indigo-600" />
            <span>إنشاء استفتاء جديد (خيارات مفتوحة + جدولة + رسائل المصوّتين)</span>
          </div>
          {newOptions.length < 12 && (
            <button
              type="button"
              data-testid="add-poll-option-btn"
              onClick={handleAddOptionField}
              className="clay-btn px-3 py-1.5 rounded-xl font-bold text-indigo-700 flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة خيار ({newOptions.length}/12)</span>
            </button>
          )}
        </div>

        <input
          type="text"
          required
          data-testid="admin-poll-question-input"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder="السؤال — مثال: أي جزء من المنهج تفضل مراجعته أولاً؟"
          className="w-full px-3 py-2 rounded-xl clay-inset border-none outline-none font-bold"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {newOptions.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                type="text"
                required={idx < 2}
                value={opt}
                onChange={(e) => handleOptionChange(idx, e.target.value)}
                placeholder={
                  idx < 2 ? `الخيار ${idx + 1} (إلزامي)` : `خيار ${idx + 1} (اختياري)`
                }
                className="flex-1 px-3 py-2 rounded-xl clay-inset border-none outline-none"
              />
              {newOptions.length > 2 && (
                <button
                  type="button"
                  aria-label={`حذف الخيار ${idx + 1}`}
                  onClick={() => handleRemoveOptionField(idx)}
                  className="p-2 rounded-xl clay-btn text-rose-600 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="p-2.5 rounded-2xl clay-inset block space-y-1">
            <span className="font-bold text-slate-700">بدء التصويت (اختياري):</span>
            <input
              type="datetime-local"
              value={startsAtLocal}
              onChange={(e) => setStartsAtLocal(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg clay-card font-mono"
            />
          </label>
          <label className="p-2.5 rounded-2xl clay-inset block space-y-1">
            <span className="font-bold text-slate-700">انتهاء التصويت (اختياري):</span>
            <input
              type="datetime-local"
              value={endsAtLocal}
              onChange={(e) => setEndsAtLocal(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg clay-card font-mono"
            />
          </label>
        </div>

        <label className="p-3 rounded-2xl clay-inset flex items-center gap-2 font-bold text-indigo-800 cursor-pointer">
          <input
            type="checkbox"
            data-testid="admin-poll-allow-message-checkbox"
            checked={allowMessage}
            onChange={(e) => setAllowMessage(e.target.checked)}
          />
          <MessageSquareText className="w-4 h-4 shrink-0" />
          <span>السماح للطالب بإرفاق رسالة نصية اختيارية مع التصويت</span>
        </label>

        <button
          type="submit"
          data-testid="admin-poll-submit-btn"
          className="clay-apple-blue px-4 py-2.5 rounded-xl font-bold text-white flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>نشر الاستفتاء</span>
        </button>
      </form>

      {/* Voter Messages Modal/Panel */}
      {votesModalPoll && (
        <div
          data-testid="admin-poll-votes-panel"
          className="clay-card p-4 sm:p-5 border-2 border-indigo-200/80 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
            <div>
              <h3 className="text-sm font-black font-decorative text-indigo-950">
                أصوات ورسائل المصوّتين — {votesModalPoll.question}
              </h3>
              <p className="text-[11px] text-slate-500">
                الإجمالي المسجّل: {votesList.length} صوت
              </p>
            </div>
            <button
              type="button"
              onClick={() => setVotesModalPoll(null)}
              className="clay-btn p-1.5 rounded-full text-slate-600 cursor-pointer"
              aria-label="إغلاق قائمة المصوتين"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {loadingVotes ? (
            <div className="p-4 text-center text-slate-500">جاري تحميل الأصوات والرسائل...</div>
          ) : votesList.length === 0 ? (
            <div className="p-4 rounded-xl clay-inset text-center text-slate-500">
              لا توجد أصوات مسجلة لهذا الاستفتاء بعد.
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {votesList.map((v) => (
                <div
                  key={`${v.userId}-${v.createdAt}`}
                  className="p-3 rounded-xl clay-inset flex flex-col gap-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                      الاختيار: {v.choiceLabel}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {formatArabicDateTime(v.createdAt)}
                    </span>
                  </div>
                  {v.message ? (
                    <p className="text-xs text-slate-800 font-bold mt-1">{v.message}</p>
                  ) : (
                    <span className="text-[10px] text-slate-400">بدون رسالة مرفقة</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Polls List */}
      <div className="space-y-3">
        {loading && polls.length === 0 ? (
          <div className="clay-card p-6 text-center text-slate-500">جاري تحميل الاستفتاءات...</div>
        ) : (
          polls.map((poll) => {
            const nowMs = Date.now();
            const isUpcoming =
              Boolean(poll.upcoming) ||
              Boolean(
                poll.startsAt &&
                  Number.isFinite(Date.parse(poll.startsAt)) &&
                  nowMs < Date.parse(poll.startsAt)
              );
            const isExpired = Boolean(
              poll.endsAt && Number.isFinite(Date.parse(poll.endsAt)) && nowMs >= Date.parse(poll.endsAt)
            );
            const isEffectivelyClosed = !poll.isOpen || isExpired;

            return (
              <div key={poll.id} className="clay-card p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-sm sm:text-base font-black font-decorative text-slate-900">
                        {poll.question}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isEffectivelyClosed
                            ? 'bg-rose-100 text-rose-700'
                            : isUpcoming
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {isEffectivelyClosed
                          ? isExpired && poll.isOpen
                            ? 'منتهي الوقت'
                            : 'مغلق'
                          : isUpcoming
                          ? 'مجدول (لم يبدأ)'
                          : 'مفتوح'}
                      </span>
                      {poll.allowMessage && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">
                          يدعم رسائل المصوّتين
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-500 mt-1">
                      <span>إجمالي الأصوات: {poll.totalVotes} صوت مسجّل</span>
                      {poll.startsAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>يبدأ: {formatArabicDateTime(poll.startsAt)}</span>
                        </span>
                      )}
                      {poll.endsAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>ينتهي: {formatArabicDateTime(poll.endsAt)}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid={`view-poll-votes-${poll.id}`}
                      onClick={() => void handleOpenVotesViewer(poll)}
                      className="clay-btn px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 text-indigo-700 cursor-pointer"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>رسائل المصوّتين</span>
                    </button>

                    {poll.isOpen ? (
                      confirmCloseId === poll.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleToggleOpen(poll)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white font-bold"
                          >
                            تأكيد الإغلاق
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCloseId(null)}
                            className="clay-btn px-2 py-1.5 rounded-xl"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCloseId(poll.id)}
                          className="clay-btn px-3 py-1.5 rounded-xl font-bold flex items-center gap-1 text-rose-600 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>إغلاق</span>
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleToggleOpen(poll)}
                        className="clay-apple-blue px-3 py-1.5 rounded-xl font-bold flex items-center gap-1 text-white cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>فتح</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleExportCsv(poll)}
                      className="clay-btn px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 text-indigo-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleExportJson(poll)}
                      className="clay-btn px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 text-purple-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>JSON</span>
                    </button>

                    {confirmResetId === poll.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleReset(poll.id)}
                          className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-bold"
                        >
                          تأكيد التصفير
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetId(null)}
                          className="clay-btn px-2.5 py-1.5 rounded-xl"
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResetId(poll.id)}
                        className="clay-btn px-2.5 py-1.5 rounded-xl text-slate-600 flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>تصفير</span>
                      </button>
                    )}

                    {confirmDeleteId === poll.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDeletePoll(poll.id)}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="clay-btn px-2.5 py-1.5 rounded-xl"
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(poll.id)}
                        className="clay-btn px-2.5 py-1.5 rounded-xl text-rose-600 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {poll.options.map((opt) => (
                    <div key={opt.key} className="p-2.5 rounded-xl clay-inset space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span>{opt.label}</span>
                        <span className="font-mono text-indigo-700">
                          {opt.votes} صوت ({poll.totalVotes > 0 ? opt.percent : 0}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-l from-indigo-600 to-purple-500 rounded-full"
                          style={{ width: `${poll.totalVotes > 0 ? opt.percent : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

