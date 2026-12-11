const STORAGE_KEY = "future-letters.v1";
const DRAFT_KEY = "future-letters.draft.v1";
const VIEW_NAMES = ["home", "write", "schedule", "send", "inbox", "reply"];
const HISTORY_START_YEAR = 2026;
const HISTORY_START_MONTH = 3;
const BGM_SOUND_FILE = "./A_poet.mp3";
const DECISION_BUTTON_SOUND_FILE = "./決定ボタンを押す44.mp3";
const CURSOR_MOVE_SOUND_FILE = "./カーソル移動2.mp3";
const DECISION_BUTTON_SOUND_SELECTOR = "button, a, select, .calendar-letter-card";
const BGM_VOLUME = 0.216;
const EFFECT_SOUND_VOLUME = 0.7;

const appState = {
  activeView: "home",
  suppressNextHashChange: false,
  inboxMonthKey: "",
};

let decisionButtonAudio = null;
let cursorMoveAudio = null;
let bgmAudio = null;

function prepareDecisionButtonAudio() {
  decisionButtonAudio = new Audio(DECISION_BUTTON_SOUND_FILE);
  decisionButtonAudio.preload = "auto";
  decisionButtonAudio.volume = EFFECT_SOUND_VOLUME;
  decisionButtonAudio.load();
}

function prepareBgmAudio() {
  if (bgmAudio) {
    return;
  }

  bgmAudio = new Audio(BGM_SOUND_FILE);
  bgmAudio.loop = true;
  bgmAudio.preload = "auto";
  bgmAudio.volume = BGM_VOLUME;
  bgmAudio.load();
}

function playBgmAudio() {
  if (!bgmAudio) {
    prepareBgmAudio();
  }

  if (!bgmAudio || !bgmAudio.paused) {
    return;
  }

  const playPromise = bgmAudio.play();
  if (!playPromise || typeof playPromise.catch !== "function") {
    return;
  }

  playPromise.catch(() => {
    // Autoplay can be blocked until the user taps the page.
  });
}

function playDecisionButtonMedia() {
  if (!decisionButtonAudio) {
    prepareDecisionButtonAudio();
  }

  decisionButtonAudio.currentTime = 0;

  const playPromise = decisionButtonAudio.play();
  if (!playPromise || typeof playPromise.catch !== "function") {
    return;
  }

  playPromise.catch(() => {
    const oneShot = new Audio(DECISION_BUTTON_SOUND_FILE);
    oneShot.play().catch(() => {});
  });
}

function prepareCursorMoveAudio() {
  cursorMoveAudio = new Audio(CURSOR_MOVE_SOUND_FILE);
  cursorMoveAudio.preload = "auto";
  cursorMoveAudio.volume = EFFECT_SOUND_VOLUME;
  cursorMoveAudio.load();
}

function playCursorMoveMedia() {
  if (!cursorMoveAudio) {
    prepareCursorMoveAudio();
  }

  cursorMoveAudio.currentTime = 0;

  const playPromise = cursorMoveAudio.play();
  if (!playPromise || typeof playPromise.catch !== "function") {
    return;
  }

  playPromise.catch(() => {
    const oneShot = new Audio(CURSOR_MOVE_SOUND_FILE);
    oneShot.play().catch(() => {});
  });
}

function shouldPlayDecisionButtonSound(target) {
  if (!(target instanceof Element)) {
    return false;
  }

  const interactiveTarget = target.closest(DECISION_BUTTON_SOUND_SELECTOR);
  if (!interactiveTarget) {
    return false;
  }

  if (interactiveTarget instanceof HTMLButtonElement || interactiveTarget instanceof HTMLSelectElement) {
    return !interactiveTarget.disabled;
  }

  if (interactiveTarget instanceof HTMLAnchorElement) {
    return interactiveTarget.getAttribute("href") !== "";
  }

  return true;
}

function shouldPlayCursorMoveSound(target) {
  if (!(target instanceof Element)) {
    return false;
  }

  const interactiveTarget = target.closest("button, a, select, .calendar-letter-card");
  if (!(interactiveTarget instanceof HTMLElement)) {
    return false;
  }

  const isBackNavigation =
    interactiveTarget.classList.contains("nav-button") ||
    interactiveTarget.dataset.navTarget === "home" ||
    interactiveTarget.textContent?.includes("閉じる");
  if (!isBackNavigation) {
    return false;
  }

  const label = (interactiveTarget.textContent || "").replace(/\s+/g, "").trim();
  return label.includes("ホームへ戻る") || label.includes("前の画面へ") || label.includes("閉じる") || interactiveTarget.dataset.navTarget === "home";
}

function toLocalDateTimeValue(date) {
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  const local = new Date(date.getTime() - offsetMs);
  return local.toISOString().slice(0, 16);
}

function formatDateOnly(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).format(date);
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ============ Storage Functions ============

function loadLetters() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLetters(letters) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(letters));
}

function normalizeDraft(draft) {
  if (!draft || typeof draft !== "object") {
    return {
      title: "",
      body: "",
      deliveryMode: "fixed",
      deliveryRandomRange: "fiscalYear",
      deliverySeason: "",
      deliveryAt: "",
    };
  }

  return {
    title: typeof draft.title === "string" ? draft.title : "",
    body: typeof draft.body === "string" ? draft.body : "",
    deliveryMode: draft.deliveryMode === "random" ? "random" : "fixed",
    deliveryRandomRange: draft.deliveryRandomRange === "tenYears" ? "tenYears" : "fiscalYear",
    deliverySeason: ["spring", "summer", "autumn", "winter"].includes(draft.deliverySeason)
      ? draft.deliverySeason
      : "",
    deliveryAt: typeof draft.deliveryAt === "string" ? draft.deliveryAt : "",
  };
}

