import React, { useState, useEffect, useMemo } from "react";
import "./App.css";
import * as jalaali from "jalaali-js";

const subjects = [
  "ریاضی تجربی/حسابان",
  "فیزیک",
  "شیمی",
  "زیست‌شناسی",
  "هندسه و گسسته",
  "عربی",
  "دینی",
  "فارسی",
  "زبان انگلیسی",
  "فلسفه و منطق",
  "اقتصاد",
];

const dayLabels = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const persianMonths = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

const toISO = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const todayISO = () => {
  const now = new Date();
  const j = jalaali.toJalaali(now);
  return toISO(j.jy, j.jm, j.jd);
};

const readStorage = (key, fallback) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    return fallback;
  }
};

const getWeekStart = (isoDate) => {
  const [y, m, d] = isoDate.split("-").map(Number);
  const g = jalaali.toGregorian(y, m, d);
  const dateObj = new Date(g.gy, g.gm - 1, g.gd);
  const day = dateObj.getDay();
  const diffToSat = (day + 1) % 7;
  dateObj.setDate(dateObj.getDate() - diffToSat);
  const jStart = jalaali.toJalaali(dateObj.getFullYear(), dateObj.getMonth() + 1, dateObj.getDate());
  return toISO(jStart.jy, jStart.jm, jStart.jd);
};

