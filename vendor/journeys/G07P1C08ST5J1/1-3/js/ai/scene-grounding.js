/**
 * AppletSceneGrounding — generic Path 2 chat grounding for every MCP applet.
 *
 * Canonical fleet copy. Ship as js/ai/scene-grounding.js and load BEFORE
 * js/ai/app-api.js. Host (ai-tutor) attaches describePage() as [LIVE APPLET STATE].
 *
 * Optional top-level fields:
 *   sceneInventory: [{ id, label, kind?, tags? }, ...]
 *   sceneFacts:     { [id]: { ...safe typed facts } }
 *
 * Rules (all applets):
 * 1. Inventory = what the student can SEE / TAP right now (labels, options,
 *    objects, controls). Stable ids; human labels preferred.
 * 2. Facts = safe-to-speak attributes of those ids (type, measure, role).
 *    Do NOT put the graded next-click spoiler here — that stays in
 *    stateBySurface.*.expected (host strips it for coaching).
 * 3. Omit empty inventory/facts — host treats absence as "no scene data"
 *    (existing Path 1 / idle / aiAutoStep flows are unchanged).
 * 4. Never invent spoken tutor copy here — dialogue stays in dialogues/*.
 *
 * Usage in app-api.js:
 *   function describePage() {
 *     var page = { page, stateBySurface, goal, semanticActions, questionIndex };
 *     return (window.AppletSceneGrounding || { attach: function (p) { return p; } })
 *       .attach(page, buildSceneGrounding(state()));
 *   }
 */
(function (global) {
  "use strict";

  function asString(v) {
    if (v == null) return "";
    return String(v).trim();
  }

  function normalizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = asString(raw.id);
    var label = asString(raw.label);
    if (!id || !label) return null;
    var item = { id: id, label: label };
    var kind = asString(raw.kind);
    if (kind) item.kind = kind;
    if (Array.isArray(raw.tags) && raw.tags.length) {
      item.tags = raw.tags
        .map(function (t) { return asString(t); })
        .filter(Boolean);
    }
    return item;
  }

  function normalizeInventory(list) {
    if (!Array.isArray(list) || !list.length) return [];
    var out = [];
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      var item = normalizeItem(list[i]);
      if (!item || seen[item.id]) continue;
      seen[item.id] = true;
      out.push(item);
    }
    return out;
  }

  function normalizeFacts(map) {
    if (!map || typeof map !== "object" || Array.isArray(map)) return {};
    var out = {};
    Object.keys(map).forEach(function (id) {
      var key = asString(id);
      var val = map[id];
      if (!key || !val || typeof val !== "object" || Array.isArray(val)) return;
      out[key] = val;
    });
    return out;
  }

  function attach(pageDesc, grounding) {
    var page = pageDesc && typeof pageDesc === "object" ? pageDesc : {};
    var g = grounding && typeof grounding === "object" ? grounding : {};
    var inventory = normalizeInventory(g.inventory || g.sceneInventory);
    var facts = normalizeFacts(g.facts || g.sceneFacts);
    if (inventory.length) page.sceneInventory = inventory;
    else delete page.sceneInventory;
    if (Object.keys(facts).length) page.sceneFacts = facts;
    else delete page.sceneFacts;
    return page;
  }

  function item(id, label, kind, tags) {
    return normalizeItem({ id: id, label: label, kind: kind, tags: tags });
  }

  global.AppletSceneGrounding = {
    attach: attach,
    item: item,
    normalizeInventory: normalizeInventory,
    normalizeFacts: normalizeFacts,
  };
})(typeof window !== "undefined" ? window : this);