function loadDraft() {
  const raw = localStorage.getItem(DRAFT_KEY);
  if (!raw) return normalizeDraft({});

  try {
    return normalizeDraft(JSON.parse(raw));
  } catch {
    return normalizeDraft({});
  }
}

function saveDraft(partialDraft) {
  const nextDraft = {
    ...loadDraft(),
    ...partialDraft,
  };

  localStorage.setItem(DRAFT_KEY, JSON.stringify(nextDraft));
  return normalizeDraft(nextDraft);
}

function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

function getFiscalYearRange(now) {
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const start = new Date(year, 3, 1, 0, 0, 0, 0);
  const end = new Date(year + 1, 3, 1, 0, 0, 0, 0);
  end.setMilliseconds(-1);
  return { start, end };
}

function getTenYearRange(now) {
  const start = new Date(now);
  const end = new Date(now);
  end.setFullYear(end.getFullYear() + 10);
  return { start, end };
}

function getSeasonRangeForYear(season, year) {
  const startOfMonth = (month) => new Date(year, month, 1, 0, 0, 0, 0);
  const endOfMonth = (month) => {
    const end = new Date(year, month + 1, 1, 0, 0, 0, 0);
    end.setMilliseconds(-1);
    return end;
  };

  switch (season) {
    case "spring":
      return [startOfMonth(2), endOfMonth(4)];
    case "summer":
      return [startOfMonth(5), endOfMonth(7)];
    case "autumn":
      return [startOfMonth(8), endOfMonth(10)];
    case "winter": {
      const start = new Date(year, 11, 1, 0, 0, 0, 0);
      const end = new Date(year + 1, 2, 1, 0, 0, 0, 0);
      end.setMilliseconds(-1);
      return [start, end];
    }
    default:
      return null;
  }
}

function getSeasonRangesWithin(season, overallStart, overallEnd) {
  const ranges = [];

  for (let year = overallStart.getFullYear() - 1; year <= overallEnd.getFullYear() + 1; year += 1) {
    const seasonRange = getSeasonRangeForYear(season, year);
    if (!seasonRange) {
      continue;
    }

    const [seasonStart, seasonEnd] = seasonRange;
    const startTime = Math.max(overallStart.getTime(), seasonStart.getTime());
    const endTime = Math.min(overallEnd.getTime(), seasonEnd.getTime());

    if (startTime <= endTime) {
      ranges.push([new Date(startTime), new Date(endTime)]);
    }
  }

  return ranges;
}

function getNextSeasonRangeAfter(season, afterDate) {
  const baseYear = afterDate.getFullYear();

  for (let year = baseYear - 1; year <= baseYear + 3; year += 1) {
    const seasonRange = getSeasonRangeForYear(season, year);
    if (!seasonRange) {
      continue;
    }

    const [seasonStart, seasonEnd] = seasonRange;
    if (seasonStart.getTime() > afterDate.getTime()) {
      return [seasonStart, seasonEnd];
    }
  }

  return null;
}

function getRandomDate(start, end) {
  const startTime = start.getTime();
  const endTime = end.getTime();
  const randomTime = startTime + Math.floor(Math.random() * Math.max(endTime - startTime, 1));
  return new Date(randomTime);
}

function pickRandomDateFromRanges(ranges) {
  const totalDuration = ranges.reduce((sum, [start, end]) => sum + Math.max(end.getTime() - start.getTime(), 1), 0);
  let offset = Math.floor(Math.random() * totalDuration);

  for (const [start, end] of ranges) {
    const duration = Math.max(end.getTime() - start.getTime(), 1);
    if (offset < duration) {
      return getRandomDate(start, end);
    }

    offset -= duration;
  }

  return getRandomDate(ranges[0][0], ranges[0][1]);
}

function getNextDayStart(now) {
  const nextDay = new Date(now);
  nextDay.setDate(nextDay.getDate() + 1);
  nextDay.setHours(0, 0, 0, 0);
  return nextDay;
}

function createRandomDeliveryAt(randomRange, season) {
  const now = new Date();
  const minDeliveryAt = getNextDayStart(now);
  const overallRange = randomRange === "tenYears" ? getTenYearRange(now) : getFiscalYearRange(now);
  const effectiveStart = new Date(Math.max(overallRange.start.getTime(), minDeliveryAt.getTime()));

  if (effectiveStart.getTime() > overallRange.end.getTime()) {
    return toLocalDateTimeValue(minDeliveryAt);
  }

  if (season) {
    const seasonRanges = getSeasonRangesWithin(season, effectiveStart, overallRange.end);
    if (seasonRanges.length > 0) {
      return toLocalDateTimeValue(pickRandomDateFromRanges(seasonRanges));
    }

    if (randomRange === "fiscalYear") {
      const nextSeasonRange = getNextSeasonRangeAfter(season, effectiveStart);
      if (nextSeasonRange) {
        const [nextSeasonStart, nextSeasonEnd] = nextSeasonRange;
        return toLocalDateTimeValue(getRandomDate(nextSeasonStart, nextSeasonEnd));
      }
    }
  }

  return toLocalDateTimeValue(getRandomDate(effectiveStart, overallRange.end));
}

function getLetterTitle(item) {
  return item.title && item.title.trim() ? item.title : "無題の手紙";
}

function getSenderLabel(item) {
  return `${formatDateOnly(item.createdAt)} の私より`;
}

function getArrivalNoticeText(item) {
  return `${formatDateOnly(item.createdAt)} の自分からお手紙が届きました`;
}

function getScheduleLabel(draft) {
  if (draft.deliveryMode === "random") {
    const rangeLabel = draft.deliveryRandomRange === "tenYears" ? "10年間" : "一年間";
    const seasonLabel = {
      spring: "春",
      summer: "夏",
      autumn: "秋",
      winter: "冬",
    }[draft.deliverySeason] || "指定なし";

    return `ランダム配達（${rangeLabel}・${seasonLabel}）`;
  }

  return "日時を指定して配達";
}

