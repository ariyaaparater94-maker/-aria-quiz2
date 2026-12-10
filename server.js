const express = require("express");
const Database = require("better-sqlite3");
const crypto = require("crypto");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_CODE = process.env.ADMIN_CODE || "362202";
if (!/^\d{6,12}$/.test(ADMIN_CODE)) {
  console.error("ADMIN_CODE must contain 6 to 12 digits.");
  process.exit(1);
}

app.use(express.json({ limit: "30kb" }));
app.use(express.static(path.join(__dirname, "public")));

const db = new Database(process.env.DB_FILE || path.join(__dirname, "aria-quiz.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  score INTEGER,
  total INTEGER NOT NULL,
  answers_json TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL
);
`);

const QUESTIONS = [{"question": "بیشتر سطح زمین را چه چیزی پوشانده است؟", "options": ["آب", "خاک", "جنگل", "یخ"], "correct": 0}, {"question": "باران از کجا به زمین می‌بارد؟", "options": ["از رودخانه‌ها", "از ابرها", "از کوه‌ها", "از درخت‌ها"], "correct": 1}, {"question": "برای صرفه‌جویی در آب هنگام مسواک زدن چه کار کنیم؟", "options": ["شیر آب را باز بگذاریم", "با آب بازی کنیم", "شیر آب را ببندیم", "آب را هدر بدهیم"], "correct": 2}, {"question": "کدام آب برای نوشیدن مناسب‌تر است؟", "options": ["آب گل‌آلود", "آب دریا", "آب فاضلاب", "آب تصفیه‌شده"], "correct": 3}, {"question": "کدام موجود زنده برای زندگی به آب نیاز دارد؟", "options": ["انسان", "سنگ", "میز", "مداد"], "correct": 0}, {"question": "مزه آب دریا معمولاً چگونه است؟", "options": ["شیرین", "شور", "ترش", "بی‌مزه مثل آب باران"], "correct": 1}, {"question": "کدام جانور بیشتر عمر خود را در آب می‌گذراند؟", "options": ["گربه", "گاو", "ماهی", "گنجشک"], "correct": 2}, {"question": "وقتی آب در سرمای زیاد یخ می‌زند، به چه حالتی تبدیل می‌شود؟", "options": ["بخار", "باران", "آب گرم", "جامد"], "correct": 3}, {"question": "کدام کار باعث آلوده شدن آب رودخانه می‌شود؟", "options": ["ریختن زباله در آب", "جمع کردن زباله‌ها", "نریختن فاضلاب", "پاکیزه نگه داشتن کنار رودخانه"], "correct": 0}, {"question": "کشاورزان برای رشد گیاهان به چه چیزی نیاز دارند؟", "options": ["شن", "آب", "پلاستیک", "شیشه"], "correct": 1}, {"question": "عدد بعد از ۹ کدام است؟", "options": ["۸", "۹", "۱۰", "۱۱"], "correct": 2}, {"question": "حاصل ۲ + ۳ چند می‌شود؟", "options": ["۴", "۵", "۶", "۷"], "correct": 1}, {"question": "حاصل ۷ - ۲ چند می‌شود؟", "options": ["۳", "۴", "۵", "۶"], "correct": 2}, {"question": "کدام عدد از ۶ بزرگ‌تر است؟", "options": ["۴", "۵", "۸", "۶"], "correct": 2}, {"question": "کدام شکل ۳ ضلع دارد؟", "options": ["دایره", "مربع", "مستطیل", "مثلث"], "correct": 3}, {"question": "۴ سیب داریم و ۱ سیب دیگر می‌گیریم. حالا چند سیب داریم؟", "options": ["۳", "۴", "۵", "۶"], "correct": 2}, {"question": "کدام عدد از همه کوچک‌تر است؟", "options": ["۹", "۷", "۲", "۵"], "correct": 2}, {"question": "یک هفته چند روز دارد؟", "options": ["۵", "۶", "۷", "۸"], "correct": 2}, {"question": "برای اندازه گرفتن طول مداد از چه وسیله‌ای استفاده می‌کنیم؟", "options": ["خط‌کش", "ترازو", "ساعت", "دماسنج"], "correct": 0}, {"question": "اگر از ۱۰ تا یکی کم کنیم، چه عددی می‌ماند؟", "options": ["۸", "۹", "۱۰", "۷"], "correct": 1}, {"question": "نام کشور ما چیست؟", "options": ["ایران", "عراق", "ترکیه", "افغانستان"], "correct": 0}, {"question": "در فصل زمستان هوا در بیشتر روزها چگونه است؟", "options": ["گرم", "سرد", "داغ", "مثل تابستان"], "correct": 1}, {"question": "در روز سرد زمستان چه لباسی مناسب‌تر است؟", "options": ["لباس نازک", "لباس شنا", "کاپشن و لباس گرم", "لباس تابستانی"], "correct": 2}, {"question": "در بعضی روزهای سرد زمستان از آسمان چه می‌بارد؟", "options": ["شن", "برگ", "گرد و خاک", "برف"], "correct": 3}, {"question": "کدام واژه هم‌معنی «میهن» است؟", "options": ["وطن", "باران", "زمستان", "کوه"], "correct": 0}, {"question": "کدام جمله درباره زمستان درست است؟", "options": ["در زمستان همیشه هوا گرم است", "در بسیاری از روزهای زمستان هوا سرد است", "در زمستان برف هیچ‌وقت نمی‌بارد", "در زمستان همیشه لباس خنک می‌پوشیم"], "correct": 1}, {"question": "برای گرم ماندن در هوای سرد چه کاری بهتر است؟", "options": ["پوشیدن صندل", "بیرون رفتن با لباس نازک", "پوشیدن کلاه و پالتو", "درآوردن کاپشن"], "correct": 2}, {"question": "مخالف واژه «سرد» کدام است؟", "options": ["یخ", "برف", "زمستان", "گرم"], "correct": 3}, {"question": "پس از بارش برف، ممکن است زمین چه رنگی شود؟", "options": ["سفید", "قرمز", "آبی", "سبز"], "correct": 0}, {"question": "ایران یک .......... است.", "options": ["رودخانه", "کشور", "کوه", "دریا"], "correct": 1}, {"question": "کدام کلمه با صدای «م» شروع می‌شود؟", "options": ["سیب", "ماه", "آب", "ابر"], "correct": 1}, {"question": "کدام یک میوه است؟", "options": ["مداد", "دفتر", "سیب", "توپ"], "correct": 2}, {"question": "برای نوشتن در دفتر از چه چیزی استفاده می‌کنیم؟", "options": ["مداد", "بشقاب", "کفش", "قاشق"], "correct": 0}, {"question": "کدام جانور صدای «بع‌بع» دارد؟", "options": ["گاو", "گوسفند", "مرغ", "گربه"], "correct": 1}, {"question": "کدام عدد بین ۳ و ۵ است؟", "options": ["۲", "۶", "۴", "۷"], "correct": 2}, {"question": "۳ توپ داریم و ۲ توپ دیگر می‌خریم. چند توپ داریم؟", "options": ["۴", "۵", "۶", "۷"], "correct": 1}, {"question": "کدام شکل گوشه ندارد؟", "options": ["مربع", "مثلث", "مستطیل", "دایره"], "correct": 3}, {"question": "برای پاک کردن نوشته مدادی از چه چیزی استفاده می‌کنیم؟", "options": ["پاک‌کن", "خط‌کش", "مدادتراش", "دفتر"], "correct": 0}, {"question": "کدام فصل پس از پاییز می‌آید؟", "options": ["بهار", "زمستان", "تابستان", "پاییز"], "correct": 1}, {"question": "کدام رفتار در کلاس درست است؟", "options": ["داد زدن", "هل دادن دوستان", "گوش دادن به معلم", "پرتاب وسایل"], "correct": 2}];
const adminTokens = new Map();
const loginAttempts = new Map();

function makeCode() {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}
function makeToken() {
  return crypto.randomBytes(32).toString("hex");
}
function adminOnly(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token || !adminTokens.has(token)) {
    return res.status(401).json({ error: "ورود مدیر لازم است." });
  }
  next();
}
function cleanName(value) {
  return String(value || "").trim().replace(/\s+/g, " ").slice(0, 30);
}

app.get("/api/questions", (req, res) => {
  // Correct answers are never sent to participants.
  res.json({ questions: QUESTIONS.map(q => ({ question: q.question, options: q.options })) });
});

app.post("/api/start", (req, res) => {
  const name = cleanName(req.body && req.body.name);
  if (name.length < 2) return res.status(400).json({ error: "نام باید دست‌کم ۲ حرف داشته باشد." });

  let code;
  do { code = makeCode(); } while (db.prepare("SELECT 1 FROM attempts WHERE code=?").get(code));

  const now = new Date().toISOString();
  db.prepare("INSERT INTO attempts (code,name,total,created_at) VALUES (?,?,?,?)")
    .run(code, name, QUESTIONS.length, now);

  res.json({ code, name, total: QUESTIONS.length });
});

app.post("/api/submit", (req, res) => {
  const code = String(req.body && req.body.code || "").toUpperCase();
  const answers = req.body && req.body.answers;
  const attempt = db.prepare("SELECT * FROM attempts WHERE code=?").get(code);
  if (!attempt) return res.status(404).json({ error: "آزمون پیدا نشد. دوباره از صفحه اصلی وارد شو." });
  if (attempt.completed_at) return res.status(409).json({ error: "این آزمون قبلاً ثبت شده است." });
  if (!Array.isArray(answers) || answers.length !== QUESTIONS.length ||
      answers.some(a => !Number.isInteger(a) || a < 0 || a > 3)) {
    return res.status(400).json({ error: "پاسخ‌ها کامل یا معتبر نیستند." });
  }

  let score = 0;
  for (let i = 0; i < QUESTIONS.length; i++) {
    if (answers[i] === QUESTIONS[i].correct) score++;
  }
  const completedAt = new Date().toISOString();
  db.prepare("UPDATE attempts SET score=?, answers_json=?, completed_at=? WHERE code=?")
    .run(score, JSON.stringify(answers), completedAt, code);

  res.json({ score, total: QUESTIONS.length, percent: Math.round(score * 100 / QUESTIONS.length) });
});

app.post("/api/admin/login", (req, res) => {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const record = loginAttempts.get(ip) || { count: 0, until: now + 10 * 60 * 1000 };
  if (record.until < now) { record.count = 0; record.until = now + 10 * 60 * 1000; }
  if (record.count >= 5) return res.status(429).json({ error: "تعداد تلاش‌ها زیاد است. ۱۰ دقیقه بعد دوباره امتحان کن." });

  const supplied = String(req.body && req.body.code || "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(ADMIN_CODE);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    record.count++;
    loginAttempts.set(ip, record);
    return res.status(401).json({ error: "کد لیدر اشتباه است." });
  }
  loginAttempts.delete(ip);
  // فقط یک نشست لیدر فعال می‌ماند؛ ورود جدید، نشست قبلی را می‌بندد.
  adminTokens.clear();
  const token = makeToken();
  adminTokens.set(token, true);
  res.json({ token });
});

app.post("/api/admin/logout", adminOnly, (req, res) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  adminTokens.delete(token);
  res.json({ ok: true });
});

app.get("/api/admin/summary", adminOnly, (req, res) => {
  const total = db.prepare("SELECT COUNT(*) AS n FROM attempts").get().n;
  const completed = db.prepare("SELECT COUNT(*) AS n FROM attempts WHERE completed_at IS NOT NULL").get().n;
  const average = db.prepare("SELECT ROUND(AVG(score),1) AS n FROM attempts WHERE completed_at IS NOT NULL").get().n || 0;
  const rows = db.prepare(`
    SELECT name, code, score, total, completed_at, created_at
    FROM attempts
    ORDER BY CASE WHEN completed_at IS NULL THEN 1 ELSE 0 END,
             score DESC, completed_at ASC
  `).all();
  res.json({ total, completed, inProgress: total - completed, average, participants: rows });
});

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.listen(PORT, () => console.log(`ARIA QUIZ server listening on ${PORT}`));
