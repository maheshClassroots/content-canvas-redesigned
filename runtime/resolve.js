// The small part of the card reading the board needs at run time (no validator, no expr).

/** The id of the Check button a Practice board adds (M6). */
export const CHECK = '$check';

export const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Strip a kind prefix: "move:enter" -> "enter". */
export const bare = (id) => (typeof id === 'string' ? id.replace(/^[a-z-]+:/, '') : id);

/** Param definition for a variant: the card's param, with the variant's override on top. */
export function paramDefs(card, variantId) {
  const v = (card.variants || {})[variantId] || {};
  const out = {};
  const names = Array.isArray(v.params) ? v.params : Object.keys(v.params || {});
  for (const n of names) out[n] = { ...(card.params || {})[n], ...(Array.isArray(v.params) ? {} : v.params[n] || {}) };
  return out;
}

/** The values a component draws with: param defaults, then preset values, then its own values. */
export function resolveComponent(c, card) {
  const preset = c.preset ? (card.presets || {})[bare(c.preset)] : null;
  const variants = Object.keys(card.variants || {});
  let variantId = c.variant ? bare(c.variant).replace(`${card.type}.`, '') : (preset && preset.variant) || (variants.length === 1 ? variants[0] : null);
  // an old variant id (in a variant's aliases) draws as its new one; the validator warns check:alias
  if (variantId && !(card.variants || {})[variantId]) variantId = variants.find((k) => (card.variants[k].aliases || []).some((a) => bare(a) === `${card.type}.${variantId}`)) || variantId;
  const defs = variantId ? paramDefs(card, variantId) : {};
  const defaults = {};
  for (const [n, d] of Object.entries(defs)) if (d.default !== undefined) defaults[n] = d.default;
  return { variantId, defs, values: { ...defaults, ...((preset && preset.values) || {}), ...(c.values || {}) } };
}