function renderDraftSummary(container, draft) {
  if (!container) {
    return;
  }

  container.innerHTML = `
    <div class="summary-card">
      <p class="summary-label">件名</p>
      <p class="summary-value">${escapeHtml(getLetterTitle(draft))}</p>
    </div>
    <div class="summary-card">
      <p class="summary-label">本文</p>
      <p class="summary-value summary-body">${escapeHtml(draft.body || "")}</p>
    </div>
  `;
}

function renderScheduleSummary(container, draft) {
  if (!container) {
    return;
  }

  container.innerHTML = `
    <div class="summary-card">
      <p class="summary-label">配達方法</p>
      <p class="summary-value">${escapeHtml(getScheduleLabel(draft))}</p>
    </div>
  `;
}

function getLocalDateKey(dateLike) {
  const date = new Date(dateLike);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

async function hasSentLetterToday() {
  const firebaseAccount = window.firebaseAccount;
  if (!firebaseAccount) {
    throw new Error("Firebase is not available.");
  }
  return firebaseAccount.hasSentLetterToday();
}

function getLetterState(item, now) {
  return new Date(item.deliveryAt).getTime() <= now ? "delivered" : "pending";
}

function markLetterAsRead(letterId) {
  const nextLetters = loadLetters().map((letter) => {
    if (letter.id !== letterId || letter.readAt) {
      return letter;
    }

    return {
      ...letter,
      readAt: new Date().toISOString(),
    };
  });

  saveLetters(nextLetters);
}

function openLetterDialog(item, dialogElements) {
  if (!dialogElements) {
    return;
  }

  dialogElements.meta.textContent = getSenderLabel(item);
  dialogElements.title.textContent = getLetterTitle(item);
  dialogElements.body.textContent = item.body || "";
  // (Dialog-level reply button removed; dialog-scoped FAB is used instead.)

  dialogElements.dialog.showModal();
  // Add a small floating reply button inside the dialog so it is clickable while modal
  ensureDialogFab(dialogElements.dialog, item.id);
}

function openDeliveredLetterById(letterId) {
  const dialogElements = window.__inboxDialogElements;
  if (!dialogElements) {
    return;
  }

  const letter = loadLetters().find((item) => item.id === letterId);
  if (!letter) {
    return;
  }

  openLetterDialog(letter, dialogElements);
}

function formatMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

function getDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monthKeyFromDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseMonthKey(monthKey) {
  const matched = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!matched) {
    return null;
  }

  const year = Number(matched[1]);
  const month = Number(matched[2]) - 1;
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 0 || month > 11) {
    return null;
  }

  return new Date(year, month, 1);
}

function createHistoryMonthKeys(endDate) {
  const keys = [];
  const current = new Date(HISTORY_START_YEAR, HISTORY_START_MONTH, 1);
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), 1);

  while (current.getTime() <= end.getTime()) {
    keys.push(monthKeyFromDate(current));
    current.setMonth(current.getMonth() + 1);
  }

  return keys;
}

function resolveInitialInboxMonthKey(delivered, monthKeys) {
  if (appState.inboxMonthKey && monthKeys.includes(appState.inboxMonthKey)) {
    return appState.inboxMonthKey;
  }

  if (delivered.length > 0) {
    const lastDelivered = delivered[delivered.length - 1];
    const lastKey = monthKeyFromDate(new Date(lastDelivered.createdAt));
    if (monthKeys.includes(lastKey)) {
      return lastKey;
    }
  }

  return monthKeys[monthKeys.length - 1];
}

function populateHistoryMonthSelect(monthKeys, selectedKey) {
  const monthSelect = document.getElementById("history-month");
  if (!monthSelect) {
    return;
  }

  monthSelect.innerHTML = "";

  monthKeys.forEach((monthKey) => {
    const monthDate = parseMonthKey(monthKey);
    if (!monthDate) {
      return;
    }

    const option = document.createElement("option");
    option.value = monthKey;
    option.textContent = formatMonthLabel(monthDate);
    monthSelect.appendChild(option);
  });

  monthSelect.value = selectedKey;
}

function buildCalendarLetterCard(item, options = {}) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `calendar-letter-card${item.readAt ? "" : " unread"}`;

  button.innerHTML = `
    ${item.readAt ? "" : '<span class="unread-dot" aria-hidden="true"></span>'}
    <p class="calendar-letter-meta">${escapeHtml(getSenderLabel(item))}</p>
    <p class="calendar-letter-title">${escapeHtml(getLetterTitle(item))}</p>
  `;

  button.addEventListener("click", () => {
    openLetterDialog(item, options.dialogElements);
    if (!item.readAt) {
      markLetterAsRead(item.id);
      options.onChange?.();
    }
  });

  return button;
}

