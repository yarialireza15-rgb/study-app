import { useEffect, useMemo, useState } from "react";
import "./App.css";
import * as jalaali from "jalaali-js";

const subjects = [
  "تعلیمات دینی",
  "عربی",
  "فارسی",
  "هندسه",
  "حسابان",
  "گسسته",
  "زبان انگلیسی",
  "فیزیک",
  "شیمی",
  "سلامت و بهداشت",
  "هویت اجتماعی",
];

const monthNames = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

const dayLabels = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

const faNum = new Intl.NumberFormat("fa-IR", { useGrouping: false });

/* ---------- توابع کمکی ---------- */

function toISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayISO() {
  return toISO(new Date());
}

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function getWeekStart(value) {
  const date = new Date(`${value}T12:00:00`);
  const daysSinceSaturday = (date.getDay() + 1) % 7;
  date.setDate(date.getDate() - daysSinceSaturday);
  date.setHours(12, 0, 0, 0);
  return date;
}

function formatDate(value) {
  if (!value) return "";
  return new Date(`${value}T12:00:00`).toLocaleDateString("fa-IR", {
    month: "short",
    day: "numeric",
  });
}

function daysUntil(value) {
  const diff = new Date(`${value}T12:00:00`) - new Date(`${todayISO()}T12:00:00`);
  return Math.round(diff / 86400000);
}

function jalaliToDate(jy, jm, jd) {
  const g = jalaali.toGregorian(jy, jm, jd);
  return new Date(g.gy, g.gm - 1, g.gd, 12);
}

function jalaliDay(isoDate) {
  return jalaali.toJalaali(new Date(`${isoDate}T12:00:00`)).jd;
}

function downloadFile(content, type, fileName) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const initialTasks = [
  { id: 1, title: "حل تمرین‌های حسابان", subject: "حسابان", done: false, date: todayISO(), kind: "task" },
  { id: 2, title: "مرور فصل اول شیمی", subject: "شیمی", done: false, date: todayISO(), kind: "task" },
  { id: 3, title: "مطالعه فیزیک", subject: "فیزیک", done: true, date: todayISO(), kind: "task" },
];

function useStored(key, fallback) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : fallback;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

/* ---------- انتخابگر تاریخ شمسی ---------- */

const pad = (n) => String(n).padStart(2, "0");

function JalaliDateInput({ value, onChange, label = "تاریخ" }) {
  const { jy, jm, jd } = jalaali.toJalaali(new Date(`${value}T12:00:00`));
  const nowYear = jalaali.toJalaali(new Date()).jy;
  const first = Math.min(nowYear - 2, jy);
  const last = Math.max(nowYear + 2, jy);
  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const days = Array.from({ length: jalaali.jalaaliMonthLength(jy, jm) }, (_, i) => i + 1);

  function update(y, m, d) {
    const safeDay = Math.min(d, jalaali.jalaaliMonthLength(y, m));
    const g = jalaali.toGregorian(y, m, safeDay);
    onChange(`${g.gy}-${pad(g.gm)}-${pad(g.gd)}`);
  }

  return (
    <div className="jdate" role="group" aria-label={label}>
      <select value={jd} aria-label="روز" onChange={(e) => update(jy, jm, Number(e.target.value))}>
        {days.map((d) => (
          <option key={d} value={d}>{faNum.format(d)}</option>
        ))}
      </select>
      <select value={jm} aria-label="ماه" onChange={(e) => update(jy, Number(e.target.value), jd)}>
        {monthNames.map((name, i) => (
          <option key={name} value={i + 1}>{name}</option>
        ))}
      </select>
      <select value={jy} aria-label="سال" onChange={(e) => update(Number(e.target.value), jm, jd)}>
        {years.map((y) => (
          <option key={y} value={y}>{faNum.format(y)}</option>
        ))}
      </select>
    </div>
  );
}

/* ---------- کامپوننت‌های UI جدید اضافه‌شده ---------- */

// 1. SwitchMode
function SwitchMode({ checked, onChange, width = 76, height = 38 }) {
  const knobSize = height - 8;
  return (
    <button
      type="button"
      className={`ui-switch-mode ${checked ? "is-dark" : ""}`}
      style={{ width, height }}
      onClick={onChange}
      aria-label={checked ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"}
    >
      <span className="ui-switch-icon sun">☀</span>
      <span className="ui-switch-icon moon">☾</span>
      <span
        className="ui-switch-knob"
        style={{
          width: knobSize,
          height: knobSize,
          transform: checked ? `translateX(-${width - knobSize - 8}px)` : "translateX(0)",
        }}
      >
        {checked ? "☾" : "☀"}
      </span>
    </button>
  );
}

// 2. CardSplittingAccordion
function CardSplittingAccordion() {
  const [openId, setOpenId] = useState(1);
  const items = [
    { id: 1, icon: "✦", title: "طراحی تعامل (Interaction Design)", content: "ایجاد رابط‌های کاربری جذاب با رفتارها و انیمیشن‌های حساب‌شده برای بهبود تمرکز." },
    { id: 2, icon: "▤", title: "اصول و الگوهای یادگیری", content: "راهنماهای بنیادین و روش‌های تکرارشونده که ثبات و بهره‌وری مطالعه را تضمین می‌کنند." },
    { id: 3, icon: "◈", title: "کاربردپذیری و دسترسی سریع", content: "طراحی محیطی ساده و قابل دسترس برای ثبت سریع تکالیف، نمره‌ها و برنامه‌ریزی روزانه." },
    { id: 4, icon: "➤", title: "آزمون و ارزیابی مستمر", content: "سنجش سریع یادگیری با ثبت آزمون‌ها و مرور اشتباهات برای تثبیت مطالب." },
    { id: 5, icon: "◷", title: "بهینه‌سازی زمان مطالعه", content: "تحلیل روند مطالعه هفتگی و اصلاح عادت‌های درسی در طول ترم." },
  ];

  return (
    <div className="ui-split-accordion">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className={`ui-split-card ${isOpen ? "open" : ""}`}>
            <button type="button" className="ui-split-header" onClick={() => setOpenId(isOpen ? null : item.id)}>
              <span className="ui-split-icon">{item.icon}</span>
              <span className="ui-split-title">{item.title}</span>
              <span className="ui-split-arrow">{isOpen ? "−" : "+"}</span>
            </button>
            {isOpen && <div className="ui-split-body">{item.content}</div>}
          </div>
        );
      })}
    </div>
  );
}

// 3. InlineAction
function InlineAction({ label = "تقویم و داده‌ها", icon = "▦", actionText = "همگام‌سازی" }) {
  const [status, setStatus] = useState("idle");

  const handleSync = async () => {
    if (status === "loading") return;
    setStatus("loading");
    await new Promise((r) => setTimeout(r, 1500));
    setStatus("done");
    setTimeout(() => setStatus("idle"), 2000);
  };

  return (
    <div className="ui-inline-action">
      <div className="ui-inline-info">
        <span className="ui-inline-icon">{icon}</span>
        <span>{label}</span>
      </div>
      <button type="button" className={`ui-inline-btn ${status}`} onClick={handleSync}>
        {status === "loading" ? "در حال همگام‌سازی..." : status === "done" ? "✓ همگام شد" : actionText}
      </button>
    </div>
  );
}

// 4. SaveToggle
function SaveToggle({ idleText = "ذخیره تنظیمات", savedText = "ذخیره شد" }) {
  const [state, setState] = useState("idle");

  const handleClick = () => {
    if (state !== "idle") return;
    setState("loading");
    setTimeout(() => {
      setState("saved");
      setTimeout(() => setState("idle"), 1500);
    }, 900);
  };

  return (
    <button type="button" className={`ui-save-toggle ${state}`} onClick={handleClick}>
      {state === "loading" && <span className="ui-spinner" />}
      {state === "saved" ? `✓ ${savedText}` : state === "loading" ? "در حال ذخیره..." : idleText}
    </button>
  );
}

// 5. ProfileCard
function ProfileCard({ totalMinutes, streak, completedTasks }) {
  return (
    <div className="ui-profile-card">
      <div className="ui-profile-top">
        <div className="ui-profile-avatar">S</div>
        <div>
          <strong>دانش‌آموز پرتلاش</strong>
          <small>studyspace.ir</small>
        </div>
        <span className="ui-heat-badge">🔥 {faNum.format(streak)} روز</span>
      </div>
      <div className="ui-profile-tags">
        <span>ریاضی فیزیک</span>
        <span>کنکور</span>
        <span>هدفمند</span>
      </div>
      <div className="ui-profile-stats">
        <div>
          <small>مطالعه کل</small>
          <strong>{faNum.format(Math.round(totalMinutes / 60))} ساعت</strong>
        </div>
        <div>
          <small>تکالیف انجام‌شده</small>
          <strong>{faNum.format(completedTasks)} مورد</strong>
        </div>
        <div>
          <small>وضعیت</small>
          <strong>فعال</strong>
        </div>
      </div>
    </div>
  );
}

