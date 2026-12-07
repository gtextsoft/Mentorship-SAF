/* Growth Quest — one-question-at-a-time registration funnel.
   Submitted field names and values match the original form exactly, so the
   FormSubmit email and the Google Sheet columns stay the same. */
(() => {
  "use strict";

  /* ================= CONFIG ================= */
  /* Collector: JSON POST, answers { ok: true, requestId } or { message, requestId } */
  const COLLECTOR_URL = "https://collector.stephenakintayofoundation.org/v1/forms/U0IJosCDlDrspW0h/submit";

  /* Line icons in the logo's style (stroke = currentColor) */
  const ICON = {
    you: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/><path d="M4 20c1.5-3.5 4.4-5 8-5s6.5 1.5 8 5"/>',
    biz: '<path d="M3 21h18"/><path d="M5 21V8l7-4 7 4v13"/><path d="M9 21v-5h6v5"/><path d="M9 11h.01M15 11h.01"/>',
    num: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    fund: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M16 14.5h2"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M16 5h3v2a3 3 0 0 1-3 3M8 5H5v2a3 3 0 0 0 3 3"/><path d="M12 13v4M8 20h8M9.5 17h5"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  };
  const svg = (k, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  /* ?test=1 : nothing is sent anywhere; the payload is logged to the console instead. */
  const TEST_MODE = new URLSearchParams(location.search).get("test") === "1";
  const DRAFT_KEY = "sa-growth-quest-draft";
  const RESULT_KEY = "sa-growth-quest-result";
  const THIS_YEAR = new Date().getFullYear();
  const XP_ANSWER = 10, XP_DETAIL = 15, XP_LEVEL = 50;

  const CHAPTERS = [
    { id: "you", title: "Meet the founder", short: "About you", icon: "you", badge: "Founder ID",
      intro: "First, the details we can find you by. This is how we confirm your place and send your access.",
      why: "So we can confirm your place and send your access by email and WhatsApp." },
    { id: "biz", title: "The business", short: "Your business", icon: "biz", badge: "Builder",
      intro: "Tell us about the business you want this mentorship to grow. If you run more than one, pick that one.",
      why: "So your mentors know what you sell, who buys it and how you sell." },
    { id: "num", title: "The scoreboard", short: "Your numbers", icon: "num", badge: "Numbers Ninja",
      intro: "These numbers become month zero of your growth record. Rough figures are fine, and only the Foundation's team sees them.",
      why: "Your starting line. We track it each month so by month six your growth is on paper." },
    { id: "goal", title: "The mission", short: "Challenges and goals", icon: "goal", badge: "Mission Locked",
      intro: "Your mentors read this before your first session, so it starts with what's really in the way.",
      why: "So your first session goes straight to what's in the way and where you're headed." },
    { id: "fund", title: "The war chest", short: "Budget and support", icon: "fund", badge: "Growth Ready",
      intro: "So anything we recommend fits what you can comfortably afford. None of this affects your free access.",
      why: "So any extra support we suggest fits your budget. It never affects your free access." },
  ];

  const MENTORSHIPS = [
    { v: "$40K Yearly Mentorship", label: "$40K Yearly Mentorship", ico: "👑" },
    { v: "$3K 3-Month Mentorship", label: "$3K 3-Month Mentorship", ico: "🚀" },
    { v: "$20K 6-Month Mentorship", label: "$20K 6-Month Mentorship", ico: "💎" },
  ];
  const yesNo = [{ v: "Yes", ico: "👍" }, { v: "No", ico: "👋" }];

  const isIdea = (a) => String(a["Stage"] || "").startsWith("Idea");
  const moneyHelpIdea = (a) => (isIdea(a) ? "You're at the idea stage, so 0 is a perfectly good answer here." : "");

  /* Every question. `name` and option `v` are exactly what the original form submits. */
  const Q = [
    /* ---- Level 1: About you ---- */
    { ch: 0, name: "Full name", type: "text", ac: "name", ph: "Type your full name",
      title: "First things first. What's your name?", help: "Your full name, the way you'd like it on your access pass.",
      react: (v) => `Great to meet you, ${firstName(v)}! 👋` },
    { ch: 0, name: "email", label: "Email", type: "email", ac: "email", ph: "name@example.com",
      title: "Where should we send your access pass, {first}?", help: "Your confirmation and programme links arrive here." },
    { ch: 0, name: "WhatsApp", type: "tel", ac: "tel", ph: "+234 800 000 0000",
      title: "And your WhatsApp number?", help: "Include your country code. Good news often lands here first.",
      react: () => "Locked in. No spam, promise 🤝" },
    { ch: 0, name: "Country", type: "choice", cols: 3, compact: true, title: "Where in the world are you building from?",
      options: [
        { v: "Nigeria" }, { v: "Ghana" }, { v: "Kenya" },
        { v: "South Africa" }, { v: "United Kingdom" }, { v: "United States" },
        { v: "Canada" }, { v: "United Arab Emirates" }, { v: "Other" }],
      react: (v) => (v === "Other" ? "Building from everywhere. Love it 🌍" : `${v}, great place to build from!`) },
    { ch: 0, name: "City", type: "text", ac: "address-level2", ph: "e.g. Lagos",
      title: "Which city do you call home base?" },
    { ch: 0, name: "Role", type: "choice", cols: 2, title: "What's your role in the story?",
      options: [{ v: "Founder / owner", ico: "🦁" }, { v: "Co-founder / partner", ico: "🤝" },
        { v: "Manager / executive", ico: "🧭" }, { v: "Not running a business yet", ico: "🌱" }],
      react: (v) => (v.startsWith("Not") ? "Everyone starts somewhere. You're in the right room 🌱" : "A leader. Let's grow what you lead 💪") },
    { ch: 0, name: "Paid for a mentorship", type: "choice", cols: 2,
      title: "Quick one: have you already been in one of Dr. Stephen's paid mentorships?",
      options: [{ v: "Yes", label: "Yes, I have", ico: "🏅" }, { v: "No", label: "Not yet", ico: "✨" }],
      react: (v) => (v === "Yes" ? "A returning champion! 🏅" : "") },
    { ch: 0, name: "Mentorship paid for", type: "choice", when: (a) => a["Paid for a mentorship"] === "Yes",
      title: "Welcome back! Which one were you part of?", options: MENTORSHIPS },
    { ch: 0, name: "Wants to join a mentorship", type: "choice", cols: 2, when: (a) => a["Paid for a mentorship"] === "No",
      title: "Curious about going further with Dr. Stephen one day?", help: "Totally optional to act on. We just like to know.",
      options: [{ v: "Yes", label: "Yes, I would", ico: "🔥" }, { v: "Not right now", ico: "⏳" }] },
    { ch: 0, name: "Mentorship to join", type: "choice", when: (a) => a["Wants to join a mentorship"] === "Yes",
      title: "Which one has caught your eye?", options: MENTORSHIPS, react: () => "Great taste 😎" },

    /* ---- Level 2: Your business ---- */
    { ch: 1, name: "Business name", type: "text", ph: "e.g. Ada's Kitchen", title: "Now the fun part. What's your business called?",
      help: "No business yet? Write your working idea name.", react: (v) => `${v}. Has a nice ring to it ✨` },
    { ch: 1, name: "Industry", type: "choice", cols: 3, title: "Which arena is {biz} playing in?",
      options: [
        { v: "Real estate", ico: "🏠" }, { v: "Retail / e-commerce", ico: "🛒" }, { v: "Fashion and beauty", ico: "👗" },
        { v: "Food and hospitality", ico: "🍲" }, { v: "Technology", ico: "💻" }, { v: "Agriculture", ico: "🌾" },
        { v: "Professional services", ico: "💼" }, { v: "Education and training", ico: "🎓" }, { v: "Health", ico: "🩺" },
        { v: "Manufacturing", ico: "🏭" }, { v: "Logistics", ico: "🚚" }, { v: "Other", ico: "✨" }] },
    { ch: 1, name: "What the business sells", type: "textarea", ph: "Ready-to-wear ankara dresses for working women in Lagos, sold on Instagram.",
      title: "In a sentence or two: what do you sell, and who buys it?", help: "Keep it simple, like you'd explain it to a friend." },
    { ch: 1, name: "Stage", type: "choice", cols: 2, title: "Where is {biz} on the journey?",
      options: [{ v: "Idea (not selling yet)", label: "Idea, not selling yet", ico: "💡" },
        { v: "Startup (0–2 years)", label: "Startup, 0–2 years", ico: "🌱" },
        { v: "Growing (3–5 years)", label: "Growing, 3–5 years", ico: "🌿" },
        { v: "Established (5+ years)", label: "Established, 5+ years", ico: "🌳" }],
      react: (v) => (v.startsWith("Idea") ? "Perfect timing to build it right from day one 💡" : "Love where you're at 🌿") },
    { ch: 1, name: "Year started", type: "year", ph: "e.g. 2021", title: "What year did {biz} kick off?",
      help: "Still an idea? Use this year.",
      react: (v) => { const n = THIS_YEAR - Number(v); return n <= 0 ? "Started this year. Fresh energy ⚡" : `About ${n} year${n === 1 ? "" : "s"} in the game 💪`; } },
    { ch: 1, name: "Team size", type: "number", ph: "e.g. 4", title: "How many people work in {biz}?",
      help: "Including you. Count part-time staff too.",
      react: (v) => (Number(v) <= 1 ? "A solo founder. Respect 🙌" : `A team of ${v}. Let's grow it 👥`) },
    { ch: 1, name: "Registered", type: "choice", cols: 3, title: "Is {biz} officially registered?",
      options: [{ v: "Yes", ico: "✅" }, { v: "In progress", ico: "⏳" }, { v: "No", ico: "📝" }] },
    { ch: 1, name: "Time in business", type: "choice", cols: 2, title: "How much of your time does {biz} get?",
      options: [{ v: "Full-time", ico: "🔥" }, { v: "Alongside a job", ico: "🌙" }] },
    { ch: 1, name: "Sales channels", type: "multi", min: 1, cols: 2, exclusive: ["None yet"],
      title: "Where do your sales come from?", help: "Pick all that apply.",
      options: [{ v: "Social media", ico: "📱" }, { v: "WhatsApp", ico: "💬" }, { v: "Physical shop or office", ico: "🏪" },
        { v: "Website", ico: "🌐" }, { v: "Referrals", ico: "🗣️" }, { v: "Marketplaces", ico: "🛍️" },
        { v: "Sales team / agents", ico: "🧑‍💼" }, { v: "None yet", ico: "🌱" }],
      minMsg: "Pick at least one, or “None yet”." },
    { ch: 1, name: "Website or handle", type: "text", ph: "https:// or @yourbusiness", title: "Where can we see {biz} online?",
      help: "A website or social handle. If there's nothing yet, type “none”." },

    /* ---- Level 3: Your numbers ---- */
    { ch: 2, name: "Reporting currency", type: "choice", cols: 2, title: "Which currency do you count your money in?",
      help: "Every figure from here on uses this currency.",
      options: [{ v: "NGN", label: "NGN · Naira", ico: "₦" }, { v: "USD", label: "USD · Dollar", ico: "$" },
        { v: "GBP", label: "GBP · Pound", ico: "£" }, { v: "AED", label: "AED · Dirham", ico: "د.إ" }] },
    { ch: 2, name: "Revenue last month", type: "money", title: "How much came in last month?",
      help: "Total sales, before expenses.", note: moneyHelpIdea },
    { ch: 2, name: "Average monthly revenue", type: "money", title: "And in a typical month?",
      help: "Your average across the last six months.", note: moneyHelpIdea },
    { ch: 2, name: "Revenue last year", type: "money", title: "What did {biz} make last year in total?",
      help: "Total sales for the last full calendar year.", note: moneyHelpIdea },
    { ch: 2, name: "Average yearly revenue", type: "money", title: "And in an average year?",
      help: "Across the years you've been trading, up to the last three.", note: moneyHelpIdea },
    { ch: 2, name: "Best month revenue", type: "money", title: "What's your best month ever? 🏆",
      help: "Your highest revenue in a single month. Bragging allowed.", note: moneyHelpIdea,
      react: (v, a) => (money(v) > 0 ? "That's your personal record. We're coming for it 🎯" : "") },
    { ch: 2, name: "Profit last month", type: "money", title: "How much was left as profit last month?",
      help: "What was left after all costs. A rough figure is fine.", note: moneyHelpIdea },
    { ch: 2, name: "Profitability", type: "choice", cols: 2, title: "Gut check: right now the business is…",
      options: [{ v: "Making a profit", ico: "🟢" }, { v: "Breaking even", ico: "🟡" }, { v: "Losing money", ico: "🔴" },
        { v: "Not sure", label: "I'm not sure", ico: "🤔" }, { v: "Not trading yet", ico: "🌱" }],
      react: (v) => (v === "Losing money" ? "Honest answer. That's exactly where mentorship helps most." : v === "Making a profit" ? "Profitable! Now let's scale it 📈" : "") },
    { ch: 2, name: "Revenue trend", type: "choice", cols: 2, title: "Over the last six months, revenue has been…",
      options: [{ v: "Growing", ico: "📈" }, { v: "Flat", ico: "➖" }, { v: "Falling", ico: "📉" },
        { v: "Up and down", ico: "🎢" }, { v: "No revenue yet", ico: "🌱" }],
      react: (v) => (v === "Growing" ? "Momentum! 🚀" : v === "Up and down" ? "The rollercoaster. We'll help smooth it out 🎢" : "") },
    { ch: 2, name: "Customers per month", type: "number", ph: "e.g. 40", title: "Roughly how many paying customers a month?",
      help: "An approximate number is fine. 0 if you haven't started selling." },
    { ch: 2, name: "Monthly marketing spend", type: "money", title: "How much goes into marketing each month?",
      help: "Ads, content, promotions. Enter 0 if none.", zero: true },
    { ch: 2, name: "Record keeping", type: "choice", cols: 2, title: "Last one on numbers: how do you keep track of the money?",
      options: [{ v: "Accounting software", ico: "🧮" }, { v: "Spreadsheet", ico: "📊" }, { v: "Notebook", ico: "📓" },
        { v: "Bank statements only", ico: "🏦" }, { v: "No records", label: "I don't keep records", ico: "🙈" }],
      react: (v) => (v === "No records" ? "No judgement. Fixing this is often the first big win." : "") },

    /* ---- Level 4: Challenges and goals ---- */
    { ch: 3, name: "Challenge areas", type: "multi", min: 1, max: 3, cols: 2,
      title: "Where does the business hurt most?", help: "Choose up to three, the ones that matter most.",
      options: [{ v: "Getting enough leads", ico: "🧲" }, { v: "Turning leads into sales", ico: "🤝" }, { v: "Cash flow", ico: "💸" },
        { v: "Pricing and profit", ico: "🏷️" }, { v: "Hiring and managing people", ico: "👥" }, { v: "Systems and structure", ico: "⚙️" },
        { v: "Capital / funding", ico: "🏦" }, { v: "Brand and visibility", ico: "📣" }, { v: "Everything depends on me", ico: "🥵" },
        { v: "Getting started", ico: "🚦" }],
      minMsg: "Pick at least one area.", maxMsg: "Three max. Pick the ones that matter most.",
      react: () => "Noted. Your mentors will read this first 📌" },
    { ch: 3, name: "Biggest challenge", type: "textarea", ph: "What's happening, how long it's been going on, and what it's costing you…",
      title: "Tell us about your biggest challenge, like you'd tell a friend.",
      help: "What is happening, how long it has been going on, and what it's costing you." },
    { ch: 3, name: "Already tried", type: "textarea", ph: "Things you've tested, tools, people you've hired…",
      title: "What have you already tried?", help: "So we don't send you back down a road you've already walked." },
    { ch: 3, name: "Previous mentorship", type: "choice", title: "Ever had a business coach or mentor in your corner?",
      options: [{ v: "Yes, paid", ico: "💳" }, { v: "Yes, informal", ico: "☕" }, { v: "No, first time", label: "No, this is my first", ico: "🎉" }],
      react: (v) => (v.startsWith("No") ? "Your first mentor! Exciting times 🎉" : "") },
    { ch: 3, name: "Six-month goal", type: "textarea", ph: "e.g. Double monthly sales and hire my first two staff.",
      title: "Fast forward six months. What's your number one goal?", help: "What would make you say this mentorship was worth it?" },
    { ch: 3, name: "Monthly revenue target", type: "money", title: "What monthly revenue are you aiming for by month six?",
      help: "Dream a little. Then we'll build the plan.",
      react: (v, a) => {
        const t = money(v), base = money(a["Average monthly revenue"]);
        if (t > 0 && base > 0 && t / base >= 1.2) return `That's ${(t / base).toFixed(1)}× your average month. Bold. We like bold 🔥`;
        return t > 0 ? "Target locked 🎯" : "";
      } },
    { ch: 3, name: "Weekly hours available", type: "choice", cols: 2, title: "How many hours a week can you give the mentorship?",
      options: [{ v: "Under 2 hours", ico: "⏱️" }, { v: "2–4 hours", ico: "🕑" }, { v: "5–8 hours", ico: "🕔" }, { v: "More than 8 hours", ico: "💯" }],
      react: (v) => (v.startsWith("More") ? "Serious commitment 💯" : "") },

    /* ---- Level 5: Budget and support ---- */
    { ch: 4, name: "Six-month growth budget", type: "money", zero: true,
      title: "How much could you put into growing {biz} over the next six months?",
      help: "Marketing, tools, hiring, training, coaching. Money you could spend without putting the business at risk. Enter 0 if nothing right now." },
    { ch: 4, name: "Source of funds", type: "choice", cols: 2, title: "Where would that money come from?",
      options: [{ v: "Business revenue", ico: "🏪" }, { v: "Personal savings or salary", ico: "🐷" }, { v: "Loan or credit", ico: "🏦" },
        { v: "Partner or investor", ico: "🤝" }, { v: "Not sure yet", ico: "🤔" }] },
    { ch: 4, name: "Spending decisions", type: "choice", title: "Who makes the call on how the business spends money?",
      options: [{ v: "I decide alone", ico: "🦁" }, { v: "With a partner or spouse", ico: "💞" }, { v: "A board or someone else", ico: "🏛️" }] },
    { ch: 4, name: "Readiness to invest", type: "choice", cols: 2, title: "If the right support came along, how soon could you act?",
      options: [{ v: "Now", ico: "⚡" }, { v: "Within 1–3 months", ico: "📅" }, { v: "In 3–6 months", ico: "🗓️" }, { v: "Not looking to spend more", ico: "✋" }],
      react: (v) => (v === "Now" ? "Ready to move! ⚡" : "") },
    { ch: 4, name: "Support wanted", type: "multi", min: 1, cols: 2, exclusive: ["Nothing extra for now"],
      title: "Beyond the mentorship, where would extra help matter most?", help: "Pick all that apply.",
      options: [{ v: "More one-on-one time", ico: "🎙️" }, { v: "Marketing and lead generation", ico: "📣" }, { v: "Sales training", ico: "🤝" },
        { v: "Training for my team", ico: "👥" }, { v: "Structure and systems", ico: "⚙️" }, { v: "Raising capital", ico: "💰" },
        { v: "Investing profits (e.g. real estate)", ico: "🏠" }, { v: "Nothing extra for now", ico: "🙂" }],
      minMsg: "Pick at least one, or “Nothing extra for now”." },
    { ch: 4, name: "Open to recommendations", type: "choice", cols: 2, title: "May our team contact you about other programmes that fit your answers?",
      options: [{ v: "Yes", label: "Yes, tell me what fits", ico: "📬" }, { v: "No", label: "No, mentorship only", ico: "🎯" }] },
    { ch: 4, name: "Anything else", type: "textarea", ph: "Anything at all. Or just say hi 👋",
      title: "Last question! Anything else we should know?", help: "Context, questions, a quick hello. It all helps." },
  ];

  const CONSENTS = [
    { name: "Agrees to monthly updates", text: "I agree to share monthly business updates so the team can track my progress." },
    { name: "Agrees to communications", text: "I agree to receive programme updates by email and WhatsApp." },
    { name: "Accepts terms and privacy policy", html: 'I have read and agree to the <a href="terms-and-conditions.html" target="_blank" rel="noopener">Terms and Conditions</a> and <a href="privacy-policy.html" target="_blank" rel="noopener">Privacy Policy</a>.' },
  ];

  const CHEERS = ["Nice! ✔", "Got it 👌", "Smooth.", "Love it.", "On a roll! 🎳", "Easy, right? 😄", "Noted ✍️", "Keep going! 💨"];
  const CUR_SYM = { NGN: "₦", USD: "$", GBP: "£", AED: "AED " };

  /* ================= STATE ================= */
  let S = freshState();
  function freshState() {
    return { answers: {}, consents: {}, screen: "welcome", qi: 0, xp: 0, streak: 0, earned: {}, levelsDone: [], returnToReview: false };
  }

  /* ================= HELPERS ================= */
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    });
    kids.flat().forEach((c) => c != null && n.append(c));
    return n;
  };
  function firstName(full) { return String(full || "").trim().split(/\s+/)[0] || ""; }
  function money(v) { return Number(String(v || "").replace(/\D/g, "")) || 0; }
  function fmtMoney(raw) {
    const digits = String(raw).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 15);
    return digits ? Number(digits).toLocaleString("en-US") : "";
  }
  function shortNum(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace(/\.0$/, "") + " billion";
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + " million";
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, "") + "K";
    return String(n);
  }
  function cur() { return S.answers["Reporting currency"] || "NGN"; }
  function fill(text) {
    const biz = (S.answers["Business name"] || "").trim();
    return String(text)
      .replace(/\{first\}/g, firstName(S.answers["Full name"]) || "friend")
      .replace(/\{biz\}/g, biz || "your business");
  }
  const visible = () => Q.filter((q) => !q.when || q.when(S.answers));
  const isAnswered = (q) => {
    const v = S.answers[q.name];
    return Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== "";
  };
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= PERSISTENCE ================= */
  function save() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(S)); } catch (e) { /* storage off */ } }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (d && d.answers) return Object.assign(freshState(), d);
    } catch (e) { /* ignore */ }
    return null;
  }

  /* ================= SOUND ================= */
  let audio = null;
  let soundOn = localStorage.getItem("sa-gq-sound") !== "off";
  function tone(freqs, dur = 0.09, type = "sine", vol = 0.05) {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * dur * 0.9;
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.6);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur * 1.8);
      });
    } catch (e) { /* no audio */ }
  }
  const sfx = {
    tap: () => tone([660], 0.05, "triangle", 0.04),
    next: () => tone([523, 784], 0.07, "triangle"),
    err: () => tone([220, 180], 0.09, "square", 0.025),
    level: () => tone([523, 659, 784, 1047], 0.11, "triangle", 0.06),
    win: () => tone([523, 659, 784, 1047, 1319], 0.13, "triangle", 0.07),
  };
  function syncSoundBtn() {
    const b = $("#sound-toggle");
    b.textContent = soundOn ? "🔊" : "🔈";
    b.setAttribute("aria-pressed", String(soundOn));
    b.setAttribute("aria-label", soundOn ? "Sound on" : "Sound off");
  }
  $("#sound-toggle").addEventListener("click", () => {
    soundOn = !soundOn;
    localStorage.setItem("sa-gq-sound", soundOn ? "on" : "off");
    syncSoundBtn(); sfx.tap();
  });
  syncSoundBtn();

  /* ================= CONFETTI ================= */
  const canvas = $("#confetti"), ctx = canvas.getContext("2d");
  let parts = [], raf = 0;
  function confetti(count = 140) {
    if (reduceMotion) return;
    canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio;
    const colors = ["#0481bc", "#036a9b", "#5fb3dd", "#a9d6ee", "#282828", "#c4e2f2"];
    for (let i = 0; i < count; i++) {
      parts.push({ x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 16,
        vy: Math.random() * -14 - 4, r: Math.random() * 6 + 4, c: colors[i % colors.length], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, life: 0 });
    }
    if (!raf) loop();
  }
  function loop() {
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.y < innerHeight + 30 && p.life < 260);
    parts.forEach((p) => {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va; p.life++;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
      ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
    });
    raf = parts.length ? requestAnimationFrame(loop) : (ctx.clearRect(0, 0, innerWidth, innerHeight), 0);
  }

  /* ================= HUD ================= */
  let toastTimer;
  function toast(msg) {
    if (!msg) return;
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }
  function floatXP(amount, anchor) {
    const r = (anchor || $("#xp-count")).getBoundingClientRect();
    const f = el("div", { class: "xp-float", text: `+${amount} XP` });
    f.style.left = `${r.left + r.width / 2 - 30}px`; f.style.top = `${r.top - 6}px`;
    document.body.append(f); setTimeout(() => f.remove(), 1200);
  }
  function addXP(amount, anchor, key) {
    if (key) { if (S.earned[key]) return; S.earned[key] = true; }
    S.xp += amount; floatXP(amount, anchor);
    const box = $(".xp"); box.classList.remove("bump"); void box.offsetWidth; box.classList.add("bump");
    countTo($("#xp-count"), S.xp);
  }
  function countTo(node, target) {
    const start = Number(node.textContent) || 0, t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 500); node.textContent = Math.round(start + (target - start) * k); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function syncStreak() {
    const s = $("#streak"); s.hidden = S.streak < 3; $("#streak-count").textContent = S.streak;
  }

  function buildCheckpoints() {
    const box = $("#checkpoints"); box.replaceChildren();
    const vis = visible(), total = vis.length;
    CHAPTERS.forEach((c, i) => {
      const end = vis.reduce((n, q, idx) => (q.ch === i ? idx + 1 : n), 0);
      const dot = el("span", { class: "cp", title: `Level ${i + 1}: ${c.title}`, html: svg(c.icon, 15) });
      dot.style.left = `${(end / total) * 100}%`;
      if (S.levelsDone.includes(i)) dot.classList.add("done");
      box.append(dot);
    });
  }
  function syncProgress() {
    const vis = visible(), done = vis.filter(isAnswered).length;
    const pct = S.screen === "review" ? 100 : Math.round((done / vis.length) * 100);
    $("#progress-fill").style.width = `${pct}%`;
    $("#progress").setAttribute("aria-valuenow", pct);
    buildCheckpoints();
    const q = Q[S.qi], ch = S.screen === "review" ? null : CHAPTERS[q ? q.ch : 0];
    $$(".cp").forEach((d, i) => d.classList.toggle("current", ch && CHAPTERS.indexOf(ch) === i && !S.levelsDone.includes(i)));
    $("#progress-level").textContent = S.screen === "review" ? "Final level · Review and send 🏆" : `Level ${q.ch + 1} of 5 · ${ch.title}`;
    const left = vis.length - done;
    $("#progress-left").textContent = S.screen === "review" ? "Almost there!" :
      left <= 0 ? "All answered!" : `${pct}% · about ${Math.max(1, Math.round(left * 11 / 60))} min left`;
  }
  function $$(sel, root = document) { return [...root.querySelectorAll(sel)]; }

  /* ================= SCREEN RENDERING ================= */
  const stage = $("#stage");
  function swap(card, dir = "fwd") {
    const old = $$(".card", stage).filter((c) => !c.classList.contains("leave"));
    old.forEach((c) => { c.classList.add("leave"); if (dir === "back") c.classList.add("back"); setTimeout(() => c.remove(), 360); });
    card.classList.add("card", "enter"); if (dir === "back") card.classList.add("back");
    stage.append(card);
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }
  function chrome(on) {
    $("#hud").hidden = !on; $("#progress-wrap").hidden = !on; $("#dock").hidden = !on;
  }

  function render(dir) {
    save();
    if (S.screen === "welcome") return renderWelcome(dir);
    chrome(true);
    $("#xp-count").textContent = S.xp; syncStreak();
    if (S.screen === "level") return renderLevel(dir);
    if (S.screen === "review") { syncProgress(); return renderReview(dir); }
    syncProgress(); renderQuestion(dir);
  }

  /* ---------- Welcome ---------- */
  function renderWelcome(dir) {
    chrome(false);
    const draft = load();
    const resumable = draft && Object.keys(draft.answers).length > 0;
    const cta = (extra = "") => el("div", { class: `actions ${extra}` },
      resumable
        ? el("button", { class: "btn gold big pulse", type: "button", onclick: () => { S = draft; sfx.next(); goToResume(); } }, "Continue my registration →")
        : el("button", { class: "btn gold big pulse", type: "button", onclick: () => { S = freshState(); start(); } }, "Claim my free place →"),
      resumable ? el("button", { class: "link-btn", type: "button", onclick: () => { localStorage.removeItem(DRAFT_KEY); S = freshState(); start(); } }, "Start over") :
        el("span", { class: "hint desk", html: "Free · about 10 minutes" }));

    const section = (eyebrow, title, ...kids) => el("div", { class: "w-sec" },
      el("div", { class: "eyebrow", text: eyebrow }), title ? el("h2", { class: "w-title", text: title }) : null, ...kids);

    const timeline = [
      ["When you register", "Your growth record", "Your starting point, set with our team.", "Free"],
      ["13–17 Dec 2026", "Business Growth Conference", "A live virtual retreat with founders, CEOs and business leaders: strategy, systems and scaling lessons from stages across Africa, the UK and the USA.", "Free"],
      ["17 Jan – 7 Mar 2027", "9-Figure Business Mentorship", "Move from survival to structured, scalable growth: 12 weekly topics, “Do This Now” exercises, real company case studies and workbooks.", "Free"],
      ["Every month", "Growth check-in", "Your numbers, reviewed with your mentorship team.", ""],
    ];
    const steps = [
      ["Register", "Tell us who you are and where your business stands today. About 10 minutes."],
      ["We review your details", "Our team goes through your registration and confirms your place."],
      ["You're verified", "Within 48 hours, look out for your confirmation by email and WhatsApp."],
      ["Join and grow", "Get free access to both programmes and book your first growth check-in."],
    ];
    const faqs = [
      ["Who can register?", "Anyone. Dr. Stephen Akintayo is giving these programmes for free, whether or not you have paid for one of his mentorships."],
      ["Do I pay anything?", "No. The Business Growth Conference and the 9-Figure Business Mentorship are free. No payment and no purchase needed."],
      ["Why do you need my business numbers?", "So we can measure your growth from day one to month six and focus your mentorship on what your records show. Your numbers stay confidential."],
      ["Why do you ask about my budget?", "So any extra support we suggest fits your stage and what you can comfortably afford. It doesn't affect your free access, and you can tell us not to contact you about anything else."],
      ["Why does it ask about Dr. Stephen's mentorships?", "It helps our team know where you are on your journey with Dr. Stephen. Your answer does not affect your free access."],
      ["What if my business is still an idea?", "You can still register. Choose “Idea, not selling yet”, enter 0 for revenue questions that don't apply yet, and we'll track milestones like launch, first customers and first revenue."],
      ["Can I stop and finish later?", "Yes. Your answers are saved in this browser as you go. Nothing is sent until you press “Send my registration”."],
      ["Can I transfer my free access?", "No. Access is linked to your registration. Anyone you know can register for free themselves."],
    ];

    const card = el("section", { class: "welcome stagger" },
      el("div", { class: "w-hero" },
        el("div", { class: "hero-top" },
          el("div", { class: "hero-copy" },
            el("div", { class: "eyebrow" }, "🎁 A gift from Dr. Stephen Akintayo"),
            el("h1", { class: "hero-title", html: "Dr. Stephen is giving you <em>two programmes, free.</em>" })),
          el("figure", { class: "hero-photo" },
            el("img", { src: "dr-stephen.jpg", alt: "Dr. Stephen Akintayo", width: "640", height: "637" }),
            el("figcaption", {}, el("strong", { text: "Dr. Stephen Akintayo" }), el("span", { text: "Your mentor" })))),
        el("p", { class: "lead", text: "The Business Growth Conference and the 9-Figure Business Mentorship, yours at no cost. Register once to claim your place in both and to open the business record your mentors will work from." }),
        el("div", { class: "badges-row" }, ["✅ Free, no payment needed", "⏱️ About 10 minutes", "💾 Saves as you go", "🔒 Your answers stay private"].map((t) => el("span", { class: "pill", text: t }))),
        cta("desk-only")),

      section("What you get, in order", "Two programmes. Zero cost.",
        el("ol", { class: "timeline" }, timeline.map(([when, what, desc, tag]) => el("li", {},
          el("span", { class: "tl-when", text: when }),
          el("div", { class: "tl-body" }, el("strong", { text: what }), tag ? el("span", { class: "tl-tag", text: tag }) : null, el("p", { text: desc })))))),

      section("Your growth record", "We don't just teach you. We keep the record.",
        el("p", { class: "w-p", text: "This registration sets your starting line: what you sell, what came in last month, what's getting in the way. Each month you send a short update. By month six you can see your growth on paper, and your sessions are shaped around what the record shows." }),
        el("div", { class: "why-grid" }, CHAPTERS.map((c, i) => el("div", { class: "why" },
          el("span", { class: "why-ico", html: svg(c.icon, 18) }),
          el("div", {}, el("strong", { text: `${i + 1}. ${c.short}` }), el("p", { text: c.why })))))),

      el("blockquote", { class: "note-quote" },
        el("p", { text: "“Most businesses don't fail for lack of ideas. They fail because nobody is tracking the numbers or asking the hard questions each month. I want more than six months of teaching for you. I want six months of measurable growth we can see on paper.”" }),
        el("footer", {},
          el("img", { class: "sig-photo", src: "dr-stephen.jpg", alt: "", width: "56", height: "56", loading: "lazy" }),
          el("div", {}, el("strong", { text: "Dr. Stephen Akintayo" }), el("span", { text: "Founder, Gtext Holdings, SACI Holding & Stephen Akintayo Foundation" })))),

      section("How it works", "Four steps from here to your first check-in.",
        el("ol", { class: "steps" }, steps.map(([t, d], i) => el("li", {}, el("span", { class: "step-n", text: String(i + 1) }), el("div", {}, el("strong", { text: t }), el("p", { text: d })))))),

      section("Questions", null,
        el("div", { class: "faq" }, faqs.map(([q, a]) => el("details", {}, el("summary", { text: q }), el("p", { text: a })))),
        el("p", { class: "fine", html: 'Your business information is confidential. It is seen only by the Foundation\'s team and is never shared publicly without your permission. Still stuck? Write to <a href="mailto:stephenakintayo@gmail.com">stephenakintayo@gmail.com</a>.' })),

      cta("w-final")
    );
    swap(card, dir);
    /* Pin the bottom CTA only when the hero CTA is off-screen (always on phones, where the hero CTA is hidden). */
    const heroCta = $(".desk-only", card), finalCta = $(".w-final", card);
    if ("IntersectionObserver" in window && heroCta) {
      new IntersectionObserver(([e]) => finalCta.classList.toggle("pinned", !e.isIntersecting)).observe(heroCta);
    } else finalCta.classList.add("pinned");
  }
  function start() {
    sfx.next(); S.screen = "q"; S.qi = 0; render("fwd");
  }
  function goToResume() {
    if (S.screen === "welcome") S.screen = "q";
    if (S.screen === "q" && Q[S.qi].when && !Q[S.qi].when(S.answers)) S.qi = 0;
    render("fwd");
  }

  /* ---------- Question ---------- */
  let current = null; // { q, getValue, validateHook, focus }
  function renderQuestion(dir) {
    const q = Q[S.qi];
    const vis = visible(), pos = vis.indexOf(q) + 1;
    const ch = CHAPTERS[q.ch];
    const err = el("p", { class: "err", role: "alert" });
    const isFirstOfChapter = vis.find((x) => x.ch === q.ch) === q;

    const card = el("section", { class: "stagger" });
    card.append(el("div", { class: "guide" },
      el("span", { class: "guide-avatar", "aria-hidden": "true", html: svg(ch.icon, 20) }),
      isFirstOfChapter
        ? el("span", { class: "guide-bubble", text: ch.intro })
        : el("span", { class: `guide-bubble${S.react ? " fresh" : ""}`, text: S.react || guideLine(q) })));
    S.react = "";
    card.append(el("div", { class: "eyebrow" }, `Level ${q.ch + 1} · ${ch.title}`, el("span", { class: "qn", text: `Q${pos} of ${vis.length}` })));
    const titleId = `q-${S.qi}`;
    card.append(el("h2", { class: "q-title", id: titleId, text: fill(q.title) }));
    if (q.help) card.append(el("p", { class: "q-help", text: fill(q.help) }));
    const noteText = q.note && q.note(S.answers);
    if (noteText) card.append(el("p", { class: "note", text: "💡 " + noteText }));

    let body, getValue, focus;
    const val = S.answers[q.name];

    if (q.type === "choice" || q.type === "multi") {
      const multi = q.type === "multi";
      const chosen = new Set(multi ? (val || []) : val ? [val] : []);
      const grid = el("div", { class: `options ${q.cols ? "cols-" + q.cols : ""} ${q.options.length > 6 ? "" : "stack-sm"}`, role: multi ? "group" : "radiogroup", "aria-labelledby": titleId });
      const counter = multi && q.max ? el("p", { class: "counter" }) : null;
      const syncCounter = () => { if (counter) counter.textContent = `${chosen.size} of ${q.max} picked`; };
      const btns = q.options.map((o, i) => {
        const b = el("button", { class: `opt${multi ? " multi" : ""}${o.ico ? "" : " compact"}`, type: "button", role: multi ? "checkbox" : "radio", "aria-checked": String(chosen.has(o.v)), "data-key": String.fromCharCode(65 + i) },
          el("span", { class: "key", text: String.fromCharCode(65 + i) }),
          o.ico ? el("span", { class: "ico", "aria-hidden": "true", text: o.ico }) : null,
          el("span", { text: o.label || o.v }),
          el("span", { class: "tick", "aria-hidden": "true", text: "✓" }));
        b.addEventListener("click", () => {
          err.textContent = "";
          if (!multi) {
            chosen.clear(); chosen.add(o.v);
            btns.forEach((x) => x.setAttribute("aria-checked", String(x === b)));
            b.classList.remove("picked"); void b.offsetWidth; b.classList.add("picked"); sfx.tap();
            setTimeout(() => next(), reduceMotion ? 120 : 380);
            return;
          }
          if (chosen.has(o.v)) chosen.delete(o.v);
          else {
            const ex = q.exclusive || [];
            if (ex.includes(o.v)) chosen.clear(); else ex.forEach((e) => chosen.delete(e));
            if (q.max && chosen.size >= q.max) { err.textContent = q.maxMsg; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); sfx.err(); return; }
            chosen.add(o.v);
          }
          btns.forEach((x, k) => x.setAttribute("aria-checked", String(chosen.has(q.options[k].v))));
          sfx.tap(); syncCounter();
          S.answers[q.name] = [...chosen]; save();
        });
        return b;
      });
      grid.append(...btns);
      body = el("div", {}, grid, counter);
      syncCounter();
      getValue = () => (multi ? [...chosen] : [...chosen][0] || "");
      focus = () => (btns.find((b) => b.getAttribute("aria-checked") === "true") || btns[0]).focus({ preventScroll: true });
    } else if (q.type === "textarea") {
      const ta = el("textarea", { class: "field-input", rows: "4", placeholder: q.ph || "", "aria-labelledby": titleId, maxlength: "2000" });
      ta.value = val || "";
      const count = el("p", { class: "counter" });
      const sync = () => { const n = ta.value.trim().length; count.textContent = n >= 60 ? "🌟 Great detail. Bonus XP unlocked" : n > 0 ? `${60 - n} more characters for a detail bonus ⚡` : "Shift + Enter for a new line"; };
      ta.addEventListener("input", () => { err.textContent = ""; sync(); S.answers[q.name] = ta.value; saveSoon(); });
      sync();
      body = el("div", {}, ta, count);
      getValue = () => ta.value.trim();
      focus = () => ta.focus({ preventScroll: true });
    } else if (q.type === "money") {
      const inp = el("input", { class: "field-input", type: "text", inputmode: "numeric", placeholder: "0", "aria-labelledby": titleId, autocomplete: "off" });
      inp.value = val || "";
      const read = el("p", { class: "live-read", "aria-live": "polite" });
      const sync = () => { const n = money(inp.value); read.textContent = inp.value === "" ? "" : n === 0 ? "Zero is a fine answer 👍" : `≈ ${CUR_SYM[cur()] || ""}${shortNum(n)}`; };
      inp.addEventListener("input", () => {
        err.textContent = "";
        const caret = inp.selectionStart ?? inp.value.length, after = inp.value.slice(caret).replace(/\D/g, "").length;
        inp.value = fmtMoney(inp.value);
        let p = inp.value.length, seen = 0;
        while (p > 0 && seen < after) { p--; if (/\d/.test(inp.value[p])) seen++; }
        try { inp.setSelectionRange(p, p); } catch (e) { /* */ }
        sync(); S.answers[q.name] = inp.value; saveSoon();
      });
      sync();
      const chips = (q.zero || isIdea(S.answers)) ? el("div", { class: "chip-row" },
        el("button", { class: "chip", type: "button", onclick: () => { inp.value = "0"; inp.dispatchEvent(new Event("input")); next(); } }, "Set to 0 and continue")) : null;
      body = el("div", {}, el("div", { class: "money" }, el("span", { class: "cur-badge", text: cur() }), inp), read, chips);
      getValue = () => inp.value.trim();
      focus = () => inp.focus({ preventScroll: true });
    } else {
      const typeMap = { email: "email", tel: "tel", number: "text", year: "text", text: "text" };
      const inp = el("input", { class: "field-input", type: typeMap[q.type], placeholder: q.ph || "", "aria-labelledby": titleId,
        autocomplete: q.ac || "off", inputmode: q.type === "email" ? "email" : q.type === "tel" ? "tel" : (q.type === "number" || q.type === "year") ? "numeric" : null,
        maxlength: q.type === "year" ? "4" : "200" });
      inp.value = val || "";
      inp.addEventListener("input", () => {
        err.textContent = "";
        if (q.type === "number" || q.type === "year") inp.value = inp.value.replace(/\D/g, "");
        S.answers[q.name] = inp.value; saveSoon();
      });
      body = el("div", {}, inp);
      getValue = () => inp.value.trim();
      focus = () => inp.focus({ preventScroll: true });
    }
    card.append(body);

    const okLabel = q.type === "multi" ? "Done ✓" : "OK ✓";
    card.append(err);
    card.append(el("div", { class: "actions" },
      el("button", { class: "ghost mob-back", type: "button", "aria-label": "Back", onclick: () => back() }, "←"),
      el("button", { class: "btn", type: "button", onclick: () => next() }, okLabel),
      el("span", { class: "hint desk", html: q.type === "choice" || q.type === "multi" ? "Tap or press <kbd>A</kbd>–<kbd>" + String.fromCharCode(64 + q.options.length) + "</kbd>" : "press <kbd>Enter ↵</kbd>" })));

    current = { q, getValue, err, focus, card };
    swap(card, dir);
    $("#back-btn").style.visibility = "visible";
    $("#kbd-hint").innerHTML = q.type === "textarea" ? "<kbd>Enter ↵</kbd> to continue · <kbd>Shift</kbd>+<kbd>Enter</kbd> new line" : "Press <kbd>Enter ↵</kbd>";
    setTimeout(focus, reduceMotion ? 0 : 420);
  }
  let saveT; function saveSoon() { clearTimeout(saveT); saveT = setTimeout(save, 300); }

  function guideLine(q) {
    const vis = visible(), chQs = vis.filter((x) => x.ch === q.ch), left = chQs.length - chQs.indexOf(q);
    if (left === 1) return `Last one in this level. A badge is waiting 🏅`;
    if (left === 2) return "Two more and you level up!";
    const lines = ["You're doing great.", "Quick one.", "Easy one, this.", `${left} to go in this level.`, "Keep the momentum!"];
    return lines[(S.qi * 7) % lines.length];
  }

  function validate(q, v) {
    if (q.type === "multi") {
      if (v.length < (q.min || 0)) return q.minMsg || "Pick at least one.";
      if (q.max && v.length > q.max) return q.maxMsg;
      return "";
    }
    if (!v) return q.type === "choice" ? "Pick one to continue." : q.type === "money" ? "Enter an amount. 0 is fine." : "This one's needed to continue.";
    if (q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "That email looks off. Try name@example.com.";
    if (q.type === "tel" && v.replace(/\D/g, "").length < 7) return "Add your full number with country code, like +234 800 000 0000.";
    if (q.type === "year" && (!/^\d{4}$/.test(v) || Number(v) < 1950 || Number(v) > THIS_YEAR)) return `Enter a four-digit year between 1950 and ${THIS_YEAR}.`;
    if (q.type === "number" && (!/^\d+$/.test(v))) return "Enter a whole number, 0 or more.";
    if (q.name === "Full name" && v.length < 2) return "Please enter your full name.";
    return "";
  }

  let lock = 0;
  function next() {
    if (Date.now() < lock) return;
    lock = Date.now() + 450;
    if (S.screen === "welcome") { const b = $(".btn.gold", stage); return b ? b.click() : start(); }
    if (S.screen === "level") return continueFromLevel();
    if (S.screen !== "q" || !current) return;
    const { q, getValue, err } = current;
    const v = getValue();
    const msg = validate(q, v);
    if (msg) {
      err.textContent = msg; sfx.err();
      current.card.classList.remove("shake"); void current.card.offsetWidth; current.card.classList.add("shake");
      current.focus(); S.streak = 0; syncStreak();
      return;
    }
    const prev = S.answers[q.name];
    S.answers[q.name] = v;

    /* Branch clean-up, like the original: hidden follow-ups are cleared and not sent. */
    Q.forEach((x) => { if (x.when && !x.when(S.answers)) delete S.answers[x.name]; });

    const firstTime = !S.earned[q.name];
    if (firstTime) {
      addXP(XP_ANSWER, current.card.querySelector(".btn"), q.name);
      S.streak++; syncStreak();
    }
    if (q.type === "textarea" && v.length >= 60) addXP(XP_DETAIL, current.card.querySelector("textarea"), q.name + ":detail");
    const reaction = q.react ? q.react(v, S.answers) : "";
    /* The guide reacts on the next screen, in its speech bubble. */
    S.react = reaction || (firstTime && Math.random() < 0.4 ? CHEERS[Math.floor(Math.random() * CHEERS.length)] : "");
    sfx.next();
    void prev;
    advance();
  }

  function advance() {
    const vis = visible();
    if (S.returnToReview) {
      const missing = vis.find((x) => !isAnswered(x));
      if (missing) { S.qi = Q.indexOf(missing); return render("fwd"); }
      S.returnToReview = false; S.screen = "review"; return render("fwd");
    }
    const q = Q[S.qi], idx = vis.indexOf(q), nxt = vis[idx + 1];
    const chapterEnds = !nxt || nxt.ch !== q.ch;
    if (chapterEnds && !S.levelsDone.includes(q.ch)) {
      S.levelsDone.push(q.ch); S.screen = "level"; S.levelCh = q.ch;
      addXP(XP_LEVEL, $(".xp"), "level" + q.ch);
      return render("fwd");
    }
    if (!nxt) { S.screen = "review"; return render("fwd"); }
    S.qi = Q.indexOf(nxt); render("fwd");
  }

  function back() {
    sfx.tap(); S.streak = 0; syncStreak();
    const vis = visible();
    if (S.screen === "review") { S.qi = Q.indexOf(vis[vis.length - 1]); S.screen = "q"; return render("back"); }
    if (S.screen === "level") { S.screen = "q"; return render("back"); }
    const idx = vis.indexOf(Q[S.qi]);
    if (idx <= 0) { S.screen = "welcome"; return render("back"); }
    S.qi = Q.indexOf(vis[idx - 1]); render("back");
  }
  $("#back-btn").addEventListener("click", back);

  /* ---------- Level up ---------- */
  function renderLevel(dir) {
    syncProgress();
    const i = S.levelCh, c = CHAPTERS[i], nx = CHAPTERS[i + 1];
    const first = firstName(S.answers["Full name"]);
    const card = el("section", { class: "levelup stagger" },
      el("div", { class: "medal", "aria-hidden": "true", html: svg(c.icon, 54) }),
      el("div", { class: "unlocked", text: "Badge unlocked" }),
      el("h2", { text: `${c.badge}${first ? `, ${first}` : ""}!` }),
      el("div", { class: "xp-earned", text: `Level ${i + 1} complete · +${XP_LEVEL} XP bonus` }),
      nx ? el("div", { class: "next-up" }, el("span", { class: "big-ico", html: svg(nx.icon, 30) }),
        el("div", {}, el("small", { text: `Next up · Level ${i + 2}` }), el("strong", { text: nx.title }), el("p", { text: nx.intro })))
        : el("div", { class: "next-up" }, el("span", { class: "big-ico", html: svg("trophy", 30) }),
          el("div", {}, el("small", { text: "Final level" }), el("strong", { text: "Review and send" }), el("p", { text: "Check your answers, then claim your free place." }))),
      el("div", { class: "actions" }, el("button", { class: "ghost mob-back", type: "button", "aria-label": "Back", onclick: () => back() }, "←"), el("button", { class: "btn gold big", type: "button", onclick: continueFromLevel }, nx ? `Start level ${i + 2} →` : "Review my answers →")));
    swap(card, dir);
    $("#kbd-hint").innerHTML = "Press <kbd>Enter ↵</kbd>";
    sfx.level(); confetti(120);
    setTimeout(() => card.querySelector(".btn").focus({ preventScroll: true }), 300);
  }
  function continueFromLevel() {
    const vis = visible(), q = Q[S.qi], nxt = vis[vis.indexOf(q) + 1];
    sfx.next();
    if (!nxt) { S.screen = "review"; return render("fwd"); }
    S.screen = "q"; S.qi = Q.indexOf(nxt); render("fwd");
  }

  /* ---------- Review & send ---------- */
  function display(q) {
    const v = S.answers[q.name];
    if (Array.isArray(v)) return v.map((x) => (q.options.find((o) => o.v === x) || {}).label || x).join(", ");
    if (q.type === "money") return `${cur()} ${v}`;
    if (q.type === "choice") return (q.options.find((o) => o.v === v) || {}).label || v;
    return v;
  }
  function renderReview(dir) {
    const vis = visible();
    const first = firstName(S.answers["Full name"]);
    const err = el("p", { class: "err", role: "alert" });
    const list = el("div", { class: "review-list" }, CHAPTERS.map((c, ci) => {
      const qs = vis.filter((q) => q.ch === ci);
      return el("details", { class: "rv-sec" },
        el("summary", {}, el("span", { class: "sum-ico", html: svg(c.icon, 18) }), `Level ${ci + 1} · ${c.short}`, el("span", { class: "count", text: `${qs.filter(isAnswered).length}/${qs.length} ✓` })),
        el("dl", {}, qs.map((q) => el("div", { class: "rv-row" },
          el("dt", { text: fill(q.title) }), el("dd", { text: display(q) || "—" }),
          el("button", { class: "ghost", type: "button", "aria-label": `Edit: ${fill(q.title)}`, onclick: () => { S.returnToReview = true; S.screen = "q"; S.qi = Q.indexOf(q); render("back"); } }, "Edit")))));
    }));
    const toggles = CONSENTS.map((c) => {
      const b = el("button", { class: "consent", type: "button", role: "switch", "aria-checked": String(!!S.consents[c.name]) },
        el("span", { class: "tog", "aria-hidden": "true" }), el("span", c.html ? { html: c.html } : { text: c.text }));
      b.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        S.consents[c.name] = !S.consents[c.name]; b.setAttribute("aria-checked", String(S.consents[c.name]));
        err.textContent = ""; sfx.tap(); save();
      });
      return b;
    });
    const sendBtn = el("button", { class: "btn gold big pulse", type: "button" }, "Send my registration 🚀");
    sendBtn.addEventListener("click", () => submit(sendBtn, err, toggles));
    const card = el("section", { class: "stagger" },
      el("div", { class: "guide" }, el("span", { class: "guide-avatar", "aria-hidden": "true", html: svg("trophy", 20) }),
        el("span", { class: "guide-bubble", text: `Final level${first ? `, ${first}` : ""}! You've earned ${S.xp} XP.` })),
      el("div", { class: "eyebrow", text: "Final level · Review and send" }),
      el("h2", { class: "q-title", text: "Check your answers, then claim your place." }),
      el("p", { class: "q-help", text: "Open any level to look over it. Tap “Edit” to change an answer." }),
      list,
      el("div", { class: "eyebrow", text: "Seal the deal" }),
      el("div", { class: "consents" }, toggles),
      el("p", { class: "fine", text: "Both programmes are free. Access is confirmed by our team after your registration is reviewed and is non-transferable. We review registrations within 48 hours, then send your access by email and WhatsApp." }),
      el("p", { class: "fine", text: "Your answers are sent securely to the Stephen Akintayo Foundation and seen only by the Foundation's team." }),
      err,
      el("div", { class: "actions" }, el("button", { class: "ghost mob-back", type: "button", "aria-label": "Back", onclick: () => back() }, "←"), sendBtn),
      el("p", { class: "fine" }, el("button", { class: "link-btn", type: "button", onclick: clearAll }, "Clear my answers")));
    swap(card, dir);
    $("#kbd-hint").textContent = "";
  }
  function clearAll() {
    if (!window.confirm("Clear all your answers and start again?")) return;
    localStorage.removeItem(DRAFT_KEY); S = freshState(); render("back");
  }

  /* Payload for Collector: the original form's field names and values. */
  function buildPayload() {
    const id = (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const data = { "Submission ID": id };
    visible().forEach((q) => {
      const v = S.answers[q.name];
      data[q.name] = Array.isArray(v) ? v.join(", ") : String(v ?? "");
    });
    CONSENTS.forEach((c) => { data[c.name] = "Yes"; });
    data.website = ($('input[name="website"]') || {}).value || ""; // honeypot: humans leave it empty
    return data;
  }
  async function submit(btn, err, toggles) {
    const missing = visible().find((q) => !isAnswered(q) || validate(q, S.answers[q.name]));
    if (missing) {
      err.textContent = "One answer still needs you. Taking you there…"; sfx.err();
      setTimeout(() => { S.returnToReview = true; S.screen = "q"; S.qi = Q.indexOf(missing); render("back"); }, 900);
      return;
    }
    const unticked = CONSENTS.findIndex((c) => !S.consents[c.name]);
    if (unticked >= 0) {
      err.textContent = "Switch on all three to send your registration."; sfx.err();
      const t = toggles[unticked]; t.classList.remove("shake"); void t.offsetWidth; t.classList.add("shake"); t.focus();
      return;
    }
    const data = buildPayload();
    const label = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
    err.textContent = "";
    try { sessionStorage.setItem(RESULT_KEY, JSON.stringify({ xp: S.xp + 100, first: firstName(S.answers["Full name"]) })); } catch (e) { /* */ }

    if (TEST_MODE) {
      window.__lastSubmission = data;
      console.log("[Growth Quest TEST] would POST to", COLLECTOR_URL, data);
      await new Promise((r) => setTimeout(r, 600));
      localStorage.removeItem(DRAFT_KEY);
      return showSuccess();
    }

    let res, body = {};
    try {
      res = await fetch(COLLECTOR_URL, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
      body = await res.json().catch(() => ({}));
    } catch (e) {
      btn.disabled = false; btn.innerHTML = label; sfx.err();
      err.textContent = "We couldn't reach our server. Check your connection and tap send again. Your answers are saved.";
      return;
    }
    if (res.ok && body.ok !== false) {
      try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* */ }
      return showSuccess(body.requestId);
    }
    btn.disabled = false; btn.innerHTML = label; sfx.err();
    err.textContent = `${body.message || "Something went wrong sending your registration. Please try again."}${body.requestId ? ` (Reference: ${body.requestId})` : ""}`;
  }

  /* ---------- Success ---------- */
  function showSuccess(requestId) {
    let r = {};
    try { r = JSON.parse(sessionStorage.getItem(RESULT_KEY)) || {}; } catch (e) { /* */ }
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* */ }
    chrome(false);
    $("#hud").hidden = false;
    $("#xp-count").textContent = r.xp || S.xp || 0;
    const card = el("section", { class: "success stagger" },
      el("div", { class: "trophy medal", "aria-hidden": "true", html: svg("trophy", 58) }),
      el("div", { class: "eyebrow", text: "Quest complete · Registration sent" }),
      el("h1", { class: "hero-title", html: `Thank you${r.first ? ", " + escapeHTML(r.first) : ""}.<br><em>Your registration is with our team.</em>` }),
      el("div", { class: "stats" },
        el("div", { class: "stat" }, el("b", { text: String(r.xp || 0) }), el("span", { text: "XP earned, incl. finish bonus" })),
        el("div", { class: "stat" }, el("b", { text: "6/6" }), el("span", { text: "Badges collected" })),
        el("div", { class: "stat" }, el("b", { text: "48h" }), el("span", { text: "Typical review time" }))),
      el("div", { class: "badge-shelf" }, [...CHAPTERS.map((c) => c.icon), "trophy"].map((ic, k) => { const s = el("span", { html: svg(ic, 24) }); s.style.animationDelay = `${0.2 + k * 0.12}s`; return s; })),
      requestId ? el("p", { class: "fine", text: `Reference: ${requestId}` }) : null,
      el("p", { class: "lead", text: "We'll review your registration and confirm by email and WhatsApp, usually within 48 hours. If you don't hear from us, write to stephenakintayo@gmail.com." }),
      el("ol", { class: "steps next-steps" }, [
        ["Registered", "Your starting line is set. Your growth record is open.", true],
        ["We review your details", "Our team goes through your registration and confirms your place."],
        ["You're verified", "Look out for your confirmation by email and WhatsApp within 48 hours."],
        ["Join and grow", "Business Growth Conference from 13 Dec 2026, then the 9-Figure Business Mentorship from 17 Jan 2027, with a growth check-in every month."],
      ].map(([t, d, done], i) => el("li", { class: done ? "done" : "" }, el("span", { class: "step-n", html: done ? svg("check", 16) : String(i + 1) }), el("div", {}, el("strong", { text: t }), el("p", { text: d }))))),
      el("div", { class: "actions", style: "justify-content:center" },
        el("a", { class: "btn", href: "mailto:stephenakintayo@gmail.com" }, "Contact the team ✉️")));
    swap(card, "fwd");
    sfx.win(); confetti(220); setTimeout(() => confetti(160), 700);
  }
  function escapeHTML(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  /* ================= KEYBOARD ================= */
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea";
    if (e.key === "Enter") {
      if (tag === "textarea" && e.shiftKey) return;
      if (tag === "button" || tag === "a") return; // let the focused control act
      if (S.screen === "review") return;
      e.preventDefault(); next(); return;
    }
    if (typing || S.screen !== "q" || !current) return;
    if (/^[a-z]$/i.test(e.key)) {
      const b = current.card.querySelector(`.opt[data-key="${e.key.toUpperCase()}"]`);
      if (b) { e.preventDefault(); b.click(); b.focus({ preventScroll: true }); }
    }
  });

  /* ================= BOOT ================= */
  if (new URLSearchParams(location.search).get("sent") === "1") {
    showSuccess();
  } else {
    renderWelcome("fwd"); // offers "continue" when a draft exists
  }
})();