function renderCalendarHistory(delivered, options) {
  const container = options.calendarContainer;
  if (!container) {
    return;
  }

  container.innerHTML = "";

  const monthMap = new Map();

  if (options.forceMonthDate) {
    const forcedKey = monthKeyFromDate(options.forceMonthDate);
    monthMap.set(forcedKey, {
      label: formatMonthLabel(options.forceMonthDate),
      monthDate: new Date(options.forceMonthDate.getFullYear(), options.forceMonthDate.getMonth(), 1),
      byDay: new Map(),
    });
  }

  delivered.forEach((item) => {
    const createdDate = new Date(item.createdAt);
    const monthKey = formatMonthKey(createdDate);

    if (options.forceMonthDate && monthKey !== monthKeyFromDate(options.forceMonthDate)) {
      return;
    }

    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, {
        label: formatMonthLabel(createdDate),
        monthDate: new Date(createdDate.getFullYear(), createdDate.getMonth(), 1),
        byDay: new Map(),
      });
    }

    const month = monthMap.get(monthKey);
    const dayKey = getDateKey(createdDate);

    if (!month.byDay.has(dayKey)) {
      month.byDay.set(dayKey, []);
    }

    month.byDay.get(dayKey).push(item);
  });

  const months = [...monthMap.values()].sort((a, b) => a.monthDate.getTime() - b.monthDate.getTime());

  if (months.length === 0) {
    const empty = document.createElement("p");
    empty.className = "calendar-empty";
    empty.textContent = "まだ届いている手紙はありません。";
    container.appendChild(empty);
    return;
  }

  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  months.forEach((month) => {
    const block = document.createElement("section");
    block.className = "month-block";

    const title = document.createElement("h3");
    title.className = "month-title";
    title.textContent = month.label;
    block.appendChild(title);

    const grid = document.createElement("div");
    grid.className = "calendar-grid";

    weekdays.forEach((weekday) => {
      const weekdayCell = document.createElement("div");
      weekdayCell.className = "calendar-weekday";
      weekdayCell.textContent = weekday;
      grid.appendChild(weekdayCell);
    });

    const firstDay = new Date(month.monthDate.getFullYear(), month.monthDate.getMonth(), 1);
    const lastDay = new Date(month.monthDate.getFullYear(), month.monthDate.getMonth() + 1, 0);

    for (let i = 0; i < firstDay.getDay(); i += 1) {
      const blank = document.createElement("div");
      blank.className = "calendar-cell empty";
      grid.appendChild(blank);
    }

    for (let day = 1; day <= lastDay.getDate(); day += 1) {
      const cellDate = new Date(month.monthDate.getFullYear(), month.monthDate.getMonth(), day);
      const cellKey = getDateKey(cellDate);
      const dayLetters = month.byDay.get(cellKey) || [];
      const hasWrittenLetter = options.writtenDateKeys?.has(cellKey) || false;

      const cell = document.createElement("div");
      cell.className = hasWrittenLetter ? "calendar-cell has-written-day" : "calendar-cell";

      const dayNum = document.createElement("p");
      dayNum.className = "calendar-day-number";
      dayNum.textContent = String(day);
      cell.appendChild(dayNum);

      // Check if any letter on this day has a reply
      const hasReply = dayLetters.some((item) => Array.isArray(item.replies) && item.replies.length > 0);
      if (hasReply) {
        const replyBadge = document.createElement("span");
        replyBadge.className = "calendar-reply-badge";
        replyBadge.textContent = "OK";
        cell.appendChild(replyBadge);
      }

      const cards = document.createElement("div");
      cards.className = "calendar-cards";

      dayLetters.forEach((item) => {
        cards.appendChild(
          buildCalendarLetterCard(item, {
            dialogElements: options.dialogElements,
            onChange: options.onChange,
          })
        );
      });

      cell.appendChild(cards);
      grid.appendChild(cell);
    }

    block.appendChild(grid);
    container.appendChild(block);
  });
}

function enqueueArrivalMessages(messages, noticeElement) {
  if (!noticeElement || messages.length === 0) {
    return;
  }

  window.__arrivalQueue = window.__arrivalQueue || [];
  window.__arrivalQueue.push(...messages);

  if (!window.__arrivalPlaying) {
    playArrivalQueue(noticeElement);
  }
}

function playArrivalQueue(noticeElement) {
  if (!window.__arrivalQueue || window.__arrivalQueue.length === 0) {
    noticeElement.innerHTML = "";
    noticeElement.hidden = true;
    noticeElement.classList.remove("is-visible");
    window.__arrivalPlaying = false;
    return;
  }

  window.__arrivalPlaying = true;
  const nextMessage = window.__arrivalQueue.shift();

  renderArrivalNotice(noticeElement, nextMessage);
  noticeElement.hidden = false;
  noticeElement.classList.add("is-visible");

  window.setTimeout(() => {
    noticeElement.classList.remove("is-visible");
    window.setTimeout(() => playArrivalQueue(noticeElement), 260);
  }, 2400);
}

function renderArrivalNotice(noticeElement, arrivalItem) {
  noticeElement.innerHTML = "";

  const content = document.createElement("div");
  content.className = "arrival-notice-content";

  const text = document.createElement("p");
  text.className = "arrival-notice-text";
  text.textContent = arrivalItem.text;

  const actions = document.createElement("div");
  actions.className = "arrival-notice-actions";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "arrival-notice-button btn-secondary";
  button.textContent = "手紙を読む";
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    openDeliveredLetterById(arrivalItem.letterId);
  });

  actions.appendChild(button);
  content.appendChild(text);
  content.appendChild(actions);
  noticeElement.appendChild(content);
}