// 6. SubscriptionCalendar (تقویم آزمون‌ها و رویدادهای ماهانه)
function SubscriptionCalendar() {
  const [monthIdx, setMonthIdx] = useState(8);
  const events = {
    2: { label: "آزمون حسابان", color: "#ef4444" },
    4: { label: "مرور شیمی", color: "#8b5cf6" },
    10: { label: "آزمون جامع", color: "#6366f1" },
    18: { label: "تحویل تمرین فیزیک", color: "#10b981" },
    25: { label: "آزمون هندسه", color: "#f59e0b" },
  };
  const days = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div className="ui-sub-calendar">
      <div className="ui-sub-cal-head">
        <strong>{monthNames[monthIdx]} ۱۴۰۵</strong>
        <div className="calendar-controls">
          <button type="button" onClick={() => setMonthIdx((p) => (p === 0 ? 11 : p - 1))}>›</button>
          <button type="button" onClick={() => setMonthIdx((p) => (p === 11 ? 0 : p + 1))}>‹</button>
        </div>
      </div>
      <div className="ui-sub-cal-grid">
        {days.map((d) => {
          const ev = events[d];
          return (
            <div key={d} className={`ui-sub-day ${ev ? "has-event" : ""}`} title={ev?.label || ""}>
              <span>{faNum.format(d)}</span>
              {ev && <i style={{ background: ev.color }} />}
            </div>
          );
        })}
      </div>
      <div className="ui-sub-cal-footer">
        <span>رویدادهای مهم این ماه: <strong>{faNum.format(Object.keys(events).length)} مورد</strong></span>
        <span>آمادگی: <strong>عالی</strong></span>
      </div>
    </div>
  );
}

// 7. MinimalCarousel
function MinimalCarousel() {
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const cards = [
    { id: "math", title: "حسابان و ریاضی", value: "۱۲.۵ ساعت", color: "#8b5cf6", icon: "✦" },
    { id: "phys", title: "فیزیک دوازدهم", value: "۹.۰ ساعت", color: "#1e1b4b", icon: "◈" },
    { id: "chem", title: "شیمی جامع", value: "۷.۵ ساعت", color: "#0284c7", icon: "☁" },
    { id: "geom", title: "هندسه و گسسته", value: "۶.۰ ساعت", color: "#2563eb", icon: "⚓" },
  ];
  const current = cards[index];

  const handleCopy = () => {
    navigator.clipboard?.writeText(`${current.title}: ${current.value}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="ui-carousel">
      <div className="ui-carousel-card" style={{ background: current.color }}>
        <div className="ui-carousel-top">
          <span className="ui-carousel-icon">{current.icon}</span>
          <span>کارت تمرکز درس</span>
        </div>
        <div className="ui-carousel-body">
          <small>{current.title}</small>
          <strong>{current.value}</strong>
        </div>
        <div className="ui-carousel-actions">
          <button type="button" onClick={handleCopy}>{copied ? "✓ کپی شد" : "کپی خلاصه"}</button>
          <button type="button" onClick={() => setIndex((i) => (i + 1) % cards.length)}>کارت بعدی ←</button>
        </div>
      </div>
      <div className="ui-carousel-dots">
        {cards.map((c, i) => (
          <button
            key={c.id}
            type="button"
            className={i === index ? "active" : ""}
            onClick={() => setIndex(i)}
            aria-label={c.title}
          />
        ))}
      </div>
    </div>
  );
}

// 8. InlineDisclosureMenu (Task Widget Disclosure)
function InlineDisclosureMenu() {
  const [open, setOpen] = useState(false);
  const [lastAction, setLastAction] = useState("");
  const items = [
    { icon: "✎", label: "ویرایش" },
    { icon: "❐", label: "تکرار" },
    { icon: "★", label: "برگزیده" },
    { icon: "↗", label: "اشتراک" },
  ];

  return (
    <div className="ui-disclosure-wrap">
      <div className="ui-disclosure-bar">
        <span>گزینه‌های سریع تکلیف</span>
        <button type="button" className="text-button" onClick={() => setOpen((v) => !v)}>
          {open ? "بستن ✕" : "عملیات •••"}
        </button>
      </div>
      {open && (
        <div className="ui-disclosure-menu">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setLastAction(item.label);
                setOpen(false);
              }}
            >
              <span>{item.icon}</span> {item.label}
            </button>
          ))}
          <button
            type="button"
            className="danger"
            onClick={() => {
              setLastAction("حذف");
              setOpen(false);
            }}
          >
            <span>✕</span> حذف
          </button>
        </div>
      )}
      {lastAction && <small className="ui-feedback-note">آخرین انتخاب: {lastAction}</small>}
    </div>
  );
}

// 9. FilterDisclosure
function FilterDisclosure() {
  const [selected, setSelected] = useState(["tasks", "events"]);
  const items = [
    { id: "tasks", label: "تکالیف", icon: "✓" },
    { id: "events", label: "رویدادها", icon: "▦" },
    { id: "reminders", label: "یادآورها", icon: "🔔" },
    { id: "appointments", label: "قرارها", icon: "📌" },
    { id: "meetings", label: "کلاس‌ها", icon: "👥" },
    { id: "celebrations", label: "موفقیت‌ها", icon: "✦" },
  ];

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="ui-filter-box">
      <div className="ui-filter-chips">
        {items.map((item) => {
          const active = selected.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`ui-filter-chip ${active ? "active" : ""}`}
              onClick={() => toggle(item.id)}
            >
              <span>{item.icon}</span> {item.label}
            </button>
          );
        })}
      </div>
      <small className="ui-feedback-note">{faNum.format(selected.length)} دسته‌بندی فعال است</small>
    </div>
  );
}

// 10. FloatingInput
function FloatingInput({ label, type = "text" }) {
  const [value, setValue] = useState("");
  return (
    <div className={`ui-floating-field ${value ? "has-value" : ""}`}>
      <input type={type} value={value} onChange={(e) => setValue(e.target.value)} placeholder=" " />
      <label>{label}</label>
    </div>
  );
}

// 11. PinItemComponent
function PinItemComponent() {
  const [items, setItems] = useState([
    { id: 1, name: "کتابخانه مرکزی", type: "فضای مطالعه", status: "باز تا ۲۱:۰۰", icon: "📚", pinned: true },
    { id: 2, name: "کافه مطالعه", type: "کافه", status: "باز تا ۲۳:۰۰", icon: "☕", pinned: false },
    { id: 3, name: "آزمون آزمایشی قلم‌چی", type: "آزمون", status: "جمعه ۸:۰۰", icon: "📝", pinned: false },
    { id: 4, name: "کلاس رفع اشکال فیزیک", type: "کلاس", status: "چهارشنبه ۱۶:۰۰", icon: "⚡", pinned: false },
  ]);

  const togglePin = (id) => {
    setItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    );
  };

  return (
    <div className="ui-pin-list">
      {items.map((item) => (
        <div key={item.id} className={`ui-pin-row ${item.pinned ? "pinned" : ""}`}>
          <span className="ui-pin-icon">{item.icon}</span>
          <div className="ui-pin-info">
            <strong>{item.name}</strong>
            <small>{item.type} · {item.status}</small>
          </div>
          <button type="button" className="row-action" onClick={() => togglePin(item.id)} title="سنجاق کردن">
            {item.pinned ? "📌" : "📍"}
          </button>
        </div>
      ))}
    </div>
  );
}

// 12. TreeMenu
function TreeNode({ node }) {
  const [open, setOpen] = useState(node.id === "foundation");
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className="ui-tree-node">
      <button type="button" className="ui-tree-btn" onClick={() => hasChildren && setOpen((o) => !o)}>
        <span className="ui-tree-caret">{hasChildren ? (open ? "▾" : "◂") : "•"}</span>
        <span>{node.label}</span>
      </button>
      {hasChildren && open && (
        <div className="ui-tree-children">
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} />
          ))}
        </div>
      )}
    </div>
  );
}

function TreeMenu() {
  const menu = [
    {
      id: "foundation",
      label: "سرفصل‌های پایه",
      children: [
        {
          id: "math-group",
          label: "ریاضیات",
          children: [
            { id: "calc", label: "حسابان" },
            { id: "geom", label: "هندسه" },
            { id: "disc", label: "گسسته" },
          ],
        },
        {
          id: "science-group",
          label: "علوم پایه",
          children: [
            { id: "phys", label: "فیزیک" },
            { id: "chem", label: "شیمی" },
          ],
        },
      ],
    },
    {
      id: "skills",
      label: "مهارت‌های مطالعه",
      children: [
        { id: "summary", label: "خلاصه‌نویسی" },
        { id: "leitner", label: "جعبه لایتنر" },
      ],
    },
  ];

  return (
    <div className="ui-tree-menu">
      {menu.map((node) => (
        <TreeNode key={node.id} node={node} />
      ))}
    </div>
  );
}

// 13. ContinuousPagination
function ContinuousPagination({ totalPages = 5, defaultPage = 2 }) {
  const [page, setPage] = useState(defaultPage);
  return (
    <div className="ui-pagination">
      <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>قبلی</button>
      <div className="ui-page-numbers">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
          <button
            key={num}
            type="button"
            className={page === num ? "active" : ""}
            onClick={() => setPage(num)}
          >
            {faNum.format(num)}
          </button>
        ))}
      </div>
      <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>بعدی</button>
    </div>
  );
}

// 14. ScheduleDate
function ScheduleDate() {
  const [start, setStart] = useState(todayISO());
  const [end, setEnd] = useState(todayISO());
  const [savedRange, setSavedRange] = useState("");

  return (
    <div className="ui-schedule-date">
      <div className="ui-schedule-row">
        <small>از تاریخ:</small>
        <JalaliDateInput value={start} onChange={setStart} label="تاریخ شروع" />
      </div>
      <div className="ui-schedule-row">
        <small>تا تاریخ:</small>
        <JalaliDateInput value={end} onChange={setEnd} label="تاریخ پایان" />
      </div>
      <div className="ui-schedule-actions">
        <button type="button" className="text-button" onClick={() => setSavedRange("")}>انصراف</button>
        <button
          type="button"
          className="primary-button"
          onClick={() => setSavedRange(`${formatDate(start)} تا ${formatDate(end)}`)}
        >
          اعمال بازه
        </button>
      </div>
      {savedRange && <small className="ui-feedback-note">بازه انتخاب‌شده: {savedRange}</small>}
    </div>
  );
}

// 15. KnobSlider
function KnobSlider({ min = 0, max = 99, defaultValue = 45 }) {
  const [value, setValue] = useState(defaultValue);
  const percent = ((value - min) / (max - min)) * 100;
  const angle = (percent / 100) * 270 - 135;

  return (
    <div className="ui-knob-wrap">
      <div
        className="ui-knob-dial"
        style={{
          background: `conic-gradient(#7770e9 ${percent * 3.6}deg, rgba(133, 131, 190, 0.16) 0deg)`,
        }}
      >
        <div className="ui-knob-inner">
          <span className="ui-knob-pointer" style={{ transform: `rotate(${angle}deg)` }} />
          <strong>{faNum.format(value)}</strong>
          <small>دقیقه تمرکز</small>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="ui-knob-range"
        aria-label="تنظیم زمان تمرکز"
      />
    </div>
  );
}

