"use strict";

const text = document.getElementById("rules");
const status = document.getElementById("status");

function show(lines, isError) {
  status.textContent = lines.join("\n");
  status.className = isError ? "error" : "";
}

async function load() {
  const { rules = [] } = await browser.storage.sync.get("rules");
  text.value = JSON.stringify({ rules }, null, 2);
}

async function save() {
  let config;
  try {
    config = JSON.parse(text.value);
  } catch (e) {
    show([`Not valid JSON: ${e.message}`], true);
    return;
  }
  const { errors } = compileRules(config?.rules);
  if (errors.length) {
    show(["Not saved:", ...errors], true);
    return;
  }
  await browser.storage.sync.set({ rules: config.rules });
  const names = new Set(
    (await browser.contextualIdentities.query({})).map((c) => c.name),
  );
  const missing = config.rules
    .filter((r) => !names.has(r.container))
    .map((r) => `No container named "${r.container}" yet; its rule does nothing until there is.`);
  show(["Saved.", ...missing], false);
}

document.getElementById("save").addEventListener("click", save);
text.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "s") {
    e.preventDefault();
    save();
  }
});
load();