function renderInboxView() {
  const calendarContainer = document.getElementById("calendar-months");
  const nowTime = document.getElementById("now-time");
  const arrivalNotice = document.getElementById("arrival-notice");
  const dialog = document.getElementById("letter-dialog");
  const dialogTitle = document.getElementById("dialog-title");
  const dialogBody = document.getElementById("dialog-body");
  const dialogMeta = document.getElementById("dialog-meta");

  if (!calendarContainer || !dialog || !dialogTitle || !dialogBody || !dialogMeta) {
    return;
  }

  const letters = loadLetters()
    .map((item) => ({
      ...item,
      readAt: item.readAt || null,
      notifiedAt: item.notifiedAt || null,
    }))
    .sort((a, b) => new Date(a.deliveryAt).getTime() - new Date(b.deliveryAt).getTime());

  const now = Date.now();
  const updatedLetters = [];
  const arrivalMessages = [];

  letters.forEach((item) => {
    const state = getLetterState(item, now);
    if (state === "delivered" && !item.notifiedAt) {
      arrivalMessages.push({
        text: getArrivalNoticeText(item),
        letterId: item.id,
      });
      updatedLetters.push({
        ...item,
        notifiedAt: new Date().toISOString(),
      });
      return;
    }

    updatedLetters.push(item);
  });

  if (arrivalMessages.length > 0) {
    saveLetters(updatedLetters);
    enqueueArrivalMessages(arrivalMessages, arrivalNotice);
  }

  const delivered = updatedLetters
    .filter((item) => getLetterState(item, now) === "delivered")
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const writtenDateKeys = new Set(
    updatedLetters.map((item) => getDateKey(new Date(item.createdAt)))
  );

  const historyMonthKeys = createHistoryMonthKeys(new Date());
  const selectedMonthKey = resolveInitialInboxMonthKey(delivered, historyMonthKeys);
  const selectedMonthDate = parseMonthKey(selectedMonthKey) || new Date();
  appState.inboxMonthKey = selectedMonthKey;

  populateHistoryMonthSelect(historyMonthKeys, selectedMonthKey);

  const deliveredInSelectedMonth = delivered.filter((item) => {
    return monthKeyFromDate(new Date(item.createdAt)) === selectedMonthKey;
  });

  if (nowTime) {
    nowTime.textContent = new Intl.DateTimeFormat("ja-JP", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date());
  }

  const dialogElements = {
    dialog,
    title: dialogTitle,
    body: dialogBody,
    meta: dialogMeta,
  };

  window.__inboxDialogElements = dialogElements;

  renderCalendarHistory(deliveredInSelectedMonth, {
    calendarContainer,
    dialogElements,
    forceMonthDate: selectedMonthDate,
    writtenDateKeys,
    onChange: () => renderInboxView(),
  });
}

function renderWriteView() {
  const titleInput = document.getElementById("letter-title");
  const bodyInput = document.getElementById("letter-body");
  const draft = loadDraft();

  if (titleInput) {
    titleInput.value = draft.title || "";
  }

  if (bodyInput) {
    bodyInput.value = draft.body || "";
  }
}

function renderScheduleView() {
  const draft = loadDraft();
  if (!draft.body) {
    showView("write", { updateHash: true });
    return;
  }

  const summary = document.getElementById("draft-summary");
  const modeSelect = document.getElementById("delivery-mode");
  const randomRangeSelect = document.getElementById("delivery-random-range");
  const seasonSelect = document.getElementById("delivery-season");
  const deliveryInput = document.getElementById("delivery-at");

  renderDraftSummary(summary, draft);

  if (deliveryInput) {
    deliveryInput.min = toLocalDateTimeValue(new Date());
    deliveryInput.value = draft.deliveryAt || toLocalDateTimeValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
  }

  if (modeSelect) {
    modeSelect.value = draft.deliveryMode || "fixed";
  }

  if (randomRangeSelect) {
    randomRangeSelect.value = draft.deliveryRandomRange || "fiscalYear";
  }

  if (seasonSelect) {
    seasonSelect.value = draft.deliverySeason || "";
  }

  syncScheduleVisibility();
}

function syncScheduleVisibility() {
  const modeSelect = document.getElementById("delivery-mode");
  const randomRangeSelect = document.getElementById("delivery-random-range");
  const seasonSelect = document.getElementById("delivery-season");
  const fixedFields = document.getElementById("fixed-delivery-fields");
  const randomFields = document.getElementById("random-delivery-fields");
  const seasonFields = document.getElementById("delivery-season-fields");
  const deliveryInput = document.getElementById("delivery-at");

  const isRandom = modeSelect?.value === "random";

  if (fixedFields) fixedFields.hidden = isRandom;
  if (randomFields) randomFields.hidden = !isRandom;
  if (deliveryInput) {
    deliveryInput.disabled = isRandom;
    deliveryInput.required = !isRandom;
  }
  if (randomRangeSelect) randomRangeSelect.disabled = !isRandom;
  if (seasonFields) seasonFields.hidden = !isRandom;
  if (seasonSelect) seasonSelect.disabled = !isRandom;
}

function renderSendView() {
  const draft = loadDraft();
  if (!draft.body) {
    showView("write", { updateHash: true });
    return;
  }

  const draftSummary = document.getElementById("send-draft-summary");
  const scheduleSummary = document.getElementById("send-summary");
  const sendButton = document.getElementById("send-letter-btn");
  const sendMessage = document.getElementById("send-message");

  renderDraftSummary(draftSummary, draft);
  renderScheduleSummary(scheduleSummary, draft);

  if (sendButton) {
    sendButton.disabled = true;
  }
  if (sendMessage) {
    sendMessage.textContent = "今日の送信状況を確認しています...";
  }

  const firebaseAccount = window.firebaseAccount;
  if (!firebaseAccount) {
    if (sendMessage) {
      sendMessage.textContent = "Firebaseに接続できません。ページを再読み込みしてください。";
    }
    return;
  }

  void (async () => {
    try {
      await firebaseAccount.authReady;
      if (!firebaseAccount.getCurrentUser()) {
        if (sendButton) {
          sendButton.disabled = false;
        }
        if (sendMessage) {
          sendMessage.textContent = "";
        }
        return;
      }

      const sentToday = await hasSentLetterToday();
      if (sendButton) {
        sendButton.disabled = sentToday;
      }
      if (sendMessage) {
        sendMessage.textContent = sentToday ? "今日はすでに手紙を送っています。次は明日送れます。" : "";
      }
    } catch (error) {
      console.error("Firebase daily letter check failed:", error);
      if (sendButton) {
        sendButton.disabled = true;
      }
      if (sendMessage) {
        sendMessage.textContent = "Firebaseから今日の送信状況を確認できません。ネットワークを確認してください。";
      }
    }
  })();
}

function showAlreadySentToday(sendButton, sendMessage) {
  if (sendButton) {
    sendButton.disabled = true;
  }
  if (sendMessage) {
    sendMessage.textContent = "今日はすでに手紙を送っています。次は明日送れます。";
  }
}

