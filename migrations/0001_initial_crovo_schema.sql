-- CROVO SPACE — Cloudflare D1 (SQLite) Normalized Schema v1
-- Non-destructive, indexed relational schema replacing Firebase Cloud Firestore.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  serial_number TEXT UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT 'bac1',
  raw_grade TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  status TEXT NOT NULL DEFAULT 'active',
  suspend_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_grade ON users(grade);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);

CREATE TABLE IF NOT EXISTS user_activities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  target_url TEXT,
  meta_json TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_user_activities_user_time ON user_activities(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS admins (
  uid TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  added_by TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admins_email ON admins(email);

CREATE TABLE IF NOT EXISTS site_config (
  id TEXT PRIMARY KEY,
  competition_mode INTEGER NOT NULL DEFAULT 0,
  orders_enabled INTEGER NOT NULL DEFAULT 1,
  poll_closed INTEGER NOT NULL DEFAULT 0,
  config_json TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS emergency_state (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ad_stats (
  ad_id TEXT PRIMARY KEY,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  dismisses INTEGER NOT NULL DEFAULT 0,
  conversions INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT 'all',
  subject TEXT NOT NULL DEFAULT 'general',
  category TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  cover_r2_key TEXT NOT NULL DEFAULT '',
  pdf_url TEXT NOT NULL DEFAULT '',
  pdf_r2_key TEXT NOT NULL DEFAULT '',
  file_size TEXT NOT NULL DEFAULT '',
  downloads_count INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 10,
  created_by TEXT,
  updated_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_books_pub_sort ON books(is_published, sort_order, created_at DESC);

CREATE TABLE IF NOT EXISTS news (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT 'indigo',
  size TEXT NOT NULL DEFAULT 'md',
  is_urgent INTEGER NOT NULL DEFAULT 0,
  display_seconds INTEGER NOT NULL DEFAULT 0,
  starts_at TEXT,
  ends_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  updated_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_news_active_urgent ON news(is_active, is_urgent DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  author_uid TEXT NOT NULL,
  author_name TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT 'أولى بكالوريا',
  rating INTEGER NOT NULL DEFAULT 5,
  content TEXT NOT NULL,
  avatar_url TEXT,
  avatar_r2_key TEXT,
  attachment_before_url TEXT,
  attachment_before_r2_key TEXT,
  attachment_after_url TEXT,
  attachment_after_r2_key TEXT,
  target_type TEXT NOT NULL DEFAULT 'general',
  target_grade TEXT,
  target_section TEXT,
  chapter_num INTEGER,
  lesson_order INTEGER,
  lesson_title TEXT,
  question_key TEXT,
  order_code TEXT,
  source TEXT,
  is_verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'approved',
  likes_count INTEGER NOT NULL DEFAULT 0,
  reports_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_comments_status_likes ON comments(status, likes_count DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_author ON comments(author_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_target_lesson ON comments(target_type, chapter_num, status);
CREATE INDEX IF NOT EXISTS idx_comments_order_code ON comments(order_code);

CREATE TABLE IF NOT EXISTS comment_private_contacts (
  comment_id TEXT PRIMARY KEY,
  contact_phone TEXT NOT NULL DEFAULT '',
  show_contact_publicly INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comment_likes (
  comment_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (comment_id, user_id),
  FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_comment_likes_user ON comment_likes(user_id);

CREATE TABLE IF NOT EXISTS comment_reports (
  comment_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  PRIMARY KEY (comment_id, user_id),
  FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_comment_reports_comment ON comment_reports(comment_id);

CREATE TABLE IF NOT EXISTS tool_counters (
  id TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tool_likes (
  user_id TEXT NOT NULL,
  item_key TEXT NOT NULL DEFAULT 'tool',
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, item_key)
);
CREATE INDEX IF NOT EXISTS idx_tool_likes_item ON tool_likes(item_key);

CREATE TABLE IF NOT EXISTS polls (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  is_open INTEGER NOT NULL DEFAULT 1,
  allow_message INTEGER NOT NULL DEFAULT 0,
  starts_at TEXT,
  ends_at TEXT,
  total_votes INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  updated_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_polls_created_at ON polls(created_at DESC);

CREATE TABLE IF NOT EXISTS poll_options (
  poll_id TEXT NOT NULL,
  option_key TEXT NOT NULL,
  label TEXT NOT NULL,
  votes_count INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (poll_id, option_key),
  FOREIGN KEY (poll_id) REFERENCES polls(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS poll_votes (
  poll_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  option_key TEXT NOT NULL,
  message TEXT,
  user_name TEXT,
  user_email TEXT,
  user_grade TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (poll_id, user_id),
  FOREIGN KEY (poll_id) REFERENCES polls(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_poll_votes_user ON poll_votes(user_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_poll_time ON poll_votes(poll_id, created_at DESC);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_code TEXT NOT NULL,
  author_uid TEXT NOT NULL DEFAULT 'guest_order',
  user_serial_number TEXT,
  user_email TEXT,
  full_name TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT 'bac1',
  platform_label TEXT NOT NULL DEFAULT 'QUREO',
  section_details TEXT NOT NULL DEFAULT '',
  platform_username TEXT NOT NULL DEFAULT '-',
  encrypted_password TEXT,
  password_iv TEXT,
  password_auth_tag TEXT,
  credentials_purged INTEGER NOT NULL DEFAULT 0,
  old_price INTEGER NOT NULL DEFAULT 99,
  final_price INTEGER NOT NULL DEFAULT 99,
  offer_applied INTEGER NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'فودافون كاش',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  subscription_status TEXT NOT NULL DEFAULT 'pending_confirmation',
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT,
  source TEXT NOT NULL DEFAULT 'web',
  reviewed_by TEXT,
  reviewed_at TEXT,
  change_log_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
CREATE INDEX IF NOT EXISTS idx_orders_author ON orders(author_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS question_stats (
  question_key TEXT PRIMARY KEY,
  grade TEXT NOT NULL DEFAULT 'bac1',
  section TEXT NOT NULL DEFAULT 'js',
  chapter_num INTEGER NOT NULL DEFAULT 1,
  q_index INTEGER NOT NULL DEFAULT 0,
  question_title TEXT NOT NULL DEFAULT '',
  copy_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_question_stats_copies ON question_stats(copy_count DESC, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_question_stats_scope ON question_stats(grade, section);

CREATE TABLE IF NOT EXISTS question_reports (
  id TEXT PRIMARY KEY,
  question_key TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT 'bac1',
  section TEXT NOT NULL DEFAULT 'js',
  chapter_num INTEGER NOT NULL DEFAULT 1,
  question_title TEXT NOT NULL DEFAULT '',
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL DEFAULT 'طالب',
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  admin_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_question_reports_status ON question_reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_question_reports_key ON question_reports(question_key);

CREATE TABLE IF NOT EXISTS library_bundles (
  id TEXT PRIMARY KEY,
  grade TEXT NOT NULL,
  section TEXT NOT NULL,
  chapters_json TEXT NOT NULL,
  questions_json TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_library_bundles_scope ON library_bundles(grade, section);

CREATE TABLE IF NOT EXISTS library_overrides (
  id TEXT PRIMARY KEY,
  grade TEXT NOT NULL,
  section TEXT NOT NULL,
  chapter_num INTEGER NOT NULL,
  q_index INTEGER NOT NULL,
  q_text TEXT NOT NULL DEFAULT '',
  a_text TEXT NOT NULL DEFAULT '',
  is_code INTEGER NOT NULL DEFAULT 0,
  deleted INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_library_overrides_scope ON library_overrides(grade, section);

CREATE TABLE IF NOT EXISTS analytics_daily (
  day TEXT PRIMARY KEY,
  visits INTEGER NOT NULL DEFAULT 0,
  unique_visitors INTEGER NOT NULL DEFAULT 0,
  library_opens INTEGER NOT NULL DEFAULT 0,
  searches INTEGER NOT NULL DEFAULT 0,
  level_views_json TEXT NOT NULL DEFAULT '{}',
  search_terms_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  user_id TEXT,
  path TEXT,
  grade TEXT,
  section TEXT,
  chapter_num INTEGER,
  query TEXT,
  results_count INTEGER,
  meta_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_analytics_events_time ON analytics_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  user_id TEXT,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  user_agent TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_push_subs_enabled ON push_subscriptions(enabled);
CREATE INDEX IF NOT EXISTS idx_push_subs_user ON push_subscriptions(user_id);

CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  expired_count INTEGER NOT NULL DEFAULT 0,
  actor TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notification_logs_time ON notification_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_time ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS tool_runs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ok',
  meta_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tool_runs_time ON tool_runs(created_at DESC);

CREATE TABLE IF NOT EXISTS system_backups (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT 'system',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  sha256 TEXT,
  snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_system_backups_time ON system_backups(created_at DESC);

CREATE TABLE IF NOT EXISTS system_migrations (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'applied',
  actor TEXT NOT NULL DEFAULT 'system',
  details_json TEXT,
  applied_at TEXT NOT NULL
);

INSERT OR IGNORE INTO news (id, title, content, color, size, is_urgent, is_active, created_by, created_at, updated_at)
VALUES 
('news_editorial_1', 'تطوير وتحديث المكتبة التعليمية لطلاب البكالوريا', 'تم إنجاز تحديث شامل ومراجعة دقيقة لجميع فصول ومستويات منهج Java ومنصة QUREO والثقافة المالية لطلاب أولى وتانية بكالوريا، مع تنظيم العرض ليسهل الوصول إلى الإجابات والأكواد بكل سرعة.', 'indigo', 'lg', 0, 1, 'عمر صبري', datetime('now', '-3 days'), datetime('now', '-3 days')),
('news_editorial_2', 'إطلاق مركز أدوات الطالب الشاملة ومعالجة PDF محلياً', 'يضم مركز الأدوات 22 أداة مجانية بالكامل للطلاب والمبرمجين، تتضمن أدوات تحرير ودمج وضغط ملفات PDF، وآلات حاسبة متقدمة، وأدوات البرمجة ومعالجة النصوص. جميع العمليات تتم محلياً داخل متصفحك لضمان الخصوصية التامة.', 'sky', 'md', 0, 1, 'عمر صبري', datetime('now', '-2 days'), datetime('now', '-2 days')),
('news_editorial_3', 'المساعد الذكي إدريس.. شروح واضحة خطوة بخطوة', 'تم تطوير وتدريب مساعد إدريس التعليمي ليقدم إجابات دقيقة وشروحاً مبسطة لأي سؤال أو كود برمجي يواجهه الطالب، مع نظام محادثات سابقة دائم يتيح لك العودة لأي استفسار في أي وقت.', 'purple', 'lg', 1, 1, 'عمر صبري', datetime('now', '-1 days'), datetime('now', '-1 days')),
('news_editorial_4', 'تحسينات متواصلة في سرعة التصفح وتجربة الاستخدام', 'حرصنا على تحسين أداء المنصة وسرعة فتح الأدوات، وتبسيط واجهات الاستخدام بتصميم Claymorphic راقٍ ومريح للعين، لضمان تجربة تعليمية سلسة وممتعة.', 'emerald', 'md', 0, 1, 'عمر صبري', datetime('now'), datetime('now'));

INSERT OR IGNORE INTO schema_migrations (version, applied_at)
VALUES ('0001_initial_crovo_schema', datetime('now'));