export default function App() {
  const [activePage, setActivePage] = useState("داشبورد");
  const [sessions, setSessions] = useState(() => readStorage("studyspace-sessions", []));
  const [tasks, setTasks] = useState(() => readStorage("studyspace-tasks", [
    { id: "1", title: "مرور فصل اول فیزیک", subject: "فیزیک", date: todayISO(), kind: "task", done: false },
    { id: "2", title: "آزمون مبحثی ریاضی", subject: "ریاضی تجربی/حسابان", date: todayISO(), kind: "exam", done: false },
  ]));
  const [flashcards, setFlashcards] = useState(() => readStorage("studyspace-flashcards", [
    { id: "1", q: "فرمول محاسبه شتاب متوسط؟", a: "تغییرات سرعت تقسیم بر تغییرات زمان", box: 1, nextReview: todayISO() }
  ]));
  const [goalHours, setGoalHours] = useState(() => readStorage("studyspace-goal", 35));
  const [dark, setDark] = useState(() => readStorage("studyspace-dark", false));

  // تایمر پومودورو
  const [pomoTime, setPomoTime] = useState(25 * 60);
  const [pomoActive, setPomoActive] = useState(false);
  const [pomoMode, setPomoMode] = useState("study"); // study | rest
  const [zenMode, setZenMode] = useState(false);

  useEffect(() => {
    localStorage.setItem("studyspace-sessions", JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem("studyspace-tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("studyspace-flashcards", JSON.stringify(flashcards));
  }, [flashcards]);

  useEffect(() => {
    localStorage.setItem("studyspace-goal", JSON.stringify(goalHours));
  }, [goalHours]);

  useEffect(() => {
    localStorage.setItem("studyspace-dark", JSON.stringify(dark));
  }, [dark]);

  // منطق پومودورو تایمر
  useEffect(() => {
    let timer = null;
    if (pomoActive && pomoTime > 0) {
      timer = setInterval(() => setPomoTime((prev) => prev - 1), 1000);
    } else if (pomoTime === 0) {
      alert(pomoMode === "study" ? "زمان مطالعه تمام شد! استراحت کن." : "استراحت تمام شد! آماده‌ای؟");
      if (pomoMode === "study") {
        // ثبت خودکار ۲۵ دقیقه مطالعه
        setSessions(prev => [
          ...prev,
          { id: Date.now(), subject: "ریاضی تجربی/حسابان", minutes: 25, date: todayISO(), note: "پومودورو خودکار" }
        ]);
        setPomoMode("rest");
        setPomoTime(5 * 60);
      } else {
        setPomoMode("study");
        setPomoTime(25 * 60);
      }
      setPomoActive(false);
    }
    return () => clearInterval(timer);
  }, [pomoActive, pomoTime, pomoMode]);

  const today = todayISO();
  const weekStart = getWeekStart(today);
  const sumMin = (list) => list.reduce((acc, s) => acc + Number(s.minutes || 0), 0);
  const totalMinutes = sumMin(sessions);
  const completedTasks = tasks.filter(t => t.done).length;

  // محاسبه استریک (روزهای متوالی)
  const streak = useMemo(() => {
    const dates = [...new Set(sessions.map(s => s.date))].sort().reverse();
    if (dates.length === 0) return 0;
    let count = 0;
    let d = new Date();
    for (let i = 0; i < 30; i++) {
      const iso = toISO(jalaali.toJalaali(d).jy, jalaali.toJalaali(d).jm, jalaali.toJalaali(d).jd);
      if (dates.includes(iso)) {
        count++;
        d.setDate(d.getDate() - 1);
      } else if (i === 0) {
        d.setDate(d.getDate() - 1); // اگر امروز نخونده بود از دیروز حساب کن
      } else {
        break;
      }
    }
    return count;
  }, [sessions]);

  // گزارش PDF
  const exportPDFReport = () => {
    window.print();
  };

  return (
    <div className={`app-shell ${dark ? "dark" : ""} ${zenMode ? "zen-mode" : ""}`} dir="rtl">
      {!zenMode && (
        <>
          <header className="header">
            <div className="brand-wrap">
              <h1>فضای مطالعه هوشمند</h1>
              <span className="badge">نسخه پرو ۱۰/۱۰</span>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
              <button className="btn-secondary" onClick={() => setZenMode(true)}>🧘 حالت تمرکز (Zen)</button>
              <button className="btn-secondary" onClick={() => setDark(!dark)}>
                {dark ? "☀️ روشن" : "🌙 تیره"}
              </button>
            </div>
          </header>

          <nav className="continuous-tabs">
            {[
              { id: "داشبورد", label: "📊 داشبورد و آمار" },
              { id: "پومودورو", label: "⏱️ تایمر پومودورو" },
              { id: "فلش‌کارت", label: "🧠 جعبه لایتنر" },
              { id: "تکالیف", label: "📝 تسک‌ها و آزمون‌ها" },
              { id: "گزارش", label: "🖨️ خروجی گزارش" },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`c-tab ${activePage === tab.id ? "active" : ""}`}
                onClick={() => setActivePage(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </>
      )}

      {/* بخش ۱: داشبورد */}
      {activePage === "داشبورد" && !zenMode && (
        <div>
          <div className="stats-grid">
            <div className="glass-box stat-item">
              <div className="stat-icon">🔥</div>
              <div>
                <p className="stat-title">استریک پیوسته</p>
                <h3 className="stat-value">{streak} روز</h3>
              </div>
            </div>
            <div className="glass-box stat-item">
              <div className="stat-icon">⏳</div>
              <div>
                <p className="stat-title">کل زمان مطالعه</p>
                <h3 className="stat-value">{(totalMinutes / 60).toFixed(1)} ساعت</h3>
              </div>
            </div>
            <div className="glass-box stat-item">
              <div className="stat-icon">🎯</div>
              <div>
                <p className="stat-title">تسک‌های انجام‌شده</p>
                <h3 className="stat-value">{completedTasks} از {tasks.length}</h3>
              </div>
            </div>
          </div>

          <div className="glass-box" style={{ marginTop: "1.5rem" }}>
            <h3 style={{ marginTop: 0 }}>🏆 مدال‌ها و دستاوردهای شما</h3>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginTop: "1rem" }}>
              {streak >= 3 && <span className="badge-pill">🔥 استریک ۳ روزه آتشین</span>}
              {totalMinutes >= 300 && <span className="badge-pill">⭐ ۵ ساعت مطالعه طلایی</span>}
              {completedTasks >= 5 && <span className="badge-pill">🎯 تسک‌باز قهار</span>}
              {streak === 0 && <p style={{ color: "var(--text-muted)", margin: 0 }}>امروز مطالعه کن تا اولین مدالت رو بگیری!</p>}
            </div>
          </div>
        </div>
      )}

      {/* بخش ۲: تایمر پومودورو */}
      {(activePage === "پومودورو" || zenMode) && (
        <div className="glass-box pomodoro-card">
          {zenMode && (
            <button className="btn-secondary" onClick={() => setZenMode(false)} style={{ marginBottom: "1.5rem" }}>
              ✕ خروج از حالت تمرکز
            </button>
          )}
          <h2>{pomoMode === "study" ? "⏱️ زمان تمرکز عمیق" : "☕ وقت استراحت و ریلکسیشن"}</h2>
          <div className="pomodoro-display">
            {String(Math.floor(pomoTime / 60)).padStart(2, "0")}:{String(pomoTime % 60).padStart(2, "0")}
          </div>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", marginTop: "1.5rem" }}>
            <button className="btn-primary" onClick={() => setPomoActive(!pomoActive)}>
              {pomoActive ? "⏸️ توقف موقت" : "▶️ شروع تمرکز"}
            </button>
            <button className="btn-secondary" onClick={() => { setPomoActive(false); setPomoTime(pomoMode === "study" ? 25 * 60 : 5 * 60); }}>
              🔄 ریست
            </button>
          </div>
        </div>
      )}

      {/* بخش ۳: جعبه لایتنر / فلش‌کارت */}
      {activePage === "فلش‌کارت" && !zenMode && (
        <div className="glass-box">
          <h3>🧠 جعبه لایتنر و مرور هوشمند</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = e.target.q.value;
              const a = e.target.a.value;
              if (!q || !a) return;
              setFlashcards([...flashcards, { id: Date.now(), q, a, box: 1, nextReview: today }]);
              e.target.reset();
            }}
            style={{ display: "grid", gap: "1rem", marginTop: "1rem" }}
          >
            <input name="q" placeholder="پرسش یا نکته تست..." className="m-input" required />
            <input name="a" placeholder="پاسخ تشریحی..." className="m-input" required />
            <button type="submit" className="btn-primary">افزودن فلش‌کارت جدید</button>
          </form>

          <div style={{ marginTop: "1.5rem", display: "grid", gap: "1rem" }}>
            {flashcards.map((card) => (
              <div key={card.id} className="glass-box" style={{ margin: 0, padding: "1rem" }}>
                <strong>سوال: {card.q}</strong>
                <p style={{ margin: "0.5rem 0", color: "var(--text-muted)" }}>پاسخ: {card.a}</p>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="badge">جعبه لایتنر: {card.box}</span>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setFlashcards(flashcards.map(f => f.id === card.id ? { ...f, box: Math.min(5, f.box + 1) } : f));
                    }}
                  >
                    بلدم (ارتقا به خانه بعدی) ✅
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* بخش ۴: تسک‌ها */}
      {activePage === "تکالیف" && !zenMode && (
        <div className="glass-box">
          <h3>📝 فهرست تکالیف و برنامه‌ها</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const title = e.target.title.value;
              const subject = e.target.subject.value;
              if (!title) return;
              setTasks([...tasks, { id: Date.now(), title, subject, date: today, done: false }]);
              e.target.reset();
            }}
            style={{ display: "grid", gap: "1rem", marginTop: "1rem" }}
          >
            <input name="title" placeholder="عنوان تسک یا امتحان..." className="m-input" required />
            <select name="subject" className="m-select">
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button type="submit" className="btn-primary">ثبت تسک جدید</button>
          </form>

          <div style={{ marginTop: "1.5rem" }}>
            {tasks.map(t => (
              <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.8rem", borderBottom: "1px solid var(--panel-border)" }}>
                <span style={{ textDecoration: t.done ? "line-through" : "none" }}>{t.title} ({t.subject})</span>
                <button
                  className="btn-secondary"
                  onClick={() => setTasks(tasks.map(x => x.id === t.id ? { ...x, done: !x.done } : x))}
                >
                  {t.done ? "انجام شده ✅" : "انجام بده"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* بخش ۵: گزارش PDF */}
      {activePage === "گزارش" && !zenMode && (
        <div className="glass-box" style={{ textAlign: "center", padding: "2.5rem" }}>
          <h3>🖨️ خروجی گزارش و کارنامه عملکرد</h3>
          <p style={{ color: "var(--text-muted)" }}>می‌توانید گزارش کامل ساعات مطالعه و تسک‌های انجام‌شده را چاپ یا به صورت PDF ذخیره کنید.</p>
          <button className="btn-primary" onClick={exportPDFReport} style={{ marginTop: "1rem" }}>
            دریافت خروجی PDF / چاپ گزارش
          </button>
        </div>
      )}
    </div>
  );
}