// ============ Reply Functionality ============

function ensureReplyDialog() {
  let dlg = document.getElementById("reply-dialog");
  if (dlg) return dlg;

  dlg = document.createElement("dialog");
  dlg.id = "reply-dialog";

  dlg.innerHTML = `
    <form id="reply-form" method="dialog" class="reply-form">
      <div class="dialog-card">
        <div class="panel-head"><h3>手紙への返信</h3></div>

        <div class="summary-card">
          <p class="summary-label">原文</p>
          <p id="reply-original" class="summary-value summary-body" style="max-height:220px;overflow:auto;"></p>
        </div>

        <div class="form-grid">
          <label for="reply-body">返信内容</label>
          <textarea id="reply-body" rows="6" style="width:100%;"></textarea>
          <p id="reply-message" class="form-message"></p>
        </div>

        <div class="form-actions">
          <button id="reply-cancel" type="button" class="btn-secondary">キャンセル</button>
          <button id="reply-save" type="submit" class="btn-primary">保存</button>
        </div>
      </div>
    </form>
  `;

  document.body.appendChild(dlg);

  const form = dlg.querySelector("#reply-form");
  const original = dlg.querySelector("#reply-original");
  const textarea = dlg.querySelector("#reply-body");
  const message = dlg.querySelector("#reply-message");
  const cancel = dlg.querySelector("#reply-cancel");

  let currentTargetId = null;

  function populateSelect(preselectId) {
    const letters = loadLetters()
      .filter((l) => new Date(l.deliveryAt).getTime() <= Date.now())
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    currentTargetId = preselectId || (letters.length > 0 ? letters[0].id : null);
    updateOriginal();
  }

  function updateOriginal() {
    const letter = loadLetters().find((x) => x.id === currentTargetId);
    original.textContent = letter ? letter.body || "(本文なし)" : "(返信先が選ばれていません)";
    if (letter && Array.isArray(letter.replies) && letter.replies.length > 0) {
      original.textContent += "\n\n[この手紙には既に返信があります。追加の返信はできません。]";
    }
  }

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    message.textContent = "";
    const targetId = currentTargetId;
    const body = String(textarea.value || "").trim();
    if (!body) {
      message.textContent = "返信本文は必須です。";
      return;
    }

    if (!targetId) {
      message.textContent = "返信先が見つかりませんでした。";
      return;
    }

    saveReplyToLetter(targetId, body);
    dlg.close();
  });

  cancel.addEventListener("click", () => dlg.close());

  dlg.addEventListener("close", () => {
    textarea.value = "";
    message.textContent = "";
  });

  // Expose helper to populate when opening
  dlg.populateSelect = populateSelect;
  dlg.setSelected = (id) => {
    populateSelect(id);
  };

  return dlg;
}

function openReplyDialogForLetter(letter) {
  const id = letter && typeof letter === "object" ? letter.id : String(letter || "");
  const letters = loadLetters();
  const target = letters.find((l) => l.id === id);
  if (!target) {
    alert("対象の手紙が見つかりませんでした。");
    return;
  }

  // If there are replies, show history; otherwise open reply editor
  if (Array.isArray(target.replies) && target.replies.length > 0) {
    openReplyHistoryForLetter(target);
    return;
  }

  const dlg = ensureReplyDialog();
  dlg.populateSelect(id);
  dlg.showModal();
}

// ============ Reply History Dialog ============

function ensureReplyHistoryDialog() {
  let dlg = document.getElementById("reply-history-dialog");
  if (dlg) return dlg;

  dlg = document.createElement("dialog");
  dlg.id = "reply-history-dialog";

  dlg.innerHTML = `
    <div class="dialog-card">
      <div class="panel-head"><h3>返信履歴</h3></div>
      <div id="reply-history-list" class="summary-card" style="max-height:260px;overflow:auto;"></div>
      <div class="form-actions" style="margin-top:12px;justify-content:space-between;">
        <button id="reply-history-close" type="button" class="btn-secondary">閉じる</button>
        <button id="reply-history-reply" type="button" class="btn-primary">返信する</button>
      </div>
    </div>
  `;

  document.body.appendChild(dlg);

  const closeBtn = dlg.querySelector("#reply-history-close");
  const replyBtn = dlg.querySelector("#reply-history-reply");
  const list = dlg.querySelector("#reply-history-list");

  closeBtn.addEventListener("click", () => dlg.close());
  replyBtn.addEventListener("click", () => {
    const id = dlg.currentTargetId;
    dlg.close();
    if (id) {
      openReplyDialogForLetter({ id });
    }
  });

  dlg.refresh = (id) => {
    dlg.currentTargetId = id;
    list.innerHTML = "";
    const letter = loadLetters().find((l) => l.id === id);
    if (!letter || !Array.isArray(letter.replies) || letter.replies.length === 0) {
      const p = document.createElement("p");
      p.textContent = "返信はまだありません。";
      list.appendChild(p);
      // enable reply button when no replies exist
      replyBtn.disabled = false;
      return;
    }

    letter.replies
      .slice()
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .forEach((r) => {
        const item = document.createElement("div");
        item.style.padding = "8px";
        item.style.borderBottom = "1px solid #eee";
        const meta = document.createElement("div");
        meta.style.fontSize = "12px";
        meta.style.color = "#666";
        meta.textContent = new Intl.DateTimeFormat("ja-JP", { dateStyle: "short", timeStyle: "short" }).format(new Date(r.createdAt));
        const body = document.createElement("div");
        body.style.whiteSpace = "pre-wrap";
        body.style.marginTop = "6px";
        body.textContent = r.body || "";
        item.appendChild(meta);
        item.appendChild(body);
        list.appendChild(item);
      });
      // disable reply button if replies already exist (only one reply allowed)
      replyBtn.disabled = true;
  };

  return dlg;
}

