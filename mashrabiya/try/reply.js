/* Finds the JSON in an AI's reply, even with words, code fences or an earlier attempt around it. The last complete one wins. */
function readReply(text, list) {
  const s = String(text || ""), open = list ? "[" : "{", good = v => list ? Array.isArray(v) : v && typeof v === "object" && !Array.isArray(v) && ("find" in v || "cannot" in v || "record" in v || "unclear" in v); let best = null;
  try { const v = JSON.parse(s); if (good(v)) return v; } catch {}
  for (let i = s.indexOf(open); i >= 0; i = s.indexOf(open, i + 1)) { let depth = 0, str = false; for (let j = i; j < s.length; j++) { const c = s[j]; if (str) { if (c === "\\") j++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === "{" || c === "[") depth++; else if ((c === "}" || c === "]") && !--depth) { try { const v = JSON.parse(s.slice(i, j + 1).replace(/,\s*([}\]])/g, "$1")); if (good(v)) { best = v; i = j; } } catch {} break; } } }
  if (best) return best; throw Object.assign(new Error("no plan in the reply"), { code: "no_plan", reply: s });
}
/* Asks once, and once more if the reply held no JSON. */
async function askJSON(sample, prompt, list, opts = {}) {
  const get = async p => { let r; try { r = await sample(p, { cache: false, ...opts }); } catch (e) { if (e && e.code === "invalid_json" && e.text) return readReply(e.text, list); throw e; } return readReply(r.text, list); };
  try { return await get(prompt); } catch (e) { if (!e || e.code !== "no_plan") throw e; return get(prompt + "\n\nReply with the JSON only. Start with " + (list ? "[" : "{") + " and write nothing before or after it."); }
}
if (typeof module !== "undefined") module.exports = { readReply, askJSON };
