import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Clock, ExternalLink, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteNotification,
  getStoredNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type NotificationRecord,
} from '../utils/notificationStore';

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateView?: (view: string) => void;
}

function formatNotificationDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-ca-gregory-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  isOpen,
  onClose,
  onNavigateView,
}) => {
  const { user } = useAuth();
  const uid = user?.id || null;
  const [items, setItems] = useState<NotificationRecord[]>(() => getStoredNotifications(uid));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setItems(getStoredNotifications(uid));
    sync();
    window.addEventListener('crovo_notifications_updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('crovo_notifications_updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, [uid, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmDeleteId(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleMarkAll = () => {
    markAllNotificationsAsRead(uid);
    setItems(getStoredNotifications(uid));
  };

  const handleItemClick = (item: NotificationRecord) => {
    if (!item.read) {
      markNotificationAsRead(item.id, uid);
      setItems(getStoredNotifications(uid));
    }
    if (item.link && onNavigateView) {
      onNavigateView(item.link);
      onClose();
    }
  };

  const handleConfirmDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteNotification(id, uid);
    setConfirmDeleteId(null);
    setItems(getStoredNotifications(uid));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="notification-center-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      dir="rtl"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg clay-card bg-[#EEF2F7] p-5 sm:p-6 rounded-3xl border border-white/95 shadow-2xl relative text-right space-y-4 max-h-[85vh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-8 h-8 rounded-full clay-btn flex items-center justify-center text-slate-500 hover:text-rose-600 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 pl-9 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl clay-apple-blue flex items-center justify-center text-white shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black font-decorative text-slate-900">
                مركز الإشعارات والتنبيهات
              </h2>
              <p className="text-[11px] text-slate-500">
                آخر التحديثات والإشعارات الخاصة بحسابك ومنصة CROVO SPACE.
              </p>
            </div>
          </div>

          {items.some((i) => !i.read) && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="clay-btn px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="p-8 rounded-2xl clay-inset text-center space-y-2 text-slate-500">
            <Bell className="w-8 h-8 text-indigo-300 mx-auto" />
            <p className="text-sm font-bold font-ios">لا توجد إشعارات أو تنبيهات حالياً.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                data-testid={`notif-card-${item.id}`}
                onClick={() => handleItemClick(item)}
                className={`p-4 rounded-2xl transition-all cursor-pointer space-y-2 ${
                  item.read
                    ? 'clay-inset bg-white/55 text-slate-700'
                    : 'clay-card bg-white border border-indigo-200 shadow-sm text-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {!item.read && <span className="w-2.5 h-2.5 rounded-full bg-rose-600 shrink-0" />}
                    <span className="font-black text-sm font-ios leading-snug">{item.title}</span>
                  </div>
                  <span className="text-[10px] font-ios font-bold text-slate-500 flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <Clock className="w-3 h-3" />
                    <span>{formatNotificationDate(item.createdAt)}</span>
                  </span>
                </div>

                <p className="text-xs font-ios leading-relaxed opacity-95 whitespace-pre-line break-words">
                  {item.content}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {item.link ? (
                    <div className="flex items-center gap-1 text-xs font-bold text-indigo-700">
                      <span>عرض الصفحة المرتبطة</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <span className="text-[10px] font-ios text-slate-400">
                      {item.read ? 'مقروء' : 'اضغط للتحديد كمقروء'}
                    </span>
                  )}

                  {item.read && (
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {confirmDeleteId === item.id ? (
                        <>
                          <button
                            type="button"
                            data-testid={`notif-confirm-delete-${item.id}`}
                            onClick={(e) => handleConfirmDelete(e, item.id)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold font-ios cursor-pointer"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                            }}
                            className="clay-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 font-ios cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          data-testid={`notif-delete-${item.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(item.id);
                          }}
                          aria-label={`حذف إشعار ${item.title}`}
                          className="clay-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 font-ios cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