function openReplyHistoryForLetter(letter) {
  const dlg = ensureReplyHistoryDialog();
  dlg.refresh(letter.id);
  dlg.showModal();
}

function refreshReplyHistoryIfOpen(letterId) {
  const dlg = document.getElementById("reply-history-dialog");
  if (dlg && dlg.currentTargetId === letterId && typeof dlg.refresh === "function") {
    dlg.refresh(letterId);
  }
}

function openReplyDialog() {
  const dlg = ensureReplyDialog();
  dlg.populateSelect();
  dlg.showModal();
}

function saveReplyToLetter(letterId, replyBody) {
  const letters = loadLetters();
  const idx = letters.findIndex((l) => l.id === letterId);
  if (idx === -1) {
    alert("返信先の手紙が見つかりませんでした。");
    return false;
  }
  // Enforce single reply per letter
  if (Array.isArray(letters[idx].replies) && letters[idx].replies.length > 0) {
    alert("この手紙には既に返信が行われています。返信は1回までです。");
    return false;
  }

  const reply = {
    id: crypto.randomUUID(),
    body: replyBody,
    createdAt: new Date().toISOString(),
  };

  letters[idx].replies = [reply];
  saveLetters(letters);

  // If on inbox, re-render to reflect any UI changes
  if (appState.activeView === "inbox") {
    renderInboxView();
  }

  // Refresh open reply history dialog if it's showing this letter
  refreshReplyHistoryIfOpen(letters[idx].id);

  return true;
}

function ensureInboxFab() {
  const existing = document.getElementById("inbox-reply-fab");
  if (existing) return existing;

  const btn = document.createElement("button");
  btn.id = "inbox-reply-fab";
  btn.type = "button";
  btn.title = "手紙に返信する";
  btn.innerHTML = "✉️";
  btn.style.position = "fixed";
  btn.style.right = "16px";
  btn.style.bottom = "16px";
  btn.style.width = "48px";
  btn.style.height = "48px";
  btn.style.borderRadius = "24px";
  btn.style.border = "none";
  btn.style.background = "#ff8fa3";
  btn.style.color = "#fff";
  btn.style.boxShadow = "0 2px 8px rgba(0,0,0,0.2)";
  btn.style.cursor = "pointer";
  btn.style.zIndex = 9999;

  btn.addEventListener("click", () => {
    openReplyDialog();
  });

  document.body.appendChild(btn);
  return btn;
}

function removeInboxFab() {
  const existing = document.getElementById("inbox-reply-fab");
  if (existing) existing.remove();
}

function ensureDialogFab(dialog, letterId) {
  if (!dialog) return null;
  removeDialogFab();

  const btn = document.createElement("button");
  btn.id = "dialog-reply-fab";
  btn.type = "button";
  btn.title = "返信する";
  btn.innerHTML = "✉️";
  btn.style.position = "absolute";
  btn.style.right = "12px";
  btn.style.bottom = "12px";
  btn.style.width = "44px";
  btn.style.height = "44px";
  btn.style.borderRadius = "22px";
  btn.style.border = "none";
  btn.style.background = "#ff8fa3";
  btn.style.color = "#fff";
  btn.style.boxShadow = "0 2px 8px rgba(0,0,0,0.2)";
  btn.style.cursor = "pointer";
  btn.style.zIndex = 2147483647;

  btn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    openReplyDialogForLetter({ id: letterId });
  });

  // Ensure the dialog is positioned relatively so absolute works
  if (getComputedStyle(dialog).position === "static") {
    dialog.style.position = "relative";
  }

  dialog.appendChild(btn);
  return btn;
}

function removeDialogFab() {
  const existing = document.getElementById("dialog-reply-fab");
  if (existing) existing.remove();
}


function renderActiveView() {
  switch (appState.activeView) {
    case "home":
      return;
    case "write":
      renderWriteView();
      return;
    case "schedule":
      renderScheduleView();
      return;
    case "send":
      renderSendView();
      return;
    case "inbox":
      renderInboxView();
      return;
    default:
      return;
  }
}

