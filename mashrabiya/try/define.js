/* Business definitions: the prompt that drafts a rule from plain words, and the plain words written back from the rule.
   The words come from the rule itself, not from the AI, so what a person approves is what will run. */
function definePrompt(text, view, others, today) {
  return `A company is agreeing what a business term means, so that it is worked out the same way every time. Turn their words into one rule over their records. You cannot see any data. Today is ${today}.

RECORDS
${view}
${others.length ? "\nALREADY DEFINED\n" + others.map(d => `${d.name} (${d.agg ? "measure" : "condition"} on ${d.record}): ${d.meaning}`).join("\n") + "\n" : ""}
Reply with one JSON object only. For a condition, which is something a record is or isn't:
{"name": "Active customer", "ar": the usual Arabic business term, "also": [other names people use for it, English or Arabic, with the Arabic plural forms], "meaning": "one plain sentence that says exactly what counts", "record": the record it describes, "where": [conditions]}
For a measure, which is a number:
{"name", "ar", "also", "meaning", "record": the record that is totalled, "agg": "sum"|"avg"|"count"|"min"|"max", "path": field or "*" for a count, "where": [optional conditions], "per": optional {"agg", "path", "where"} to divide by, "percent": true for a percentage}
Conditions:
{"path": "field" or "link.field", "op": "="|"!="|">"|">="|"<"|"<="|"contains"|"in"|"empty"|"not empty", "value": a value, or {"path": another field}}
{"op": "has"|"has no", "record": another record, "link": its link or links, joined with dots, to this record, "where": [conditions]}
{"op": "has total", "record": another record, "link": as above, "agg": "sum"|"avg"|"count", "path": field or "*", "is": ">"|">="|"<"|"<="|"=", "value": number, "where": [conditions]}
{"op": "is"|"is not", "definition": an already defined condition}
Dates are "YYYY-MM-DD", "today", "today-90", "start of month" or "start of year". "endDate - startDate" as a path gives days. All conditions in a list must hold.
Follow their words exactly. If they leave out something that changes the result, such as a period or an amount, or the records can't express it, reply {"unclear": "one short question or reason"} and do not guess.

THEIR WORDS
${text}`;
}
function tidyDefinition(x) {
  const s = (v, n) => typeof v === "string" ? v.trim().slice(0, n) : "", l = v => Array.isArray(v) ? v : [], d = { name: s(x.name, 60), also: [...new Set([s(x.ar, 60), ...l(x.also).map(v => s(v, 60))].filter(v => v && v !== s(x.name, 60)))].slice(0, 8), meaning: s(x.meaning, 300), record: s(x.record, 80), where: l(x.where) };
  if (x.agg) { d.agg = x.agg; d.path = s(x.path, 200) || "*"; if (x.per && typeof x.per === "object") d.per = { agg: x.per.agg, path: s(x.per.path, 200) || "*", where: l(x.per.where) }; if (x.percent) d.percent = true; } return d;
}
function describeRule(d) {
  const low = s => String(s).split(".").map(p => p.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2").toLowerCase()), path = p => { const a = low(p); return a.length < 2 ? a[0] : a[a.length - 1] + " of its " + a.slice(0, -1).join("’s "); };
  const OP = { "=": "is", "!=": "is not", ">": "is more than", ">=": "is at least", "<": "is less than", "<=": "is at most", contains: "contains", in: "is one of", empty: "is empty", "not empty": "is filled in" }, DAY = { ">": "is after", ">=": "is on or after", "<": "is before", "<=": "is on or before" }, isDay = v => typeof v === "string" && /^(\d{4}-\d\d-\d\d|today|start of)/i.test(v);
  const val = v => v && typeof v === "object" && !Array.isArray(v) ? "the " + path(v.path) : Array.isArray(v) ? v.join(", ") : isDay(v) ? String(v).replace(/^today\s*-\s*(\d+)$/i, "$1 days ago") : v === true ? "yes" : v === false ? "no" : String(v);
  const sum = t => (t.agg === "count" ? (t.path === "*" || !t.path ? "number" : "number of different " + path(t.path)) : { sum: "total", avg: "average", min: "lowest", max: "highest" }[t.agg] + " " + path(t.path));
  const all = ws => (ws || []).map(w => w.op === "is" || w.op === "is not" ? `it ${w.op} “${w.definition}”` : w.op === "has total" ? `the ${sum(w)}${w.agg === "count" ? " of its " + low(w.record)[0] + " records" : " over its " + low(w.record)[0] + " records"} ${OP[w.is]} ${val(w.value)}` + (w.where && w.where.length ? `, counting only those where ${all(w.where)}` : "") : w.op === "has" || w.op === "has no" ? `it has ${w.op === "has" ? "at least one" : "no"} ${low(w.record)[0]}` + (w.where && w.where.length ? ` where ${all(w.where)}` : "") : `${path(w.path)} ${(isDay(w.value) && DAY[w.op]) || OP[w.op]}` + (/empty/.test(w.op) ? "" : " " + val(w.value))).join(", and ");
  const r = low(d.record)[0], c = ws => ws && ws.length ? ` where ${all(ws)}` : ""; if (!d.agg) return `A ${r} counts if ${all(d.where) || "it exists"}.`;
  return `The ${sum(d)} of ${r} records${c(d.where)}` + (d.per ? `, divided by the ${sum(d.per)} of ${r} records${c(d.per.where)}${d.percent ? ", as a percentage" : ""}` : "") + ".";
}
if (typeof module !== "undefined") module.exports = { definePrompt, tidyDefinition, describeRule };