// 16. ContinuousTabs
function ContinuousTabs() {
  const [active, setActive] = useState("home");
  const tabs = [
    { id: "home", label: "خانه", desc: "نمای کلی وضعیت روزانه و آمار مطالعه" },
    { id: "design", label: "برنامه‌ریزی", desc: "چیدمان هوشمند درس‌ها و مرور هفتگی" },
    { id: "code", label: "تمرین", desc: "حل تست‌های زمان‌دار و ثبت اشکالات" },
    { id: "deploy", label: "آزمون", desc: "تحلیل کارنامه و بررسی روند پیشرفت" },
  ];
  const current = tabs.find((t) => t.id === active);

  return (
    <div className="ui-tabs-box">
      <div className="ui-tabs-bar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={active === tab.id ? "active" : ""}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <p className="ui-tab-content">{current?.desc}</p>
    </div>
  );
}

/* ---------- بخش تجمیعی ابزارها و ویجت‌های جدید ---------- */

function WidgetsShowcase({ totalMinutes, streak, completedTasks }) {
  return (
    <section className="widgets-section" id="widgets-panel">
      <div className="section-heading">
        <div>
          <h2>ابزارها و ویجت‌های تعاملی</h2>
          <p>مجموعه کامل کامپوننت‌های اضافه‌شده به فضای مطالعه تو</p>
        </div>
        <span className="soft-tag">✦ ۱۶ ویجت فعال</span>
      </div>

      <div className="widgets-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>تایمر چرخشی تمرکز</h2>
              <p>KnobSlider · تنظیم سریع زمان مطالعه</p>
            </div>
          </div>
          <KnobSlider defaultValue={45} min={5} max={90} />
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>کارت وضعیت دانش‌آموز</h2>
              <p>ProfileCard · خلاصه عملکرد کلی</p>
            </div>
          </div>
          <ProfileCard totalMinutes={totalMinutes} streak={streak} completedTasks={completedTasks} />
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>کارت‌های کشویی درس‌ها</h2>
              <p>MinimalCarousel · مرور سریع ساعت مطالعه</p>
            </div>
          </div>
          <MinimalCarousel />
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>تقویم رویدادهای ماهانه</h2>
              <p>SubscriptionCalendar · نمایش آزمون‌های پیش‌رو</p>
            </div>
          </div>
          <SubscriptionCalendar />
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>آکاردئون راهنمای مطالعه</h2>
              <p>CardSplittingAccordion · نکات کلیدی یادگیری</p>
            </div>
          </div>
          <CardSplittingAccordion />
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>مکان‌ها و برنامه‌های سنجاق‌شده</h2>
              <p>PinItemComponent · اولویت‌بندی موارد مهم</p>
            </div>
          </div>
          <PinItemComponent />
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>درختواره سرفصل‌های درسی</h2>
              <p>TreeMenu · ساختار سلسله‌مراتبی دروس</p>
            </div>
          </div>
          <TreeMenu />
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>انتخاب بازه زمانی مطالعه</h2>
              <p>ScheduleDate · تنظیم بازه مرور</p>
            </div>
          </div>
          <ScheduleDate />
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>تب‌های پیوسته و صفحه‌بندی</h2>
              <p>ContinuousTabs & Pagination</p>
            </div>
          </div>
          <ContinuousTabs />
          <div style={{ marginTop: 18 }}>
            <ContinuousPagination totalPages={5} defaultPage={2} />
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>فیلترها و منوی کشویی</h2>
              <p>FilterDisclosure & InlineDisclosureMenu</p>
            </div>
          </div>
          <FilterDisclosure />
          <div style={{ marginTop: 16 }}>
            <InlineDisclosureMenu />
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>ورودی‌های شناور و دکمه‌های وضعیت</h2>
              <p>FloatingInput, SaveToggle & InlineAction</p>
            </div>
          </div>
          <div className="ui-inputs-stack">
            <FloatingInput label="ایمیل دانش‌آموز" type="email" />
            <FloatingInput label="هدف مطالعاتی امروز" type="text" />
            <InlineAction label="تقویم و پشتیبان" actionText="همگام‌سازی" />
            <div className="ui-save-row">
              <SaveToggle idleText="ذخیره تغییرات" savedText="ذخیره شد" />
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

/* ---------- پنل نمره‌ها ---------- */

const faScore = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });
const outOf20 = (g) => (g.score / g.max) * 20;