function getViewFromHash() {
  const rawHash = window.location.hash.replace(/^#/, "");
  return VIEW_NAMES.includes(rawHash) ? rawHash : "home";
}

function showView(viewName, options = {}) {
  const normalized = VIEW_NAMES.includes(viewName) ? viewName : "home";

  if ((normalized === "schedule" || normalized === "send") && !loadDraft().body) {
    showView("write", options);
    return;
  }

  appState.activeView = normalized;

  document.querySelectorAll(".app-view").forEach((view) => {
    const isActive = view.dataset.view === normalized;
    view.hidden = !isActive;
    view.classList.toggle("is-active", isActive);
  });

  if (options.updateHash !== false) {
    appState.suppressNextHashChange = true;
    window.location.hash = normalized === "home" ? "" : normalized;
  }

  renderActiveView();

}

function initApp() {
  prepareBgmAudio();
  prepareDecisionButtonAudio();
  playBgmAudio();

  document.getElementById("delivery-mode")?.addEventListener("change", () => {
    syncScheduleVisibility();
  });

  document.getElementById("delivery-random-range")?.addEventListener("change", () => {
    syncScheduleVisibility();
  });

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    playBgmAudio();

    const target = event.target;
    const useCursorMoveSound = shouldPlayCursorMoveSound(target);
    if (useCursorMoveSound) {
      playCursorMoveMedia();
    }

    const navTarget = target.closest("[data-nav-target]");
    if (!navTarget) {
      if (!useCursorMoveSound && shouldPlayDecisionButtonSound(target)) {
        playDecisionButtonMedia();
      }

      return;
    }

    if (!useCursorMoveSound && shouldPlayDecisionButtonSound(target)) {
      playDecisionButtonMedia();
    }

    event.preventDefault();
    showView(navTarget.dataset.navTarget || "home");
  });

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) {
      return;
    }

    if (form.id === "draft-form") {
      event.preventDefault();
      const titleInput = document.getElementById("letter-title");
      const bodyInput = document.getElementById("letter-body");
      const message = document.getElementById("form-message");
      const title = String(titleInput?.value || "").trim();
      const body = String(bodyInput?.value || "").trim();

      if (!body) {
        if (message) message.textContent = "本文は必須です。";
        return;
      }

      saveDraft({ title, body });
      showView("schedule");
      return;
    }

    if (form.id === "schedule-form") {
      event.preventDefault();
      const modeSelect = document.getElementById("delivery-mode");
      const randomRangeSelect = document.getElementById("delivery-random-range");
      const seasonSelect = document.getElementById("delivery-season");
      const deliveryInput = document.getElementById("delivery-at");
      const deliveryMode = String(modeSelect?.value || "fixed");
      const deliveryRandomRange = String(randomRangeSelect?.value || "fiscalYear");
      const deliverySeason = String(seasonSelect?.value || "");
      const deliveryAt = String(deliveryInput?.value || "");

      if (deliveryMode === "fixed" && !deliveryAt) {
        return;
      }

      saveDraft({
        deliveryMode,
        deliveryRandomRange: deliveryMode === "random" ? deliveryRandomRange : "fiscalYear",
        deliverySeason: deliveryMode === "random" ? deliverySeason : "",
        deliveryAt: deliveryMode === "fixed" ? deliveryAt : "",
      });

      showView("send");
    }
  });

  document.getElementById("send-letter-btn")?.addEventListener("click", async () => {
    const currentDraft = loadDraft();
    if (!currentDraft.body) {
      return;
    }

    const sendMessage = document.getElementById("send-message");
    const firebaseAccount = window.firebaseAccount;
    if (!firebaseAccount) {
      if (sendMessage) {
        sendMessage.textContent = "Firebaseに接続できません。ページを再読み込みしてください。";
      }
      return;
    }

    await firebaseAccount.authReady;
    if (!firebaseAccount.getCurrentUser()) {
      if (sendMessage) {
        sendMessage.textContent = "ホーム右上の「Firebaseアカウント設定」からログインしてください。";
      }
      return;
    }

    const sendButton = document.getElementById("send-letter-btn");
    if (sendButton) {
      sendButton.disabled = true;
    }
    try {
      if (await hasSentLetterToday()) {
        showAlreadySentToday(sendButton, sendMessage);
        return;
      }
    } catch (error) {
      console.error("Firebase daily letter check failed:", error);
      if (sendMessage) {
        sendMessage.textContent = "Firebaseから今日の送信状況を確認できません。ネットワークを確認してください。";
      }
      return;
    }

    const deliveryMode = currentDraft.deliveryMode || "fixed";
    const deliveryRandomRange = currentDraft.deliveryRandomRange || "fiscalYear";
    const deliverySeason = currentDraft.deliverySeason || "";
    const deliveryAt = deliveryMode === "random"
      ? createRandomDeliveryAt(deliveryRandomRange, deliverySeason)
      : currentDraft.deliveryAt || toLocalDateTimeValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));

    if (typeof window.playDeliveryAnimation === "function") {
      await window.playDeliveryAnimation(currentDraft);
    }

    const letters = loadLetters();
    const letter = {
      id: "",
      title: currentDraft.title || "",
      body: currentDraft.body,
      deliveryAt,
      deliveryMode,
      deliveryRandomRange: deliveryMode === "random" ? deliveryRandomRange : "",
      deliverySeason: deliveryMode === "random" ? deliverySeason : "",
      createdAt: new Date().toISOString(),
      readAt: null,
      notifiedAt: null,
    };

    try {
      letter.id = await firebaseAccount.saveLetter({
        createdAt: letter.createdAt,
        deliveryAt: letter.deliveryAt,
        body: letter.body,
      });
    } catch (error) {
      console.error("Firebase letter save failed:", error);
      if (error?.code === "letter/already-sent-today") {
        showAlreadySentToday(sendButton, sendMessage);
      } else if (sendMessage) {
        sendMessage.textContent = "Firebaseへの保存に失敗しました。ログイン状態とFirestoreのルールを確認してください。";
      }
      if (error?.code !== "letter/already-sent-today" && sendButton) {
        sendButton.disabled = false;
      }
      return;
    }

    letters.push(letter);
    saveLetters(letters);
    clearDraft();

    if (sendButton) {
      sendButton.disabled = true;
      sendButton.textContent = "送信しました";
    }
    if (sendMessage) {
      sendMessage.textContent = "手紙を送信しました。閲覧ノートへ移動します。";
    }

    window.setTimeout(() => {
      showView("inbox");
    }, 400);
  });

  document.getElementById("refresh-btn")?.addEventListener("click", () => {
    if (appState.activeView === "inbox") {
      renderInboxView();
    }
  });

  document.getElementById("history-month")?.addEventListener("change", (event) => {
    const select = event.target;
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }

    appState.inboxMonthKey = select.value;
    if (appState.activeView === "inbox") {
      renderInboxView();
    }
  });

  document.getElementById("letter-dialog")?.addEventListener("close", () => {
    removeDialogFab();
    if (appState.activeView === "inbox") {
      renderInboxView();
    }
  });

  window.addEventListener("hashchange", () => {
    if (appState.suppressNextHashChange) {
      appState.suppressNextHashChange = false;
      return;
    }

    showView(getViewFromHash(), { updateHash: false });
  });

  const initialView = getViewFromHash();
  showView(initialView, { updateHash: false });

  window.setInterval(() => {
    if (appState.activeView === "inbox") {
      renderInboxView();
    }
    if (appState.activeView === "send") {
      renderSendView();
    }
  }, 30000);
}

document.addEventListener("DOMContentLoaded", initApp);
