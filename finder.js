(() => {
  "use strict";

  const THREAD = '[data-thread-find-target="conversation"]';
  const UNIT = '[data-chatgpt-search-unit-key$=":user"]';
  const USER = '[data-message-author-role="user"], [data-author-role="user"], [data-testid="user-message"]';
  const TURN = '[data-turn="user"], [data-turn-role="user"]';
  const TARGET = `${UNIT}, ${USER}, ${TURN}`;
  const ASSISTANT = '[data-chatgpt-search-unit-key$=":assistant"], [data-message-author-role="assistant"]';
  const ITEM = '[data-turn-key], [data-testid^="conversation-turn-"], [data-turn-id]';
  const LABEL = 'h5, h6, [role="heading"], [aria-label="Edit message"]';
  const HIDDEN = '[hidden], [aria-hidden="true"], [inert], dialog, [role="dialog"]';
  const HOVER_EXIT_DELAY = 500;
  const JUMP_GAP = 24; // Clear the shadow below ChatGPT's header.
  const ROW = 36;
  const RECENT_LIMIT = 25;

  // Keep ChatGPT's styles and event targets separate from ChatGPT Finder.
  const host = document.createElement("div");
  host.id = "chatgpt-finder";
  const root = host.attachShadow({ mode: "open" });
  function element(tag, parent) {
    const node = document.createElement(tag);
    parent.append(node);
    return node;
  }

  element("style", root).textContent = `
    :host {
      all: initial;
      position: fixed;
      top: 50%;
      right: 11px;
      transform: translateY(-50%);
      z-index: 2147483600;
      color-scheme: light dark;
      font: 14px/1.4 system-ui, -apple-system, sans-serif;
      color: var(--text-primary, light-dark(#262626, #ececec));
      --hover: light-dark(#0000000d, #ffffff14);
    }
    :host-context(html.dark), :host-context([data-theme="dark"]), :host-context(html[style*="color-scheme: dark"]) { color-scheme: dark }
    :host-context(html.light), :host-context([data-theme="light"]), :host-context(html[style*="color-scheme: light"]) { color-scheme: light }
    [hidden] { display: none }
    nav { position: relative; width: 36px }
    button {
      all: unset;
      box-sizing: border-box;
      display: block;
      width: 100%;
      cursor: pointer;
      border-radius: 10px;
    }
    button:focus-visible { outline: 2px solid currentColor; outline-offset: -2px }
    nav > button { height: 32px; padding-inline: 6px }
    nav > button::before {
      content: "";
      display: block;
      height: 3px;
      border-radius: 2px;
      background: #BDBDBD;
    }
    nav > button[aria-pressed="true"]::before {
      background: #8953ee;
    }
    aside {
      --inset: 10px;
      --outline-color: #B7A7D4;
      --extra: 0px;
      --page-height: min(var(--full-height), ${11 * ROW}px, round(down, max(${ROW}px, 100dvh - 96px - var(--extra)), ${ROW}px));
      position: absolute;
      right: 100%;
      top: 50%;
      transform: translateY(calc(-33px - (var(--page-height) + var(--extra)) / 2));
      width: min(390px, calc(100vw - 64px));
      box-sizing: border-box;
      padding: 8px 4px 8px 7px;
      background: var(--bg-elevated-primary, light-dark(#fafafa, #2f2f2f));
      border: 1px solid var(--outline-color);
      border-radius: 16px;
      box-shadow: 0 5px 24px #0002;
    }
    header { display: flex; align-items: center; gap: 7px; padding: 2px 8px 8px 0 }
    header input, header button { height: 38px }
    header button:disabled { opacity: .5; cursor: default }
    header button {
      display: flex; align-items: center; justify-content: center;
      width: auto; font-size: 12px; white-space: nowrap;
      padding: 0 7px; background: var(--hover);
    }
    header button:first-of-type { min-width: 88px }
    header button:last-of-type { min-width: 62px }
    output { font-size: 12px; line-height: 1; opacity: .75; white-space: nowrap; font-variant-numeric: tabular-nums }
    input {
      display: block;
      flex: 1; min-width: 0;
      margin: 0;
      padding: 8px var(--inset);
      box-sizing: border-box;
      background: var(--hover);
      color: inherit;
      border: 0;
      border-radius: 10px;
      font: inherit;
    }
    input::placeholder { color: light-dark(#686868, #b8b8b8) }
    input:focus, header button:active, header button[data-loading] {
      outline: 1px solid var(--outline-color);
      outline-offset: -1px;
    }
    p { margin: 0; padding: 8px 10px; opacity: .7 }
    section {
      min-height: calc(var(--page-height) / 2);
      max-height: var(--page-height);
      scroll-snap-type: y mandatory;
      overflow-y: auto;
      overscroll-behavior: contain;
      overflow-anchor: none;
      scrollbar-gutter: stable;
    }
    section::-webkit-scrollbar { width: 9px }
    section::-webkit-scrollbar-thumb {
      background: light-dark(#b6b6b6, #858585);
      border: 2px solid transparent;
      background-clip: padding-box;
      border-radius: 8px;
    }
    section button {
      content-visibility: auto;
      height: ${ROW}px;
      scroll-snap-align: start;
      border-block: 3px solid transparent;
      background-clip: padding-box;
      padding-inline: var(--inset);
      display: flex;
      gap: 8px;
      align-items: center;
    }
    section button:hover, section button[aria-current] { background-color: var(--hover) }
    section button[aria-current] { box-shadow: inset 0 0 0 1px var(--outline-color) }
    small {
      flex: 0 0 var(--number-width);
      min-width: 0;
      text-align: right;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      opacity: .65;
    }
    /* Keep 9 centered over 10 even when the column also fits 100. */
    small.single-digit {
      box-sizing: border-box;
      padding-inline-start: max(0px, var(--number-width) - 2ch);
      text-align: center;
    }
    mark { background: #EDE5FC; color: #352944; border-radius: 3px }
    span { text-align: left; white-space: nowrap; text-overflow: ellipsis; overflow: hidden }
    @media (max-width: 640px) {
      :host { right: 2px }
      nav { width: 20px }
      nav > button { padding-inline: 4px }
    }
    @media (max-width: 435px) {
      aside { --extra: 45px; width: calc(100vw - 30px) }
      header { flex-wrap: wrap }
      header input { flex: 0 0 100% }
      output { flex: 1; text-align: center }
    }
  `;

  const rail = element("nav", root);
  rail.hidden = true;
  rail.ariaLabel = "Conversation questions";
  const trigger = element("button", rail);
  trigger.ariaLabel = "Show conversation questions";
  trigger.ariaExpanded = "false";
  trigger.ariaPressed = "false";
  const menu = element("aside", rail);
  menu.hidden = true;
  const header = element("header", menu);
  const filter = element("input", header);
  const count = element("output", header);
  const recent = element("button", header);
  const load = element("button", header);
  recent.textContent = "Load Last 25";
  load.textContent = "Load All";
  count.ariaLabel = "Questions";
  filter.type = "search";
  filter.placeholder = "Filter prompts...";
  filter.ariaLabel = "Filter prompts";
  const viewport = element("section", menu);
  const list = element("div", viewport);
  const empty = element("p", viewport);
  empty.textContent = "No matching prompts";
  empty.setAttribute("role", "status");
  let results = [];
  let query = "";
  let conversation = "";
  let savedRoute;
  let previousRouteNodes = new WeakSet();
  let lastThread;
  let nextKey = 0;
  let loader;
  let recentOnly = false;
  let jumpTimer;
  let jumpKey;
  let head;
  let tail;
  let turns = [];
  let mounted = [];
  let scroller;
  let reverseScroll = false;
  let active = -1;
  let hoverTimer;
  let frame;
  let dirty = true;
  let layoutChanged = true;

  function readPrompt(target) {
    const turn = target.closest(`[data-turn], ${ITEM}, article`) || target;
    const unit = target.closest(UNIT) || target.querySelector(UNIT) || target;
    const message = target.matches(USER) ? target : unit.querySelector(USER) || unit;
    const parts = [...message.querySelectorAll("[data-search-result-target]")].filter(node =>
      !node.closest(HIDDEN) && !node.parentElement.closest("[data-search-result-target]"));
    const text = (parts.length ? parts.map(node => node.textContent).join(" ") : message.textContent)
      .trim().replace(/\s+/g, " ");
    const title = (message.matches(USER) || parts.length ? text : text.replace(/^You said\s*:\s*/i, "")) ||
      message.querySelector("img[alt]")?.alt || "Attachment";
    const turnId = turn.dataset.turnId || turn.dataset.turnKey;
    const identity = message.dataset.messageId || unit.dataset.chatgptSearchUnitKey || turnId;
    return { identity, turnId, node: target, title, offset: 0 };
  }

  function scrollTopEdge() {
    return scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top + scroller.clientTop;
  }

  function scrollPosition() {
    const range = scroller.scrollHeight - scroller.clientHeight;
    return scroller.scrollTop + (reverseScroll ? range : 0);
  }

  // Missing DOM rows mean "unmounted", not "deleted". Keep an ordered, tab-local
  // index until the conversation changes. Drop references to detached elements.
  function indexPrompts(nodes) {
    const origin = scrollPosition() - scrollTopEdge();
    const byId = new Map();
    const byNode = new Map();
    const byPosition = new Map();
    const fresh = [];
    const seen = new Set();
    let changed = false;
    let shift;
    for (const item of turns) {
      // A turn may remount before its inner message has an ID. Keep both
      // identifiers so either representation resolves to the same question.
      if (item.identity) byId.set(item.identity, item);
      if (item.turnId) byId.set(item.turnId, item);
      if (item.node) byNode.set(item.node, item);
      if (!item.identity) byPosition.set(Math.round(item.offset), item);
      item.node = null;
    }
    for (const node of nodes) {
      const data = readPrompt(node);
      data.offset = node.getBoundingClientRect().top + origin;
      let item = data.identity && byId.get(data.identity);
      // Virtual lists can reuse a DOM element for an entirely different question.
      // Prefer the message ID, then match anonymous rows by position and text.
      const prior = byNode.get(node);
      if (!item && data.turnId) {
        const pending = byId.get(data.turnId);
        if (pending?.identity === data.turnId) item = pending;
      }
      if (!item && !data.identity) {
        const candidate = byPosition.get(Math.round(data.offset));
        if (candidate?.title === data.title && !seen.has(candidate)) item = candidate;
      }
      if (!item && prior && !prior.identity && (Math.abs(prior.offset - data.offset) < 1 ||
          (prior.title === data.title && (!loader || data.identity)))) item = prior;
      if (item && seen.has(item)) continue;
      if (item) {
        shift ??= data.offset - item.offset;
        if (item.title !== data.title) changed = true;
        Object.assign(item, data);
      } else {
        item = { ...data, key: ++nextKey };
        if (data.identity) byId.set(data.identity, item);
        fresh.push(item);
      }
      seen.add(item);
    }
    mounted = [...seen];
    // A new page of history can replace every mounted row at once. Without
    // an overlapping message, use the added height to locate the previous batch.
    if (loader?.seeking) {
      const range = scrollRange();
      shift ??= Math.max(0, range - loader.range);
      loader.range = range;
    }
    if (shift) {
      for (const item of turns) if (!item.node) item.offset += shift;
    }
    if (!fresh.length) return changed;
    // Merge new turns by logical position without reordering known prompts when
    // the page temporarily collapses a spacer or recycles its message wrappers.
    const merged = [];
    let i = 0;
    for (const item of turns) {
      while (i < fresh.length && fresh[i].offset < item.offset) merged.push(fresh[i++]);
      merged.push(item);
    }
    turns = merged.concat(fresh.slice(i));
    return true;
  }

  function screenY(item, top, position) {
    return item.node ? item.node.getBoundingClientRect().top : top + item.offset - position;
  }

  function normalize(value) {
    return value.trim().replace(/\s+/g, " ").toLowerCase();
  }

  function matchingIndices(term, first) {
    const indices = [];
    for (let i = first; i < turns.length; i++) {
      if (!term || turns[i].title.toLowerCase().includes(term)) indices.push(i);
    }
    return indices;
  }

  function preview(index, term) {
    const full = turns[index].title;
    // Keep a match visible even when it's deep inside a long prompt.
    const at = term ? full.toLowerCase().indexOf(term) : -1;
    const start = at > 20 ? at - 8 : 0;
    const title = (start ? "…" : "") + full.slice(start, start + 280);
    return { index, title,
      match: at - start + (start ? 1 : 0), length: term.length };
  }

  function refreshList(anchor) {
    query = normalize(filter.value);
    // Keep older entries in memory so Load All can restore the full list.
    const total = recentOnly ? Math.min(RECENT_LIMIT, turns.length) : turns.length;
    results = matchingIndices(query, turns.length - total);
    count.textContent = query ? results.length + " / " + total : String(total);
    menu.style.setProperty("--full-height", String(Math.max(1, total) * ROW) + "px");
    renderPrompts(list, results.map(index => preview(index, query)), active, turns.length);
    empty.textContent = turns.length ? "No matching prompts" : loader ? "Loading questions…" : "No questions found";
    empty.hidden = results.length > 0;
    const position = anchor ? results.findIndex(i => turns[i].key === anchor.key) : 0;
    viewport.scrollTop = Math.max(0, position) * ROW;
  }

  function openMenu() {
    if (!menu.hidden) return;
    syncRenderedQuestions();
    menu.hidden = false;
    trigger.ariaExpanded = "true";
    refreshList();
    centerCurrentPrompt(viewport);
  }

  function isPinned() {
    return trigger.ariaPressed === "true";
  }

  function setPinned(pinned) {
    clearTimeout(hoverTimer);
    trigger.ariaPressed = String(pinned);
  }

  function closeMenu() {
    setPinned(false);
    trigger.ariaExpanded = "false";
    menu.hidden = true;
    filter.value = "";
    results = [];
    list.replaceChildren();
  }

  function scrollParent(node) {
    let fallback, clipped;
    for (let p = node.parentElement; p && p !== document.body; p = p.parentElement) {
      const overflow = getComputedStyle(p).overflowY;
      const scrollable = p.clientHeight > 0 && p.scrollHeight > p.clientHeight + 1;
      if (/^(auto|scroll|overlay)$/.test(overflow)) {
        if (scrollable) return p;
        fallback ??= p;
      } else if (scrollable && overflow === "hidden") {
        clipped ??= p;
      }
    }
    const page = document.scrollingElement;
    return page.scrollHeight > page.clientHeight ? page : clipped || fallback || page;
  }

  function scrollRange() {
    return Math.max(0, scroller.scrollHeight - scroller.clientHeight);
  }

  function moveTo(position) {
    const max = scrollRange();
    const distance = Math.max(0, Math.min(max, position));
    if (loader) loader.pendingScroll = Math.abs(distance - scrollPosition()) > 1;
    scroller.scrollTo({ top: reverseScroll ? distance - max : distance, behavior: "instant" });
  }

  function readingEdge(node) {
    let edge = Math.max(0, scrollTopEdge());
    const rect = node.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    for (const header of document.querySelectorAll('header, #page-header, [role="banner"]')) {
      const box = header.getBoundingClientRect();
      if (box.bottom <= edge || box.top > edge + 8 || box.height > innerHeight / 3 ||
          box.left > x || box.right < x) continue;
      const position = getComputedStyle(header).position;
      if (position === "sticky" || position === "fixed") edge = box.bottom;
    }
    return edge + JUMP_GAP;
  }

  // Only add scroll room when an edge would clip the selected question.
  function removeTail() {
    tail?.remove();
    tail = null;
  }

  function addRoom(extra, atStart = false) {
    const range = scrollRange();
    let spacer = atStart ? head : tail;
    if (!spacer?.isConnected) {
      const parent = lastThread !== document.body && scroller.contains(lastThread) ? lastThread :
        scroller === document.scrollingElement ? document.body : scroller;
      spacer = document.createElement("div");
      spacer.setAttribute("aria-hidden", "true");
      spacer.style.cssText = "pointer-events:none;flex:none;overflow-anchor:none;";
      const layout = getComputedStyle(parent);
      const reverse = layout.display.endsWith("flex") && layout.flexDirection === "column-reverse";
      if (atStart !== reverse) parent.prepend(spacer);
      else parent.append(spacer);
      if (atStart) head = spacer;
      else tail = spacer;
    }
    spacer.style.height = Math.min(scroller.clientHeight, spacer.offsetHeight + Math.ceil(extra)) + "px";
    // A fixed-height virtual thread can ignore spacers at either end.
    if (spacer.parentElement === lastThread && lastThread !== scroller &&
        scroller !== document.scrollingElement && scrollRange() <= range) {
      if (atStart !== reverseScroll) scroller.prepend(spacer);
      else scroller.append(spacer);
    }
  }

  function cancelJump() {
    clearTimeout(jumpTimer);
    jumpKey = null;
  }

  function jump(index) {
    const item = turns[index];
    if (!item || !scroller) return;
    finishLoading(false);
    closeMenu();
    cancelJump();
    jumpKey = item.key;
    const started = performance.now();
    let settled = 0;
    let lastSeek = 0;
    let probes = 0;
    let ranks;
    let lower = { rank: 0, y: 0 };
    let upper = { rank: turns.length, y: scroller.scrollHeight };

    // After reflow the old pixel offset can land many screens away. Use the
    // order of known questions to narrow the search as real rows appear.
    function seek(now) {
      if (!ranks) {
        ranks = new Map(turns.map((turn, i) => [turn.key, i]));
        lastSeek = now;
        moveTo(item.offset - JUMP_GAP);
        return;
      }
      const top = scrollTopEdge();
      const position = scrollPosition();
      const height = scroller.clientHeight;
      let narrowed = false;
      for (const turn of mounted) {
        const rank = ranks.get(turn.key);
        if (rank === undefined || rank === index) continue;
        const rect = turn.node.getBoundingClientRect();
        if (rect.bottom <= top || rect.top >= top + height) continue;
        const y = position + rect.top - top;
        if (rank < index && rank >= lower.rank && y > lower.y) {
          lower = { rank, y };
          narrowed = true;
        } else if (rank > index && rank <= upper.rank && y < upper.y) {
          upper = { rank, y };
          narrowed = true;
        }
      }
      if (!narrowed && now - lastSeek < 1500) return;
      lastSeek = now;
      if (narrowed) probes = 0;
      const fraction = (index - lower.rank) / (upper.rank - lower.rank);
      let estimate = lower.y + (upper.y - lower.y) * fraction;
      // A very long answer may fill the entire viewport. Probe toward each
      // end of the remaining interval until we see another question.
      if (probes) {
        const edge = probes % 2 ? upper.y : lower.y;
        estimate = edge + (estimate - edge) / 2 ** Math.ceil(probes / 2);
      }
      probes++;
      moveTo(estimate - height / 3);
    }

    function align() {
      if (jumpKey !== item.key) return;
      if (dirty) syncRenderedQuestions();
      if (jumpKey !== item.key || !scroller?.isConnected) return;
      const now = performance.now();
      const node = item.node?.isConnected && item.node;
      if (!node) {
        settled = 0;
        seek(now);
      } else {
        const prompt = node.matches(USER) ? node : node.querySelector(USER) || node;
        const delta = prompt.getBoundingClientRect().top - readingEdge(prompt);
        if (Math.abs(delta) > 1) {
          settled = 0;
          const target = scrollPosition() + delta;
          if (target < -1) addRoom(-target, true);
          if (target > scrollRange() + 1) addRoom(target - scrollRange());
          moveTo(target);
        } else {
          // A remounted bubble can shift again as the answer above it renders.
          settled ||= now;
          if (now - settled >= 800) return cancelJump();
        }
      }
      if (now - started >= 12000) return cancelJump();
      jumpTimer = setTimeout(align, now - started < 600 ? 80 : 160);
    }
    align();
  }

  function loadStatus() {
    for (const button of [recent, load]) {
      const running = loader?.button === button;
      button.disabled = loader ? !running : !scroller;
      button.toggleAttribute("data-loading", running);
      const label = running ? "Stop" : button === recent ? "Load Last 25" : "Load All";
      if (button.textContent !== label) button.textContent = label;
      button.title = running ? "Stop loading and return to your place" :
        button === recent ? "Show the latest 25 questions" : "Scan the whole chat for questions";
    }
    if (!turns.length) empty.textContent = loader ? "Loading questions…" : "No questions found";
    count.ariaLabel = loader ? "Loading questions" : "Questions";
  }

  function finishLoading(restore) {
    if (!loader) return;
    const saved = loader;
    clearTimeout(saved.timer);
    document.removeEventListener("visibilitychange", saved.visibility);
    loader = null;
    loadStatus();
    if (!restore || !scroller?.isConnected || saved.chat !== conversation) return;
    moveTo(savedPosition(saved));
  }

  function savedPosition(saved) {
    if (saved.atBottom) return scrollRange();
    if (saved.anchor) return saved.anchor.offset + saved.inset;
    return scrollRange() - saved.fromBottom;
  }

  // After an 80% step, the middle of the pane is newly exposed. A turn
  // already there means we can continue without waiting for a DOM update.
  function hasRenderedTurn() {
    const x = scroller.getBoundingClientRect().left + scroller.clientWidth / 2;
    const y = scrollTopEdge() + scroller.clientHeight / 2;
    const row = document.elementFromPoint(x, y)?.closest(`${TARGET}, ${ASSISTANT}, [data-turn="assistant"], [data-turn-role="assistant"]`);
    return row?.hasChildNodes() && scroller.contains(row);
  }

  function hasRenderedQuestion() {
    const top = scrollTopEdge();
    // Ignore rows near the bottom that overlap the previous viewport.
    const middle = top + scroller.clientHeight / 2;
    return mounted.some(item => {
      const box = item.node.getBoundingClientRect();
      return box.top >= top && box.top < middle && box.height;
    });
  }

  // Count only questions reached on this pass. A long chat can keep distant
  // rows mounted or have older entries cached from a different reading position.
  function reachedRecentLimit(saved) {
    if (!saved.visited) return false;
    const top = scrollTopEdge();
    const bottom = top + scroller.clientHeight;
    for (let i = mounted.length - 1; i >= 0; i--) {
      const item = mounted[i];
      const box = item.node.getBoundingClientRect();
      if (box.bottom <= top) break;
      if (box.top < bottom && box.height) saved.visited.add(item.key);
      if (saved.visited.size >= RECENT_LIMIT) return true;
    }
    return false;
  }

  // Both scans start at the newest end, then make one overlapping pass up.
  function startLoading(button) {
    if (loader || !scroller) return;
    syncRenderedQuestions();
    if (!scroller) return;
    cancelJump();
    removeTail();
    const position = scrollPosition();
    const range = scrollRange();
    const anchor = turns.findLast(item => item.node && item.offset <= position) ||
      turns.find(item => item.node);
    recentOnly = button === recent;
    const saved = {
      button, chat: conversation, anchor, inset: position - (anchor?.offset || 0),
      atBottom: range - position < 3, fromBottom: range - position,
      seeking: false, range, waitUntil: 0, visited: recentOnly ? new Set() : null
    };
    loader = saved;
    setPinned(true);
    loadStatus();
    refreshList();

    let lastPosition = range;
    let lastRange = range;
    let lastCount = turns.length;
    let quietSince = performance.now();
    let retried = false;

    function later(delay = 140) {
      saved.timer = setTimeout(step, delay);
    }

    function step() {
      if (loader !== saved) return;
      // Chrome can suspend animation frames in a background tab. Flush pending
      // DOM mutations from the scan timer instead of waiting for the next paint.
      if (dirty || (document.hidden && frame)) syncRenderedQuestions();
      if (loader !== saved) return;
      if (!scroller?.isConnected) return finishLoading(false);

      // Scroll events can also be deferred until paint. Notify the chat's
      // scroll listeners once if a real movement received no event.
      if (document.hidden && saved.pendingScroll) {
        saved.pendingScroll = false;
        const target = scroller === document.scrollingElement ? document : scroller;
        target.dispatchEvent(new Event("scroll"));
        return later();
      }
      const pos = scrollPosition();
      const max = scrollRange();
      const added = max - lastRange;
      const now = performance.now();
      if (added > 2) retried = false;
      if (Math.abs(pos - lastPosition) > 1 || Math.abs(added) > 1 || lastCount !== turns.length) {
        quietSince = now;
      }
      lastPosition = pos;
      lastRange = max;
      lastCount = turns.length;
      let quiet = now - quietSince;
      const stride = scroller.clientHeight * 0.8;
      const busy = () => lastThread.matches('[aria-busy="true"]') ||
        lastThread.querySelector('[aria-busy="true"]');

      if (!saved.seeking) {
        // Follow newly appended batches before counting backwards.
        if (max - pos > 2) {
          if (quiet > 8000) return finishLoading(true);
          moveTo(max);
          return later();
        }
        if (quiet < (saved.atBottom ? 200 : 2200) || (quiet < 8000 && busy())) return later();
        saved.seeking = true;
        saved.range = max;
        quietSince = now;
        quiet = 0;
      } else if (pos < 3 && added > 1) {
        // Some chats prepend a batch without adjusting scrollTop.
        moveTo(added);
        return later();
      }

      if (reachedRecentLimit(saved)) return finishLoading(true);
      // A suspended virtual list can leave only the previous viewport mounted.
      // Keep our place until the chat renders this section or the tab returns.
      if ((document.hidden || now < saved.waitUntil) && !hasRenderedTurn()) {
        if (document.hidden && !hasRenderedQuestion()) {
          quietSince = now;
          return later(750);
        }
        if (pos >= 3 && now < saved.waitUntil) return later();
      }
      if (pos >= 3) {
        if (quiet > 8000) return finishLoading(true);
        saved.waitUntil = now + 1500;
        moveTo(pos - stride);
      } else if (quiet >= 1400) {
        const loading = busy();
        if (!loading && !retried && max > 3) {
          retried = true;
          moveTo(stride);
        } else if (quiet >= (loading ? 8000 : 2200)) {
          return finishLoading(true);
        }
      }
      later();
    }

    saved.visibility = () => {
      clearTimeout(saved.timer);
      quietSince = performance.now();
      later();
    };
    document.addEventListener("visibilitychange", saved.visibility);
    moveTo(range);
    later();
  }

  function dismissOutside(event) {
    if (!menu.hidden && !event.composedPath().includes(host)) closeMenu();
  }
  document.addEventListener("pointerdown", dismissOutside, true);
  document.addEventListener("click", dismissOutside, true);

  function interrupt(event) {
    if (!loader && !jumpKey) return;
    // Switching tabs with a keyboard shortcut should not cancel a scan.
    if (event.type === "keydown" && (event.ctrlKey || event.metaKey || event.altKey ||
        ["Shift", "Alt", "Control", "Meta"].includes(event.key))) return;
    if (event.composedPath().includes(host)) return;
    cancelJump();
    finishLoading(true);
  }
  for (const type of ["wheel", "pointerdown", "touchstart", "keydown"]) {
    document.addEventListener(type, interrupt, { passive: true, capture: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelJump();
  });

  rail.addEventListener("pointerenter", () => clearTimeout(hoverTimer));
  trigger.addEventListener("pointerenter", openMenu);
  for (const button of [recent, load]) {
    button.addEventListener("click", () => loader ? finishLoading(true) : startLoading(button));
  }
  trigger.addEventListener("click", () => {
    if (isPinned()) return setPinned(false);
    openMenu();
    setPinned(true);
    filter.focus({ preventScroll: true });
  });
  rail.addEventListener("pointerleave", () => {
    if (!isPinned() && !menu.hidden) {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(closeMenu, HOVER_EXIT_DELAY);
    }
  });
  rail.addEventListener("focusout", event => {
    if (!isPinned() && event.relatedTarget && !rail.contains(event.relatedTarget)) closeMenu();
  });
  filter.addEventListener("click", () => setPinned(true));
  filter.addEventListener("input", () => {
    refreshList();
    if (!query) centerCurrentPrompt(viewport);
  });
  list.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) jump(Number(button.dataset.index));
  });
  rail.addEventListener("keydown", event => {
    if (event.target === filter) event.stopPropagation();
    if (event.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
      trigger.focus({ preventScroll: true });
      return;
    }
    if (event.key === "Enter" && event.target === filter && results.length) {
      jump(results[0]);
      return;
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    openMenu();
    const row = event.target.closest("button[data-index]");
    if (event.key === "ArrowUp") (row?.previousElementSibling || filter).focus();
    else (row ? row.nextElementSibling : list.firstElementChild)?.focus();
  });

  function update() {
    frame = 0;
    const waitingForFirstRows = !menu.hidden && !turns.length && !query;
    if (dirty) scan();
    if (!scroller) return;
    if (tail && scrollPosition() < scrollRange() - tail.offsetHeight - 4) removeTail();

    const bounds = scroller === document.scrollingElement ? null : scroller.getBoundingClientRect();
    const top = bounds ? bounds.top + scroller.clientTop : 0;
    const line = top + Math.min(120, scroller.clientHeight * 0.3);
    const position = scrollPosition();
    const y = i => screenY(turns[i], top, position);
    let low = 0, high = turns.length - 1;
    // In a column-reverse chat the bottom is zero and older turns have negative offsets.
    const range = scroller.scrollHeight - scroller.clientHeight;
    const bottom = reverseScroll ? 0 : range;
    if (range > 2 && scroller.scrollTop >= bottom - 2) {
      low = high;
    }
    // Locate the visible section without walking the entire conversation on scroll.
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (y(mid) <= line) low = mid;
      else high = mid - 1;
    }
    if (!turns.length) low = -1;
    if (active === low && !layoutChanged) return;
    layoutChanged = false;
    active = low;
    if (!menu.hidden) {
      list.querySelector("[aria-current]")?.removeAttribute("aria-current");
      list.querySelector('[data-index="' + active + '"]')?.setAttribute("aria-current", "location");
      if (waitingForFirstRows) centerCurrentPrompt(viewport);
    }
  }

  function schedule(event) {
    if (event?.type !== "scroll") layoutChanged = true;
    else if (loader) loader.pendingScroll = false;
    if (!frame) frame = requestAnimationFrame(update);
  }

  const resize = new ResizeObserver(schedule);
  // During hydration ChatGPT can attach a transcript before it has any layout.
  const awaitingLayout = new ResizeObserver(entries => {
    if (entries.some(entry => entry.target.getBoundingClientRect().height > 0)) invalidate();
  });
  // Reading already-rendered questions must never scroll the page.
  function syncRenderedQuestions() {
    if (!frame && !dirty && turns.length) return;
    cancelAnimationFrame(frame);
    if (!turns.length) dirty = true;
    update();
  }

  function scan() {
    dirty = false;
    awaitingLayout.disconnect();
    const visible = node => !node.closest(HIDDEN);
    const thread = [...document.querySelectorAll(THREAD)].find(visible) || document.body;
    const route = location.pathname.match(/\/c\/([^/]+)/)?.[1];
    const declared = thread.getAttribute("data-chatgpt-conversation-selection-target");
    const chat = route || declared || location.pathname;
    if (chat !== conversation || (savedRoute && !route)) {
      // Ignore leftover rows on navigation, but keep the first submitted prompt
      // when ChatGPT gives a new conversation its permanent URL.
      previousRouteNodes = new WeakSet(savedRoute ? turns.map(item => item.node).filter(Boolean) : []);
      finishLoading(false);
      cancelJump();
      head?.remove();
      head = null;
      removeTail();
      closeMenu();
      turns = [];
      mounted = [];
      recentOnly = false;
    }
    const anchor = viewport.scrollTop >= ROW ? turns[results[Math.floor(viewport.scrollTop / ROW)]] : null;
    lastThread = thread;
    savedRoute = route;
    conversation = chat;
    let nodes = [];
    // A search unit can wrap an older author marker, or have display:contents.
    // Keep one rendered anchor per prompt, never a zero-sized wrapper.
    for (const candidate of thread.querySelectorAll(`${TARGET}, ${LABEL}`)) {
      if (nodes.at(-1)?.contains(candidate) || !visible(candidate)) continue;
      let node = candidate;
      if (!candidate.matches(TARGET)) {
        // Some conversations mix explicitly marked messages and label-only turns.
        if (!candidate.matches('[aria-label="Edit message"]') &&
            !/^You said\s*:?$/i.test(candidate.textContent.trim())) continue;
        node = candidate.closest(ITEM) || candidate.closest("article, section");
        if (!node || node.matches('[data-turn="assistant"]') ||
            node.querySelector(`${TARGET}, ${ASSISTANT}`)) continue;
      }
      // Empty turn wrappers reserve space before the actual message mounts.
      if (!node.hasChildNodes()) continue;
      if (node.querySelector('textarea, [contenteditable="true"], [contenteditable="plaintext-only"]')) continue;
      if (node.getBoundingClientRect().height > 0) {
        nodes.push(node);
      } else if (!node.querySelector(TARGET)) {
        const body = node.querySelector("[data-search-result-target]");
        if (body && visible(body) && body.getBoundingClientRect().height > 0) nodes.push(body);
        else awaitingLayout.observe(node);
      }
    }
    if (!route || declared !== route) nodes = nodes.filter(node => !previousRouteNodes.has(node));
    // A saved chat can temporarily have no mounted messages while it loads.
    // On the composer screen, wait for a submitted question, not draft text.
    rail.hidden = !route && !nodes.length;
    if (rail.hidden) {
      if (!menu.hidden) closeMenu();
      if (!thread.querySelector(ASSISTANT)) turns = [];
    }
    active = -1;
    resize.disconnect();
    if (scroller) scroller.removeEventListener("scroll", schedule);
    const first = nodes[0] || thread.querySelector(ASSISTANT) || thread.querySelector(ITEM);
    if (!first && !turns.length && !loader) {
      scroller = null;
      loadStatus();
      return;
    }
    if (nodes.length > 1 && nodes[0].getBoundingClientRect().top > nodes.at(-1).getBoundingClientRect().top) {
      nodes.reverse();
    }
    if (first) scroller = scrollParent(first);
    else if (!scroller?.isConnected) scroller = scrollParent(thread);
    const style = getComputedStyle(scroller);
    reverseScroll = style.display.endsWith("flex") && style.flexDirection === "column-reverse";
    const changed = indexPrompts(nodes);
    if (loader && changed) loader.waitUntil = 0;
    scroller.addEventListener("scroll", schedule, { passive: true });
    for (let p = nodes.at(-1) || first || thread; p; p = p.parentElement) {
      resize.observe(p);
      if (p === scroller) break;
    }
    loadStatus();
    if (!menu.hidden && changed) refreshList(anchor);
  }

  function invalidate() {
    dirty = true;
    schedule();
  }

  // Ignore unrelated page mutations (notably token-by-token assistant updates).
  function containsTurn(node) {
    const selector = `${THREAD}, ${TARGET}, ${ITEM}, ${LABEL}`;
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    return node.matches(selector) || node.querySelector(selector) ||
      (!scroller && (node.matches(ASSISTANT) || node.querySelector(ASSISTANT)));
  }
  // The rail belongs to the page, not to a particular transcript. Keep it
  // mounted even during the empty interval between two chat renders.
  function mountRail() {
    if (!host.isConnected) document.documentElement.append(host);
  }
  mountRail();
  new MutationObserver(records => {
    mountRail();
    if (dirty) return;
    for (const record of records) {
      const target = record.type === "characterData" ? record.target.parentElement : record.target;
      if (target?.closest(TARGET) ||
          (record.type === "attributes" && (record.oldValue === "user" ||
            record.oldValue?.endsWith(":user") || containsTurn(record.target))) ||
          Array.prototype.some.call(record.addedNodes, containsTurn) ||
          Array.prototype.some.call(record.removedNodes, containsTurn)) {
        invalidate();
        break;
      }
    }
  }).observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true,
    attributeFilter: ["data-chatgpt-conversation-selection-target", "data-thread-find-target", "data-chatgpt-search-unit-key", "data-chatgpt-search-message-ids",
      "data-turn-key", "data-turn-id", "data-message-author-role", "data-author-role", "data-turn", "data-turn-role",
      "data-testid", "data-message-id", "hidden", "aria-hidden", "inert"]
  });
  globalThis.navigation?.addEventListener("currententrychange", event => {
    if (event.from?.url && new URL(event.from.url).pathname === location.pathname) return;
    finishLoading(false);
    cancelJump();
    removeTail();
    closeMenu();
    invalidate();
  });
  addEventListener("pageshow", () => {
    mountRail();
    invalidate();
  });
  addEventListener("resize", schedule);
  document.addEventListener("scroll", schedule, { passive: true });
  schedule();

})();
