globalThis.centerCurrentPrompt = function (viewport) {
  const current = viewport.querySelector("button[aria-current]");
  if (!current) return;
  // Scroll only the list. Chrome clamps the offset at the first and last rows.
  const row = current.getBoundingClientRect();
  const box = viewport.getBoundingClientRect();
  viewport.scrollTop += row.top - box.top + (row.height - box.height) / 2;
};

globalThis.fillPrompt = function (row, { index, title, match, length }) {
  const number = document.createElement("small");
  number.textContent = index + 1;
  if (index < 9) number.className = "single-digit";
  const text = document.createElement("span");
  text.dir = "auto";
  if (match >= 0) {
    const highlight = document.createElement("mark");
    highlight.textContent = title.slice(match, match + length);
    text.append(title.slice(0, match), highlight, title.slice(match + length));
  } else {
    text.textContent = title;
  }
  row.dataset.index = index;
  row.append(number, text);
};

// Every match has a row in chronological order, including offscreen matches.
globalThis.renderPrompts = function (list, items, active, total) {
  // Size the column to the whole conversation so filtering never shifts the text.
  list.style.setProperty("--number-width", String(total).length + "ch");
  const fragment = document.createDocumentFragment();
  // A scan often adds just a few questions. Keep unchanged buttons in place.
  const rows = list.children;
  for (const [i, item] of items.entries()) {
    const row = rows[i] || document.createElement("button");
    const previous = row.preview;
    if (previous && previous.index === item.index && previous.title === item.title &&
        previous.match === item.match && previous.length === item.length) continue;
    if (previous) row.replaceChildren();
    fillPrompt(row, item);
    row.preview = item;
    if (item.index === active) row.setAttribute("aria-current", "location");
    else row.removeAttribute("aria-current");
    if (!previous) fragment.append(row);
  }
  while (rows.length > items.length) list.lastElementChild.remove();
  list.append(fragment);
};