function GradesPanel({ grades, setGrades, subjects }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [subject, setSubject] = useState(subjects[0]);
  const [title, setTitle] = useState("");
  const [score, setScore] = useState("");
  const [max, setMax] = useState("20");
  const [date, setDate] = useState(todayISO());

  const shown = grades
    .filter((g) => filter === "all" || g.subject === filter)
    .sort((a, b) => a.date.localeCompare(b.date));
  const average = shown.length
    ? shown.reduce((total, g) => total + outOf20(g), 0) / shown.length
    : 0;

  const subjectAverages = subjects
    .map((name) => {
      const list = grades.filter((g) => g.subject === name);
      return {
        name,
        count: list.length,
        avg: list.length ? list.reduce((t, g) => t + outOf20(g), 0) / list.length : 0,
      };
    })
    .filter((item) => item.count > 0)
    .sort((a, b) => b.avg - a.avg);

  const step = shown.length > 1 ? 280 / (shown.length - 1) : 0;
  const points = shown.map((g, i) => ({
    x: shown.length > 1 ? 290 - i * step : 150,
    y: 110 - (outOf20(g) / 20) * 100,
    g,
  }));

  function addGrade(event) {
    event.preventDefault();
    const s = Number(score);
    const m = Number(max);
    if (!Number.isFinite(s) || !Number.isFinite(m) || m <= 0 || s < 0 || s > m) return;
    setGrades((current) => [
      ...current,
      { id: `${Date.now()}-${Math.random()}`, subject, title: title.trim(), score: s, max: m, date },
    ]);
    setTitle("");
    setScore("");
    setOpen(false);
  }

  function deleteGrade(id) {
    if (window.confirm("این نمره حذف شود؟")) {
      setGrades((current) => current.filter((g) => g.id !== id));
    }
  }

  return (
    <article className="panel grades-panel">
      <div className="panel-heading">
        <div>
          <h2>نمره‌ها و آزمون‌ها</h2>
          <p>روند نمره‌هایت را ببین</p>
        </div>
        <button className="text-button" onClick={() => setOpen((v) => !v)}>＋ ثبت نمره</button>
      </div>

      {open && (
        <form className="feature-form" onSubmit={addGrade}>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="درس">
            {subjects.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان (مثلاً آزمون فصل ۲)"
            maxLength="60"
          />
          <input
            type="number"
            step="any"
            min="0"
            required
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder="نمره"
            aria-label="نمره"
          />
          <input
            type="number"
            min="1"
            required
            value={max}
            onChange={(e) => setMax(e.target.value)}
            placeholder="از"
            aria-label="نمره کامل"
          />
          <div className="feature-wide">
            <JalaliDateInput value={date} onChange={setDate} label="تاریخ آزمون" />
          </div>
          <button type="submit" className="primary-button feature-wide">ذخیره نمره</button>
        </form>
      )}

      {grades.length === 0 ? (
        <p className="empty-state">هنوز نمره‌ای ثبت نکردی. بعد از اولین آزمون، روند نمره‌هات اینجا دیده می‌شه.</p>
      ) : (
        <>
          <div className="feature-filter">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="فیلتر درس">
              <option value="all">همه درس‌ها</option>
              {subjects.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <span className="feature-average">
              میانگین: <strong>{shown.length ? faScore.format(average) : "—"}</strong> از ۲۰
            </span>
          </div>

          {points.length > 0 && (
            <svg className="grade-chart" viewBox="0 0 300 125" role="img" aria-label="نمودار روند نمره‌ها">
              <line x1="0" y1="110" x2="300" y2="110" className="chart-axis" />
              <line x1="0" y1="60" x2="300" y2="60" className="chart-axis dashed" />
              {points.length > 1 && (
                <polyline className="chart-line" points={points.map((p) => `${p.x},${p.y}`).join(" ")} />
              )}
              {points.map((p) => (
                <circle key={p.g.id} className="chart-dot" cx={p.x} cy={p.y} r="4">
                  <title>{`${p.g.subject}: ${faScore.format(p.g.score)} از ${faScore.format(p.g.max)}`}</title>
                </circle>
              ))}
            </svg>
          )}

          {filter === "all" && subjectAverages.length > 0 && (
            <div className="subject-breakdown">
              <h3>میانگین هر درس</h3>
              {subjectAverages.map((item) => (
                <div className="subject-row" key={item.name}>
                  <span>{item.name}</span>
                  <div className="subject-track">
                    <span style={{ width: `${(item.avg / 20) * 100}%` }} />
                  </div>
                  <strong>{faScore.format(item.avg)} از ۲۰</strong>
                </div>
              ))}
            </div>
          )}

          <div className="grade-list">
            {shown
              .slice()
              .reverse()
              .slice(0, 6)
              .map((g) => (
                <div className="grade-row" key={g.id}>
                  <div>
                    <strong>{g.title || g.subject}</strong>
                    <small>{g.subject} · {formatDate(g.date)}</small>
                  </div>
                  <span className="grade-score">{faScore.format(g.score)} / {faScore.format(g.max)}</span>
                  <button className="row-action danger" onClick={() => deleteGrade(g.id)} aria-label="حذف">✕</button>
                </div>
              ))}
          </div>
        </>
      )}
    </article>
  );
}

/* ---------- دفترچه اشتباه‌ها ---------- */

function MistakesPanel({ mistakes, setMistakes, subjects }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [onlyNew, setOnlyNew] = useState(false);
  const [subject, setSubject] = useState(subjects[0]);
  const [question, setQuestion] = useState("");
  const [solution, setSolution] = useState("");
  const [revealed, setRevealed] = useState({});

  const shown = mistakes
    .filter((m) => filter === "all" || m.subject === filter)
    .filter((m) => !onlyNew || !m.reviewed)
    .slice()
    .reverse();
  const notReviewed = mistakes.filter((m) => !m.reviewed).length;

  function addMistake(event) {
    event.preventDefault();
    if (!question.trim()) return;
    setMistakes((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random()}`,
        subject,
        question: question.trim(),
        solution: solution.trim(),
        reviewed: false,
      },
    ]);
    setQuestion("");
    setSolution("");
    setOpen(false);
  }

  function toggleReviewed(id) {
    setMistakes((current) =>
      current.map((m) => (m.id === id ? { ...m, reviewed: !m.reviewed } : m))
    );
  }

  function deleteMistake(id) {
    if (window.confirm("این مورد حذف شود؟")) {
      setMistakes((current) => current.filter((m) => m.id !== id));
    }
  }

  return (
    <article className="panel mistakes-panel">
      <div className="panel-heading">
        <div>
          <h2>دفترچه اشتباه‌ها</h2>
          <p>{notReviewed} مورد هنوز مرور نشده</p>
        </div>
        <button className="text-button" onClick={() => setOpen((v) => !v)}>＋ افزودن</button>
      </div>

      {open && (
        <form className="feature-form single" onSubmit={addMistake}>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="درس">
            {subjects.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <textarea
            required
            rows="3"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="سؤال یا مسئله‌ای که اشتباه زدی"
          />
          <textarea
            rows="3"
            value={solution}
            onChange={(e) => setSolution(e.target.value)}
            placeholder="راه‌حل یا نکته درست (اختیاری)"
          />
          <button type="submit" className="primary-button">ذخیره</button>
        </form>
      )}

      {mistakes.length === 0 ? (
        <p className="empty-state">هر سؤالی که غلط زدی را اینجا بنویس و قبل از امتحان مرورش کن.</p>
      ) : (
        <>
          <div className="feature-filter">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="فیلتر درس">
              <option value="all">همه درس‌ها</option>
              {subjects.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <label className="feature-check">
              <input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} />
              فقط مرورنشده‌ها
            </label>
          </div>

          <div className="mistake-list">
            {shown.length === 0 && <p className="empty-state">موردی برای نمایش نیست.</p>}
            {shown.map((m) => (
              <div className={`mistake-card ${m.reviewed ? "reviewed" : ""}`} key={m.id}>
                <span className="mistake-subject">{m.subject}</span>
                <p>{m.question}</p>
                {revealed[m.id] && (
                  <p className="mistake-solution">{m.solution || "راه‌حلی ثبت نشده."}</p>
                )}
                <div className="mistake-actions">
                  <button
                    className="text-button"
                    onClick={() => setRevealed((r) => ({ ...r, [m.id]: !r[m.id] }))}
                  >
                    {revealed[m.id] ? "پنهان کردن راه‌حل" : "نمایش راه‌حل"}
                  </button>
                  <button className="text-button" onClick={() => toggleReviewed(m.id)}>
                    {m.reviewed ? "↺ مرور نشده" : "✓ مرور شد"}
                  </button>
                  <button className="row-action danger" onClick={() => deleteMistake(m.id)} aria-label="حذف">✕</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </article>
  );
}

/* ---------- دستیار هوشمند ---------- */

function buildAdvice({ sessions, tasks, grades, mistakes, goalHours, today, weekDays, weeklyMinutes, todayMinutes, streak }) {
  const tips = [];

  const weekBySubject = {};
  sessions
    .filter((s) => s.date >= weekDays[0].date && s.date <= weekDays[6].date)
    .forEach((s) => {
      weekBySubject[s.subject] = (weekBySubject[s.subject] || 0) + Number(s.minutes || 0);
    });

  const gradeAvg = {};
  subjects.forEach((name) => {
    const list = grades.filter((g) => g.subject === name);
    if (list.length) gradeAvg[name] = list.reduce((t, g) => t + outOf20(g), 0) / list.length;
  });

  const unreviewed = {};
  mistakes
    .filter((m) => !m.reviewed)
    .forEach((m) => {
      unreviewed[m.subject] = (unreviewed[m.subject] || 0) + 1;
    });

  const exams = tasks
    .filter((t) => t.kind === "exam" && !t.done && daysUntil(t.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const overdue = tasks.filter((t) => !t.done && t.date < today);

  const todayIndex = Math.max(0, weekDays.findIndex((d) => d.date === today));
  const daysLeft = 7 - todayIndex;
  const remaining = goalHours * 60 - weeklyMinutes;
  const perDay = remaining > 0 ? Math.ceil(remaining / daysLeft) : 0;

  if (exams.length) {
    const exam = exams[0];
    const left = daysUntil(exam.date);
    const when = left === 0 ? "امروز" : `${faNum.format(left)} روز دیگر`;
    tips.push({
      tone: left <= 3 ? "warn" : "info",
      icon: "☷",
      text: `امتحان «${exam.title}» (${exam.subject}) ${when} است.${left <= 3 ? " امروز را به مرور سریع اختصاص بده." : ""}`,
    });
  }

  if (remaining <= 0) {
    tips.push({ tone: "good", icon: "✓", text: "هدف مطالعه این هفته را کامل کردی. عالی بود!" });
  } else {
    tips.push({
      tone: "info",
      icon: "◷",
      text: `برای رسیدن به هدف هفتگی، تا آخر هفته روزی حدود ${faNum.format(perDay)} دقیقه مطالعه لازم داری.`,
    });
  }

  if (todayMinutes === 0) {
    tips.push({
      tone: "warn",
      icon: "◷",
      text: streak > 0
        ? `امروز هنوز مطالعه ثبت نکرده‌ای و استریک ${faNum.format(streak)} روزه‌ات در خطر است.`
        : "امروز هنوز مطالعه‌ای ثبت نکرده‌ای. حتی ۲۰ دقیقه هم شروع خوبی است.",
    });
  } else if (streak >= 3) {
    tips.push({ tone: "good", icon: "✦", text: `${faNum.format(streak)} روز پشت‌سرهم مطالعه کرده‌ای. همین روند را نگه دار.` });
  }

  const weak = Object.entries(gradeAvg).filter(([, avg]) => avg < 14).sort((x, y) => x[1] - y[1])[0];
  if (weak) {
    tips.push({
      tone: "warn",
      icon: "▥",
      text: `میانگین نمره ${weak[0]} ${faScore.format(weak[1])} از ۲۰ است. این درس به وقت بیشتری نیاز دارد.`,
    });
  }

  const topMistake = Object.entries(unreviewed).sort((x, y) => y[1] - x[1])[0];
  if (topMistake) {
    tips.push({
      tone: "info",
      icon: "✳",
      text: `${faNum.format(topMistake[1])} اشتباه مرورنشده در ${topMistake[0]} داری. در دفترچه اشتباه‌ها مرورشان کن.`,
    });
  }

  if (overdue.length) {
    tips.push({ tone: "warn", icon: "☷", text: `${faNum.format(overdue.length)} تکلیف یا امتحان تاریخ‌گذشته هنوز انجام نشده است.` });
  }

  if (weeklyMinutes > 0) {
    const missed = subjects.filter((name) => !weekBySubject[name]);
    if (missed.length) {
      tips.push({
        tone: "info",
        icon: "▦",
        text: `این هفته هنوز سراغ ${missed.slice(0, 3).join("، ")}${missed.length > 3 ? " و چند درس دیگر" : ""} نرفته‌ای.`,
      });
    }
  }

  if (tips.length === 0) {
    tips.push({ tone: "info", icon: "✦", text: "با ثبت مطالعه، نمره و امتحان، پیشنهادهای بهتری می‌دهم." });
  }

  const scores = {};
  const add = (name, points, reason) => {
    if (!scores[name]) scores[name] = { score: 0, reasons: [] };
    scores[name].score += points;
    if (!scores[name].reasons.includes(reason)) scores[name].reasons.push(reason);
  };

  exams
    .filter((e) => daysUntil(e.date) <= 14)
    .forEach((e) => add(e.subject, 60 - daysUntil(e.date) * 2, "امتحان نزدیک"));
  Object.entries(gradeAvg).forEach(([name, avg]) => {
    if (avg < 14) add(name, (14 - avg) * 4, "نمره پایین");
  });
  Object.entries(unreviewed).forEach(([name, count]) => add(name, Math.min(count, 5) * 3, "اشتباه مرورنشده"));
  tasks
    .filter((t) => !t.done && t.kind !== "exam" && t.date <= today)
    .forEach((t) => add(t.subject, 12, "تکلیف باقی‌مانده"));
  subjects.forEach((name) => {
    if (scores[name] && !weekBySubject[name]) add(name, 8, "این هفته کم خوانده‌ای");
  });

  if (Object.keys(scores).length === 0) {
    subjects
      .slice()
      .sort((x, y) => (weekBySubject[x] || 0) - (weekBySubject[y] || 0))
      .slice(0, 3)
      .forEach((name) => add(name, 1, "کم‌مطالعه‌ترین درس این هفته"));
  }

  const top = Object.entries(scores).sort((x, y) => y[1].score - x[1].score).slice(0, 3);
  const target = Math.min(180, Math.max(45, Math.ceil((perDay || 60) / 15) * 15));
  const weights = top.length === 1 ? [1] : top.length === 2 ? [0.6, 0.4] : [0.5, 0.3, 0.2];
  const plan = top.map(([name, info], i) => ({
    subject: name,
    reasons: info.reasons,
    minutes: Math.max(15, Math.round((target * weights[i]) / 5) * 5),
  }));

  return { tips: tips.slice(0, 6), plan };
}

function AssistantPanel({ advice, onPlan }) {
  return (
    <section className="panel assistant-panel" id="assistant-panel">
      <div className="panel-heading">
        <div>
          <h2>دستیار هوشمند</h2>
          <p>پیشنهادها بر اساس مطالعه، نمره‌ها و امتحان‌های ثبت‌شده‌ات</p>
        </div>
        <span className="soft-tag">✳ تحلیل خودکار</span>
      </div>

      <div className="assistant-grid">
        <div>
          <h3 className="assistant-title">نکته‌های امروز</h3>
          <ul className="assistant-tips">
            {advice.tips.map((tip, i) => (
              <li className={`assistant-tip tone-${tip.tone}`} key={i}>
                <span className="tip-icon">{tip.icon}</span>
                <span>{tip.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="assistant-title">برنامه پیشنهادی امروز</h3>
          <div className="assistant-plan">
            {advice.plan.map((item) => (
              <div className="plan-row" key={item.subject}>
                <div>
                  <strong>{item.subject}</strong>
                  <small>{item.reasons.join(" · ")}</small>
                </div>
                <span className="plan-minutes">{faNum.format(item.minutes)} دقیقه</span>
                <button className="text-button" onClick={() => onPlan(item.subject, item.minutes)}>
                  ثبت
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- برنامه‌ریز درسی ---------- */

const defaultTimetable = Array.from({ length: 7 }, (_, i) => ({
  minutes: i >= 5 ? 180 : 120,
  subjects: [],
}));

function dayIndexOf(iso) {
  return (new Date(`${iso}T12:00:00`).getDay() + 1) % 7;
}

function addDays(iso, count) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + count);
  return toISO(date);
}

function daysBetween(fromISO, toISOValue) {
  return Math.round((new Date(`${toISOValue}T12:00:00`) - new Date(`${fromISO}T12:00:00`)) / 86400000);
}

function buildSchedule({ timetable, tasks, grades, today }) {
  const exams = tasks.filter((t) => t.kind === "exam" && !t.done && t.date >= today);
  const lastExam = exams.reduce((max, e) => (e.date > max ? e.date : max), today);
  const span = Math.min(21, Math.max(7, daysBetween(today, lastExam) + 1));

  const weakBonus = {};
  subjects.forEach((name) => {
    const list = grades.filter((g) => g.subject === name);
    if (!list.length) return;
    const avg = list.reduce((t, g) => t + outOf20(g), 0) / list.length;
    if (avg < 14) weakBonus[name] = (14 - avg) / 2;
  });

  const assigned = {};
  const days = [];

  for (let i = 0; i < span; i++) {
    const date = addDays(today, i);
    const config = timetable[dayIndexOf(date)] || { minutes: 0, subjects: [] };
    const blockCount = Math.min(8, Math.floor((Number(config.minutes) || 0) / 30));
    const examToday = new Set(exams.filter((e) => e.date === date).map((e) => e.subject));

    const info = {};
    subjects.forEach((name) => {
      if (examToday.has(name)) return;
      let weight = 1;
      let reason = "مرور عمومی";
      const nearest = exams
        .filter((e) => e.subject === name && e.date > date)
        .map((e) => daysBetween(date, e.date))
        .sort((x, y) => x - y)[0];
      if (nearest !== undefined) {
        weight += nearest <= 1 ? 12 : nearest <= 3 ? 8 : nearest <= 7 ? 5 : nearest <= 14 ? 2.5 : 1;
        reason = nearest === 1 ? "امتحان فردا" : `امتحان ${faNum.format(nearest)} روز دیگر`;
      } else if (weakBonus[name]) {
        reason = "تقویت نمره";
      } else if (config.subjects.includes(name)) {
        reason = "مرور درس امروز مدرسه";
      }
      weight += weakBonus[name] ? weakBonus[name] * 0.5 : 0;
      if (config.subjects.includes(name)) weight += 1.5;
      info[name] = { weight, reason };
    });

    const dayMinutes = {};
    for (let b = 0; b < blockCount; b++) {
      let best = null;
      let bestScore = -1;
      Object.keys(info).forEach((name) => {
        if ((dayMinutes[name] || 0) >= 90) return;
        const score = info[name].weight / (1 + (assigned[name] || 0) / 90);
        if (score > bestScore) {
          bestScore = score;
          best = name;
        }
      });
      if (!best) break;
      dayMinutes[best] = (dayMinutes[best] || 0) + 30;
      assigned[best] = (assigned[best] || 0) + 30;
    }

    days.push({
      date,
      available: Number(config.minutes) || 0,
      schoolSubjects: config.subjects,
      blocks: Object.entries(dayMinutes)
        .sort((x, y) => y[1] - x[1])
        .map(([name, minutes]) => ({ subject: name, minutes, reason: info[name].reason })),
    });
  }

  const examInfo = exams
    .slice()
    .sort((x, y) => x.date.localeCompare(y.date))
    .map((exam) => ({
      exam,
      planned: days
        .filter((d) => d.date < exam.date)
        .reduce((t, d) => t + d.blocks.filter((b) => b.subject === exam.subject).reduce((s, b) => s + b.minutes, 0), 0),
    }));

  const coverage = subjects.map((name) => ({ name, minutes: assigned[name] || 0 }));
  return { days, examInfo, coverage };
}

function PlannerPanel({ timetable, setTimetable, tasks, setTasks, grades, today, onPlan }) {
  const [setup, setSetup] = useState(false);
  const [showExamForm, setShowExamForm] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [examSubject, setExamSubject] = useState(subjects[0]);
  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState(today);

  const schedule = buildSchedule({ timetable, tasks, grades, today });
  const uncovered = schedule.coverage.filter((c) => c.minutes === 0);
  const maxCoverage = Math.max(...schedule.coverage.map((c) => c.minutes), 1);
  const visibleDays = showAll ? schedule.days : schedule.days.slice(0, 7);

  function updateDay(index, patch) {
    setTimetable((current) => current.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  }

  function toggleSchoolSubject(index, name) {
    const current = timetable[index].subjects;
    updateDay(index, {
      subjects: current.includes(name) ? current.filter((s) => s !== name) : [...current, name],
    });
  }

  function addExam(event) {
    event.preventDefault();
    setTasks((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random()}`,
        title: examTitle.trim() || `امتحان ${examSubject}`,
        subject: examSubject,
        date: examDate,
        kind: "exam",
        done: false,
      },
    ]);
    setExamTitle("");
    setShowExamForm(false);
  }

  function removeExam(id) {
    if (window.confirm("این امتحان حذف شود؟")) {
      setTasks((current) => current.filter((t) => t.id !== id));
    }
  }

  return (
    <section className="panel planner-panel" id="planner-panel">
      <div className="panel-heading">
        <div>
          <h2>برنامه‌ریز درسی</h2>
          <p>برنامه مدرسه و امتحان‌هایت را بده تا برنامه مطالعه همه درس‌ها را بچینم</p>
        </div>
        <button className="text-button" onClick={() => setSetup((v) => !v)}>
          {setup ? "بستن تنظیمات" : "⚙ برنامه مدرسه"}
        </button>
      </div>

      {setup && (
        <div className="planner-section">
          <h3 className="assistant-title">برنامه هفتگی مدرسه و زمان مطالعه</h3>
          <p className="planner-hint">
            برای هر روز بنویس چند دقیقه می‌توانی مطالعه کنی (۰ یعنی روز استراحت) و آن روز کدام درس‌ها را در مدرسه داری.
          </p>
          {timetable.map((day, index) => (
            <div className="tt-day" key={dayLabels[index]}>
              <div className="tt-head">
                <strong>{dayLabels[index]}</strong>
                <label>
                  <input
                    type="number"
                    min="0"
                    max="600"
                    step="15"
                    value={day.minutes}
                    onChange={(e) => updateDay(index, { minutes: e.target.value })}
                    aria-label={`زمان مطالعه ${dayLabels[index]}`}
                  />
                  <span>دقیقه مطالعه</span>
                </label>
              </div>
              <div className="chips">
                {subjects.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={`chip ${day.subjects.includes(name) ? "on" : ""}`}
                    onClick={() => toggleSchoolSubject(index, name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="planner-section">
        <div className="planner-row-head">
          <h3 className="assistant-title">امتحان‌های مدرسه</h3>
          <button className="text-button" onClick={() => setShowExamForm((v) => !v)}>＋ افزودن امتحان</button>
        </div>

        {showExamForm && (
          <form className="feature-form" onSubmit={addExam}>
            <select value={examSubject} onChange={(e) => setExamSubject(e.target.value)} aria-label="درس">
              {subjects.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <input
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="عنوان (اختیاری، مثلاً میان‌ترم)"
              maxLength="60"
            />
            <div className="feature-wide">
              <JalaliDateInput value={examDate} onChange={setExamDate} label="تاریخ امتحان" />
            </div>
            <button type="submit" className="primary-button feature-wide">ثبت امتحان</button>
          </form>
        )}

        {schedule.examInfo.length === 0 ? (
          <p className="empty-state">هنوز امتحانی ثبت نکرده‌ای. با افزودن امتحان، برنامه به تاریخ آن‌ها حساس می‌شود.</p>
        ) : (
          <div className="exam-list">
            {schedule.examInfo.map(({ exam, planned }) => (
              <div className="exam-row" key={exam.id}>
                <div>
                  <strong>{exam.title}</strong>
                  <small>
                    {exam.subject} · {formatDate(exam.date)} · {daysUntil(exam.date) === 0 ? "امروز" : `${faNum.format(daysUntil(exam.date))} روز مانده`}
                  </small>
                </div>
                <span className="plan-minutes">{faNum.format(planned)} دقیقه برنامه</span>
                <button className="row-action danger" onClick={() => removeExam(exam.id)} aria-label="حذف">✕</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="planner-section">
        <h3 className="assistant-title">برنامه مطالعه پیشنهادی</h3>
        {uncovered.length > 0 && (
          <p className="planner-warning">
            با زمان فعلی این درس‌ها در برنامه جا نشدند: {uncovered.map((c) => c.name).join("، ")}. زمان مطالعه روزها را بیشتر کن.
          </p>
        )}
        <div className="plan-days">
          {visibleDays.map((day, i) => (
            <div className={`day-card ${i === 0 ? "today" : ""}`} key={day.date}>
              <div className="day-head">
                <strong>
                  {dayLabels[dayIndexOf(day.date)]} {formatDate(day.date)}
                </strong>
                {i === 0 && <span className="today-badge">امروز</span>}
              </div>
              {day.schoolSubjects.length > 0 && (
                <small className="day-school">در مدرسه: {day.schoolSubjects.join("، ")}</small>
              )}
              {day.blocks.length === 0 ? (
                <p className="day-rest">روز استراحت</p>
              ) : (
                day.blocks.map((block) => (
                  <div className="block-row" key={block.subject}>
                    <div>
                      <strong>{block.subject}</strong>
                      <small>{block.reason}</small>
                    </div>
                    <span className="plan-minutes">{faNum.format(block.minutes)} د</span>
                    {i === 0 && (
                      <button className="text-button" onClick={() => onPlan(block.subject, block.minutes)}>ثبت</button>
                    )}
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
        {schedule.days.length > 7 && (
          <button className="text-button planner-more" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "نمایش ۷ روز اول" : `نمایش همه ${faNum.format(schedule.days.length)} روز`}
          </button>
        )}

        <details className="planner-details">
          <summary>پوشش همه درس‌ها در این برنامه</summary>
          {schedule.coverage.map((item) => (
            <div className="subject-row" key={item.name}>
              <span>{item.name}</span>
              <div className="subject-track">
                <span style={{ width: `${(item.minutes / maxCoverage) * 100}%` }} />
              </div>
              <strong>{faNum.format(item.minutes)} دقیقه</strong>
            </div>
          ))}
        </details>
      </div>
    </section>
  );
}

/* ---------- برنامه اصلی ---------- */

function App() {
  const [activePage, setActivePage] = useState("خانه");
  const [sessions, setSessions] = useState(() => readStorage("studyspace-sessions", []));
  const [tasks, setTasks] = useState(() => readStorage("studyspace-tasks", initialTasks));
  const [goalHours, setGoalHours] = useState(() => readStorage("studyspace-goal", 10));
  const [dark, setDark] = useState(() => readStorage("studyspace-dark", false));
  const [grades, setGrades] = useStored("studyspace-grades", []);
  const [mistakes, setMistakes] = useStored("studyspace-mistakes", []);
  const [timetable, setTimetable] = useStored("studyspace-timetable", defaultTimetable);

  const [showStudyForm, setShowStudyForm] = useState(false);
  const [studySubject, setStudySubject] = useState("حسابان");
  const [studyMinutes, setStudyMinutes] = useState("45");
  const [studyDate, setStudyDate] = useState(todayISO());
  const [studyNote, setStudyNote] = useState("");

  const [showTaskForm, setShowTaskForm] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [taskDate, setTaskDate] = useState(todayISO());
  const [taskSubject, setTaskSubject] = useState("حسابان");
  const [taskKind, setTaskKind] = useState("task");

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const { jy, jm } = jalaali.toJalaali(new Date());
    return { jy, jm };
  });
  const [selectedDate, setSelectedDate] = useState(todayISO());

  useEffect(() => {
    localStorage.setItem("studyspace-sessions", JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem("studyspace-tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("studyspace-goal", JSON.stringify(goalHours));
  }, [goalHours]);

  useEffect(() => {
    localStorage.setItem("studyspace-dark", JSON.stringify(dark));
  }, [dark]);

  const today = todayISO();

  const weekStart = getWeekStart(today);
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    return { date: toISO(date), label: dayLabels[index] };
  });

  const weeklySessions = sessions.filter(
    (s) => s.date >= weekDays[0].date && s.date <= weekDays[6].date
  );
  const sumMinutes = (list) => list.reduce((t, s) => t + Number(s.minutes || 0), 0);
  const weeklyMinutes = sumMinutes(weeklySessions);
  const totalAllMinutes = sumMinutes(sessions);

  const dailyTotals = weekDays.map((day) => ({
    ...day,
    minutes: sumMinutes(weeklySessions.filter((s) => s.date === day.date)),
  }));
  const maxDailyMinutes = Math.max(...dailyTotals.map((d) => d.minutes), 60);

  const subjectTotals = subjects
    .map((subject) => ({
      subject,
      minutes: sumMinutes(weeklySessions.filter((s) => s.subject === subject)),
    }))
    .filter((item) => item.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);

  const goalMinutes = goalHours * 60;
  const goalPercent = Math.min(100, Math.round((weeklyMinutes / goalMinutes) * 100));

  const todaySessions = sessions.filter((s) => s.date === today);
  const todayMinutes = sumMinutes(todaySessions);
  const pendingTasks = tasks.filter((t) => !t.done);
  const completedTasks = tasks.filter((t) => t.done).length;
  const progress = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const studyDates = new Set(sessions.map((s) => s.date));
  let streak = 0;
  const cursor = new Date(`${today}T12:00:00`);
  if (!studyDates.has(toISO(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (studyDates.has(toISO(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const nextExam = tasks
    .filter((t) => t.kind === "exam" && !t.done && daysUntil(t.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const advice = buildAdvice({
    sessions, tasks, grades, mistakes, goalHours, today,
    weekDays, weeklyMinutes, todayMinutes, streak,
  });

  function startPlanned(subject, minutes) {
    setStudySubject(subject);
    setStudyMinutes(String(minutes));
    setStudyDate(today);
    setShowStudyForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const monthCells = useMemo(() => {
    const { jy, jm } = calendarMonth;
    const offset = (jalaliToDate(jy, jm, 1).getDay() + 1) % 7;
    const count = jalaali.jalaaliMonthLength(jy, jm);
    return [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: count }, (_, i) => toISO(jalaliToDate(jy, jm, i + 1))),
    ];
  }, [calendarMonth]);

  const monthTitle = `${monthNames[calendarMonth.jm - 1]} ${faNum.format(calendarMonth.jy)}`;

  function changeMonth(amount) {
    setCalendarMonth(({ jy, jm }) => {
      let month = jm + amount;
      let year = jy;
      if (month > 12) { month = 1; year += 1; }
      if (month < 1) { month = 12; year -= 1; }
      return { jy: year, jm: month };
    });
  }

  const selectedDaySessions = sessions.filter((s) => s.date === selectedDate);
  const selectedDayTasks = tasks.filter((t) => t.date === selectedDate && !t.done);

  function addStudy(event) {
    event.preventDefault();
    const minutes = Number(studyMinutes);
    if (!studyDate || !Number.isFinite(minutes) || minutes < 1 || minutes > 1440) return;

    setSessions((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random()}`,
        subject: studySubject,
        minutes,
        date: studyDate,
        note: studyNote.trim(),
      },
    ]);
    setSelectedDate(studyDate);
    setStudyNote("");
    setShowStudyForm(false);
  }

  function deleteSession(id) {
    if (window.confirm("این جلسه مطالعه حذف شود؟")) {
      setSessions((current) => current.filter((s) => s.id !== id));
    }
  }

  function editSession(session) {
    const value = window.prompt("مدت مطالعه جدید (دقیقه):", session.minutes);
    if (value === null) return;
    const minutes = Number(value);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) return;
    setSessions((current) =>
      current.map((s) => (s.id === session.id ? { ...s, minutes } : s))
    );
  }

  function addTask(event) {
    event.preventDefault();
    if (!newTask.trim()) return;
    setTasks((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random()}`,
        title: newTask.trim(),
        subject: taskSubject,
        date: taskDate,
        kind: taskKind,
        done: false,
      },
    ]);
    setNewTask("");
    setShowTaskForm(false);
  }

  function toggleTask(id) {
    setTasks((current) =>
      current.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  function deleteTask(id) {
    if (window.confirm("این مورد حذف شود؟")) {
      setTasks((current) => current.filter((t) => t.id !== id));
    }
  }

  function editTask(task) {
    const value = window.prompt("عنوان جدید:", task.title);
    if (value === null || !value.trim()) return;
    setTasks((current) =>
      current.map((t) => (t.id === task.id ? { ...t, title: value.trim() } : t))
    );
  }

  function changeGoal() {
    const value = window.prompt("هدف مطالعه هفتگی چند ساعت باشد؟", goalHours);
    if (value === null) return;
    const hours = Number(value);
    if (Number.isFinite(hours) && hours >= 1 && hours <= 100) setGoalHours(hours);
  }

  function downloadWeeklyReport() {
    const rows = [
      ["تاریخ", "روز", "درس", "مدت مطالعه (دقیقه)", "توضیحات"],
      ...weeklySessions.map((s) => [
        s.date,
        weekDays.find((d) => d.date === s.date)?.label || "",
        s.subject,
        s.minutes,
        s.note || "",
      ]),
      [],
      ["مجموع مطالعه هفته (دقیقه)", weeklyMinutes],
      ["مجموع مطالعه هفته (ساعت)", (weeklyMinutes / 60).toFixed(2)],
    ];
    const csv =
      "\uFEFF" +
      rows
        .map((row) => row.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\r\n");
    downloadFile(csv, "text/csv;charset=utf-8;", `StudySpace-week-${weekDays[0].date}.csv`);
  }

  function exportBackup() {
    const data = JSON.stringify({ sessions, tasks, goalHours, grades, mistakes, timetable }, null, 2);
    downloadFile(data, "application/json", `StudySpace-backup-${today}.json`);
  }

  function importBackup(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.sessions) || !Array.isArray(data.tasks)) {
          throw new Error("bad file");
        }
        if (!window.confirm("اطلاعات فعلی با فایل پشتیبان جایگزین شود؟")) return;
        setSessions(data.sessions);
        setTasks(data.tasks);
        if (Number(data.goalHours) > 0) setGoalHours(Number(data.goalHours));
        if (Array.isArray(data.grades)) setGrades(data.grades);
        if (Array.isArray(data.mistakes)) setMistakes(data.mistakes);
        if (Array.isArray(data.timetable) && data.timetable.length === 7) setTimetable(data.timetable);
      } catch {
        window.alert("این فایل پشتیبان معتبر نیست.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className={`app-shell ${dark ? "dark" : ""}`} dir="rtl">
      <aside className="sidebar">
        <a className="brand" href="#home" onClick={() => setActivePage("خانه")}>
          <span className="brand-mark">S</span>
          <span>
            <strong>StudySpace</strong>
            <small>فضای رشد تو</small>
          </span>
        </a>

        <div className="sidebar-label">فضای مطالعه</div>
        <nav className="navigation">
          {[
            ["⌂", "خانه"],
            ["▦", "برنامه‌ریز درسی"],
            ["◷", "ثبت مطالعه"],
            ["☷", "تکالیف و امتحانات"],
            ["▥", "آمار پیشرفت"],
            ["✳", "دستیار هوشمند"],
            ["❖", "ابزارها و ویجت‌ها"],
          ].map(([icon, label]) => (
            <button
              key={label}
              className={`nav-item ${activePage === label ? "active" : ""}`}
              onClick={() => {
                setActivePage(label);
                if (label === "ثبت مطالعه") setShowStudyForm(true);
                if (label === "تکالیف و امتحانات") setShowTaskForm(true);
                if (label === "برنامه‌ریز درسی") {
                  document.getElementById("planner-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }
                if (label === "دستیار هوشمند") {
                  document.getElementById("assistant-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }
                if (label === "ابزارها و ویجت‌ها") {
                  document.getElementById("widgets-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
            >
              <span className="nav-icon">{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="mini-goal">
            <span className="goal-sparkle">✦</span>
            <strong>قدم‌های کوچک، نتیجه‌های بزرگ</strong>
            <p>هر روز کمی بهتر از دیروز باش.</p>
            <div className="goal-track">
              <span style={{ width: `${progress}%` }} />
            </div>
            <small>{progress}% از تکالیف ثبت‌شده انجام شده</small>
          </div>
          <div className="profile">
            <div className="avatar">S</div>
            <div>
              <strong>دانش‌آموز</strong>
              <small>به مسیرت ادامه بده</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">StudySpace <span>/</span> {activePage}</div>
            <p className="topbar-subtitle">فضای شخصی برای یادگیری بهتر</p>
          </div>
          <div className="topbar-actions">
            <SwitchMode checked={dark} onChange={() => setDark((value) => !value)} />
            <button
              className="icon-button"
              aria-label="رفتن به تقویم"
              onClick={() =>
                document.getElementById("calendar-panel")?.scrollIntoView({
                  behavior: "smooth",
                  block: "center",
                })
              }
            >
              ▦
            </button>
            <button
              className="primary-button top-study-button"
              onClick={() => setShowStudyForm((value) => !value)}
            >
              ＋ ثبت مطالعه
            </button>
          </div>
        </header>

        {showStudyForm && (
          <section className="panel study-entry-panel">
            <div className="panel-heading">
              <div>
                <h2>ثبت جلسه مطالعه</h2>
                <p>مدت مطالعه هر درس را ثبت کن تا در گزارش هفتگی محاسبه شود.</p>
              </div>
              <button className="text-button" onClick={() => setShowStudyForm(false)}>
                بستن
              </button>
            </div>
            <form className="study-form" onSubmit={addStudy}>
              <label>
                درس
                <select value={studySubject} onChange={(e) => setStudySubject(e.target.value)}>
                  {subjects.map((subject) => (
                    <option key={subject}>{subject}</option>
                  ))}
                </select>
              </label>
              <label>
                مدت مطالعه (دقیقه)
                <input
                  type="number"
                  min="1"
                  max="1440"
                  required
                  value={studyMinutes}
                  onChange={(e) => setStudyMinutes(e.target.value)}
                />
              </label>
              <label>
                تاریخ
                <JalaliDateInput value={studyDate} onChange={setStudyDate} label="تاریخ مطالعه" />
              </label>
              <label className="study-note-field">
                توضیحات (اختیاری)
                <input
                  type="text"
                  maxLength="120"
                  placeholder="مثلاً مرور فصل دوم"
                  value={studyNote}
                  onChange={(e) => setStudyNote(e.target.value)}
                />
              </label>
              <button type="submit" className="primary-button">ذخیره مطالعه</button>
            </form>
          </section>
        )}

        <section className="welcome-banner">
          <div className="welcome-content">
            <span className="eyebrow"><span className="eyebrow-dot" /> خوش اومدی به فضای خودت</span>
            <h1>هر روز، یک قدم <span>بهتر شو.</span></h1>
            <p>زمان مطالعه‌ات رو ثبت کن و پیشرفتت رو هفته‌به‌هفته ببین.</p>
            <button className="primary-button" onClick={() => setShowStudyForm(true)}>
              <span>＋</span> ثبت زمان مطالعه
            </button>
          </div>
          <div className="welcome-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-book">
              <span className="book-page" />
              <span className="book-line line-one" />
              <span className="book-line line-two" />
              <span className="book-line line-three" />
              <span className="book-star">✦</span>
            </div>
            <span className="floating-shape shape-one">✦</span>
            <span className="floating-shape shape-two">✧</span>
          </div>
        </section>

        <div className="section-heading">
          <div>
            <h2>نمای کلی امروز</h2>
            <p>وضعیت مطالعه و تکالیف تو</p>
          </div>
          <span className="soft-tag">{formatDate(today)}</span>
        </div>

        <section className="stats-grid">
          <article className="stat-card">
            <div className="stat-top">
              <span className="stat-icon purple">◷</span>
              <span className="stat-caption">مطالعه امروز</span>
            </div>
            <div className="stat-number">
              {Math.floor(todayMinutes / 60)} <small>ساعت</small> {todayMinutes % 60} <small>دقیقه</small>
            </div>
            <div className="stat-bottom">
              <span className="stat-note">{todaySessions.length} جلسه ثبت‌شده</span>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-top">
              <span className="stat-icon blue">▦</span>
              <span className="stat-caption">تکالیف باقی‌مانده</span>
            </div>
            <div className="stat-number">{pendingTasks.length} <small>مورد</small></div>
            <div className="stat-bottom">
              <span className="stat-note">{completedTasks} انجام‌شده از {tasks.length}</span>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-top">
              <span className="stat-icon green">✦</span>
              <span className="stat-caption">استریک مطالعه</span>
            </div>
            <div className="stat-number">{streak} <small>روز پشت‌سرهم</small></div>
            <div className="stat-bottom">
              <span className="stat-note">
                {streak ? "ادامه بده، عالی‌ای!" : "امروز مطالعه ثبت کن تا شروع شود"}
              </span>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-top">
              <span className="stat-icon purple">☷</span>
              <span className="stat-caption">امتحان بعدی</span>
            </div>
            <div className="stat-number">
              {nextExam ? (
                <>
                  {daysUntil(nextExam.date)} <small>روز مانده</small>
                </>
              ) : (
                <small>امتحانی ثبت نشده</small>
              )}
            </div>
            <div className="stat-bottom">
              <span className="stat-note">
                {nextExam ? `${nextExam.title} · ${formatDate(nextExam.date)}` : "از بخش To-do امتحان اضافه کن"}
              </span>
            </div>
          </article>
        </section>

        <AssistantPanel advice={advice} onPlan={startPlanned} />

        <PlannerPanel
          timetable={timetable}
          setTimetable={setTimetable}
          tasks={tasks}
          setTasks={setTasks}
          grades={grades}
          today={today}
          onPlan={startPlanned}
        />

        <section className="panel weekly-panel">
          <div className="panel-heading">
            <div>
              <h2>نمودار زمان مطالعه هفتگی</h2>
              <p>مجموع زمان ثبت‌شده از شنبه تا جمعه</p>
            </div>
            <button className="text-button" onClick={downloadWeeklyReport}>
              ↓ خروجی هفتگی
            </button>
          </div>

          <div className="weekly-total">
            <strong>{Math.floor(weeklyMinutes / 60)} ساعت و {weeklyMinutes % 60} دقیقه</strong>
            <span>مجموع مطالعه این هفته</span>
          </div>

          <div className="goal-box">
            <div className="summary-label">
              <span>هدف هفتگی: {goalHours} ساعت</span>
              <strong>{goalPercent}%</strong>
            </div>
            <div className="progress-track">
              <span style={{ width: `${goalPercent}%` }} />
            </div>
            <button className="text-button goal-edit" onClick={changeGoal}>
              ✎ تغییر هدف
            </button>
          </div>

          <div className="weekly-chart" aria-label="نمودار زمان مطالعه روزانه">
            {dailyTotals.map((day) => (
              <div className="chart-day" key={day.date}>
                <span className="chart-value">{day.minutes ? `${day.minutes} د` : "—"}</span>
                <div className="chart-column">
                  <div
                    className={`chart-bar ${day.date === today ? "today-bar" : ""}`}
                    style={{
                      height: `${day.minutes ? Math.max(7, (day.minutes / maxDailyMinutes) * 100) : 3}%`,
                    }}
                    title={`${day.label}: ${day.minutes} دقیقه`}
                  />
                </div>
                <span className="chart-label">{day.label}</span>
              </div>
            ))}
          </div>

          {subjectTotals.length > 0 ? (
            <div className="subject-breakdown">
              <h3>زمان مطالعه به تفکیک درس</h3>
              {subjectTotals.map((item) => (
                <div className="subject-row" key={item.subject}>
                  <span>{item.subject}</span>
                  <div className="subject-track">
                    <span style={{ width: `${(item.minutes / Math.max(weeklyMinutes, 1)) * 100}%` }} />
                  </div>
                  <strong>{item.minutes} دقیقه</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              هنوز مطالعه‌ای برای این هفته ثبت نکردی. با ثبت اولین جلسه، نمودار تو ساخته می‌شه.
            </p>
          )}
        </section>

        <section className="dashboard-lower">
          <article className="panel tasks-panel">
            <div className="panel-heading">
              <div>
                <h2>To-do list</h2>
                <p>تکالیف و امتحان‌هایی که باید انجام بدی</p>
              </div>
              <button className="text-button" onClick={() => setShowTaskForm((value) => !value)}>
                ＋ افزودن
              </button>
            </div>

            {showTaskForm && (
              <form className="task-form" onSubmit={addTask}>
                <input
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder="عنوان کار یا امتحان"
                  aria-label="عنوان کار"
                  required
                />
                <select
                  value={taskSubject}
                  onChange={(e) => setTaskSubject(e.target.value)}
                  aria-label="درس"
                >
                  {subjects.map((subject) => (
                    <option key={subject}>{subject}</option>
                  ))}
                </select>
                <select
                  value={taskKind}
                  onChange={(e) => setTaskKind(e.target.value)}
                  aria-label="نوع"
                >
                  <option value="task">تکلیف</option>
                  <option value="exam">امتحان</option>
                </select>
                <JalaliDateInput value={taskDate} onChange={setTaskDate} label="تاریخ" />
                <button type="submit" className="primary-button">ثبت کار</button>
              </form>
            )}

            <div className="task-list">
              {tasks
                .slice()
                .sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date))
                .map((task) => {
                  const left = daysUntil(task.date);
                  return (
                    <div className={`task-row ${task.done ? "task-done" : ""}`} key={task.id}>
                      <button
                        className={`task-check ${task.done ? "checked" : ""}`}
                        onClick={() => toggleTask(task.id)}
                        aria-label={task.done ? "علامت‌گذاری به‌عنوان انجام‌نشده" : "علامت‌گذاری به‌عنوان انجام‌شده"}
                      >
                        {task.done ? "✓" : ""}
                      </button>
                      <div className="task-info">
                        <strong>{task.title}</strong>
                        <div className="task-meta">
                          {task.kind === "exam" && <span className="exam-badge">امتحان</span>}
                          <span>{task.subject}</span>
                          <i />
                          <span>{formatDate(task.date)}</span>
                          {task.kind === "exam" && !task.done && left >= 0 && (
                            <>
                              <i />
                              <span className="exam-left">
                                {left === 0 ? "امروز" : `${left} روز مانده`}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="row-actions">
                        <button className="row-action" onClick={() => editTask(task)} aria-label="ویرایش">✎</button>
                        <button className="row-action danger" onClick={() => deleteTask(task.id)} aria-label="حذف">✕</button>
                      </div>
                    </div>
                  );
                })}
              {tasks.length === 0 && (
                <p className="empty-state">هنوز کاری ثبت نکردی؛ اولین کار رو اضافه کن.</p>
              )}
            </div>

            <div className="task-summary">
              <div className="summary-label">
                <span>پیشرفت تکالیف</span><strong>{progress}%</strong>
              </div>
              <div className="progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          </article>

          <article className="panel calendar-panel" id="calendar-panel">
            <div className="panel-heading">
              <div>
                <h2>تقویم</h2>
                <p>روزها و فعالیت‌های ثبت‌شده</p>
              </div>
              <div className="calendar-controls">
                <button onClick={() => changeMonth(-1)} aria-label="ماه قبل">›</button>
                <button onClick={() => changeMonth(1)} aria-label="ماه بعد">‹</button>
              </div>
            </div>

            <div className="calendar-month">{monthTitle}</div>
            <div className="calendar-grid">
              {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((day) => (
                <span className="calendar-weekday" key={day}>{day}</span>
              ))}
              {monthCells.map((date, index) => {
                if (!date) return <span className="calendar-empty" key={`empty-${index}`} />;

                const hasStudy = sessions.some((s) => s.date === date);
                const hasTask = tasks.some((t) => t.date === date && !t.done);

                return (
                  <button
                    key={date}
                    className={[
                      "calendar-day",
                      selectedDate === date ? "selected" : "",
                      today === date ? "is-today" : "",
                    ].filter(Boolean).join(" ")}
                    onClick={() => setSelectedDate(date)}
                    aria-label={`انتخاب ${formatDate(date)}`}
                  >
                    <span>{faNum.format(jalaliDay(date))}</span>
                    {(hasStudy || hasTask) && <i />}
                  </button>
                );
              })}
            </div>

            <div className="selected-day-info">
              <strong>فعالیت‌های {formatDate(selectedDate)}</strong>
              <p>
                {selectedDaySessions.length} جلسه مطالعه · {selectedDayTasks.length} مورد باقی‌مانده
              </p>
              {selectedDaySessions.map((session) => (
                <div className="calendar-activity" key={session.id}>
                  <span className="activity-dot study-dot" />
                  <span>{session.subject}</span>
                  <strong>{session.minutes} دقیقه</strong>
                  <button className="row-action" onClick={() => editSession(session)} aria-label="ویرایش">✎</button>
                  <button className="row-action danger" onClick={() => deleteSession(session.id)} aria-label="حذف">✕</button>
                </div>
              ))}
              {selectedDayTasks.map((task) => (
                <div className="calendar-activity" key={task.id}>
                  <span className="activity-dot task-dot" />
                  <span>{task.title}</span>
                </div>
              ))}
              {selectedDaySessions.length === 0 && selectedDayTasks.length === 0 && (
                <span className="calendar-no-activity">برای این روز فعالیتی ثبت نشده.</span>
              )}
              <button
                className="calendar-add-button"
                onClick={() => {
                  setStudyDate(selectedDate);
                  setShowStudyForm(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                ＋ ثبت مطالعه در این روز
              </button>
            </div>
          </article>
        </section>

        <section className="dashboard-lower">
          <GradesPanel grades={grades} setGrades={setGrades} subjects={subjects} />
          <MistakesPanel mistakes={mistakes} setMistakes={setMistakes} subjects={subjects} />
        </section>

        {/* بخش جدید حاوی تمام کامپوننت‌های ارسالی */}
        <WidgetsShowcase
          totalMinutes={totalAllMinutes}
          streak={streak}
          completedTasks={completedTasks}
        />

        <section className="panel backup-panel">
          <div>
            <h2>پشتیبان‌گیری</h2>
            <p>اطلاعاتت فقط در همین مرورگر ذخیره می‌شود؛ از آن یک فایل پشتیبان نگه دار.</p>
          </div>
          <div className="backup-actions">
            <button className="text-button" onClick={exportBackup}>↓ دریافت پشتیبان</button>
            <label className="text-button backup-import">
              ↑ بازیابی از فایل
              <input type="file" accept="application/json,.json" onChange={importBackup} hidden />
            </label>
          </div>
        </section>

        <footer className="page-footer">
          <span>ساخته‌شده برای روزهای بهتر تو</span>
          <span>StudySpace <span className="footer-heart">✦</span></span>
        </footer>
      </main>
    </div>
  );
}

export default App;