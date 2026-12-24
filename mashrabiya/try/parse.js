/* Reads a schema file: SQL (PostgreSQL, SQL Server, MySQL, Oracle styles) or a CSV with table, column, type.
   Only CREATE TABLE, ALTER TABLE and comments are read. Rows of data in a dump are skipped and counted. */
function parseSchema(text) {
  text = text.replace(/^[ \t]*(?:rem|remark|prompt|spool|whenever)\b.*$/gim, "").replace(/^[ \t]*set[ \t]+(?:echo|feedback|define|verify|termout|linesize|pagesize|heading|serveroutput|numwidth|trimspool|tab)\b.*$/gim, "").replace(/^\/[ \t]*$/gm, ";");   // Oracle SQL*Plus lines
  const T = new Map(), out = { tables: [], ignoredData: 0, notes: [] }, bare = s => s.replace(/^[\["`]|[\]"`]$/g, "").trim();
  const ID = '(?:\\[[^\\]]+\\]|"[^"]+"|`[^`]+`|[\\p{L}_#$@][\\p{L}\\p{N}_#$@]*)', NAME = `${ID}(?:\\s*\\.\\s*${ID}){0,2}`, re = (s, f = "iu") => new RegExp(s, f);
  const last = s => bare(s.match(re(ID, "gu")).pop()), cols = s => s.match(re(ID, "gu")).map(bare).filter(x => !/^(asc|desc)$/i.test(x));
  const tab = n => T.get(n.toLowerCase());
  if (!/create\s+(?:\w+\s+){0,3}table/i.test(text)) { const r = csv(text); if (r) return r; throw new Error("No tables found. Use a file with CREATE TABLE statements, or a CSV with table, column and type."); }
  // split into statements, respecting quotes and comments
  const st = []; let cur = "", i = 0; const n = text.length;
  while (i < n) { const c = text[i], d = text[i + 1];
    if (c === "-" && d === "-") { while (i < n && text[i] !== "\n") i++; continue; } if (c === "/" && d === "*") { const e = text.indexOf("*/", i + 2); i = e < 0 ? n : e + 2; cur += " "; continue; }
    if (c === "'" || c === '"' || c === "`") { let j = i + 1; while (j < n) { if (text[j] === "\\" && c === "'") j += 2; else if (text[j] === c) { if (text[j + 1] === c) j += 2; else break; } else j++; } cur += text.slice(i, j + 1); i = j + 1; continue; }
    if (c === ";") { st.push(cur); if (/^\s*copy\s/i.test(cur) && /from\s+stdin/i.test(cur)) { out.ignoredData++; const e = text.indexOf("\n\\.", i); i = e < 0 ? n : e + 3; cur = ""; continue; } cur = ""; i++; continue; }
    if (/[gG]/.test(c) && /(^|\n)[ \t]*$/.test(cur.slice(-40)) && /^go[ \t]*\r?(\n|$)/i.test(text.slice(i, i + 12))) { st.push(cur); cur = ""; i += 2; continue; }
    cur += c; i++; } st.push(cur);
  const split = s => { const r = []; let d = 0, b = "", q = null; for (const c of s) { if (q) { if (c === q) q = null; } else if (c === "'" || c === '"' || c === "`") q = c; else if (c === "(") d++; else if (c === ")") d--; if (c === "," && !d && !q) { r.push(b); b = ""; } else b += c; } r.push(b); return r.map(x => x.trim()).filter(Boolean); };
  const str = s => s.slice(1, -1).replace(/''/g, "'"), fkOf = (t, c, ref, rc) => t.fks.push({ column: c, table: last(ref), to: rc || null });
  const later = [], parts = new Set();
  for (const s0 of st) { const s = s0.trim(); if (!s) continue; let m; if (m = s.match(re(`^create\\s+(?:unlogged\\s+)?table\\s+(?:if\\s+not\\s+exists\\s+)?(${NAME})\\s+partition\\s+of\\b`))) { continue; }
    if (/^insert\s|^(set\s+identity_insert)/i.test(s)) { if (/^insert/i.test(s)) out.ignoredData++; continue; }
    if (m = s.match(re(`^create\\s+(?:global\\s+|local\\s+|temporary\\s+|temp\\s+|unlogged\\s+|external\\s+)*table\\s+(?:if\\s+not\\s+exists\\s+)?(${NAME})\\s*\\(`))) {
      const t = { name: last(m[1]), columns: [], pk: [], fks: [], comment: "" }, a = m[0].length; let d = 1, j = a, q = null; for (; j < s.length && d; j++) { const c = s[j]; if (q) { if (c === q) q = null; } else if (c === "'" || c === '"' || c === "`") q = c; else if (c === "(") d++; else if (c === ")") d--; }
      for (const p of split(s.slice(a, j - 1))) { let k;
        const body = p.replace(re(`^constraint\\s+${ID}\\s+`), "");
        if (k = body.match(/^primary\s+key\b[^(]*\(([^)]*)\)/i)) { t.pk = cols(k[1]); continue; }
        if (k = body.match(re(`^foreign\\s+key\\s*(?:${ID}\\s*)?\\(([^)]*)\\)\\s*references\\s+(${NAME})\\s*(?:\\(([^)]*)\\))?`))) { const c = cols(k[1]); if (c.length === 1) fkOf(t, c[0], k[2], k[3] && cols(k[3])[0]); continue; }
        if (/^(unique|check|index|key|fulltext|spatial|exclude|period|like)\b\s*(?:\(|index|key|for|[\w"`\[]+\s*\(|[\w"]+$)/i.test(body)) continue;
        if (!(k = p.match(re(`^(${ID})\\s+(.+)$`, "isu")))) continue; const c = { name: bare(k[1]), type: "", comment: "" }, rest = k[2];
        c.type = (rest.match(re(`^(?:\\[[^\\]]+\\]|"[^"]+"|[a-z][\\w.]*(?:\\s+(?:varying|precision|unsigned|with(?:out)?\\s+time\\s+zone))*)(?:\\s*\\([^)]*\\))?`)) || [""])[0].replace(/[\[\]"]/g, "").toLowerCase();
        if (/\bprimary\s+key\b/i.test(rest)) t.pk = [c.name]; const f = rest.match(re(`\\breferences\\s+(${NAME})\\s*(?:\\(([^)]*)\\))?`)); if (f) fkOf(t, c.name, f[1], f[2] && cols(f[2])[0]);
        const cm = rest.match(/\bcomment\s+('(?:[^']|'')*')/i); if (cm) c.comment = str(cm[1]); t.columns.push(c); }
      const cm = s.slice(j).match(/\bcomment\s*=?\s*('(?:[^']|'')*')/i); if (cm) t.comment = str(cm[1]); if (t.columns.length) T.set(t.name.toLowerCase(), t); }
    else if (/^alter\s+table|^comment\s+on/i.test(s)) later.push(s); }
  for (const s of later) { let m; if (m = s.match(re(`attach\\s+partition\\s+(${NAME})`))) { parts.add(last(m[1]).toLowerCase()); continue; }
    if (m = s.match(re(`^comment\\s+on\\s+table\\s+(${NAME})\\s+is\\s+('(?:[^']|'')*')`))) { const t = tab(last(m[1])); if (t) t.comment = str(m[2]); }
    else if (m = s.match(re(`^comment\\s+on\\s+column\\s+((?:${ID}\\s*\\.\\s*){1,3}${ID})\\s+is\\s+('(?:[^']|'')*')`))) { const p = m[1].match(re(ID, "gu")).map(bare), t = tab(p[p.length - 2]), c = t && t.columns.find(x => x.name.toLowerCase() === p[p.length - 1].toLowerCase()); if (c) c.comment = str(m[2]); }
    else if (m = s.match(re(`^alter\\s+table\\s+(?:only\\s+|if\\s+exists\\s+)*(${NAME})`))) { const t = tab(last(m[1])); if (!t) continue; let k; if (k = s.match(/primary\s+key\b[^(]*\(([^)]*)\)/i)) t.pk = cols(k[1]);
      for (const f of s.matchAll(re(`foreign\\s+key\\s*\\(([^)]*)\\)\\s*references\\s+(${NAME})\\s*(?:\\(([^)]*)\\))?`, "giu"))) { const c = cols(f[1]); if (c.length === 1) fkOf(t, c[0], f[2], f[3] && cols(f[3])[0]); } } }
  out.tables = [...T.values()].filter(t => !parts.has(t.name.toLowerCase())); out.partitions = parts.size; if (!out.tables.length) throw new Error("No tables could be read from this file."); return out;

  function csv(x) { const rows = x.trim().split(/\r?\n/).map(l => { const r = []; let b = "", q = false; const sep = x.split("\n")[0].includes("\t") ? "\t" : x.split("\n")[0].includes(";") ? ";" : ","; for (const c of l) { if (c === '"') q = !q; else if (c === sep && !q) { r.push(b.trim()); b = ""; } else b += c; } r.push(b.trim()); return r; });
    const h = rows[0].map(c => c.toLowerCase().replace(/[^a-z]/g, "")), at = (...k) => h.findIndex(c => k.includes(c)), a = at("table", "tablename"), b = at("column", "columnname"), c = at("type", "datatype", "columntype"), d = at("comment", "description", "remarks"); if (a < 0 || b < 0) return null;
    for (const r of rows.slice(1)) { if (!r[a] || !r[b]) continue; const k = r[a].toLowerCase(); if (!T.has(k)) T.set(k, { name: r[a], columns: [], pk: [], fks: [], comment: "" }); T.get(k).columns.push({ name: r[b], type: (r[c] || "").toLowerCase(), comment: r[d] || "" }); }
    out.tables = [...T.values()]; return out.tables.length ? out : null; }
}
if (typeof module !== "undefined") module.exports = parseSchema;
