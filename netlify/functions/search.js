// Kapibala subtitle search adapter -> Guangya subtitle API
const DB = require("../../data/name_gcid.json");

const GY_API = "https://api.guangyapan.com/misc/v1/get_subtitles";

function normalizeKeys(q) {
  const keys = new Set();
  const raw = (q || "").trim();
  if (!raw) return [];
  keys.add(raw.toUpperCase());
  // strip common suffixes
  let n = raw.replace(/-(LTX|破解|C|UC)$/i, "").replace(/-cd\d+$/i, "");
  keys.add(n.toUpperCase());
  // extract code pattern like JUR-370 / FC2-1234567 / 259LUXU-1721
  const m = raw.toUpperCase().match(/[A-Z0-9]{2,}-[0-9]{3,}/);
  if (m) keys.add(m[0]);
  return [...keys];
}

function langCode(languages) {
  const s = (languages || []).join("");
  if (s.includes("简体")) return "zh-CN";
  if (s.includes("繁体")) return "zh-TW";
  if (s.includes("英语") || s.includes("英文")) return "en";
  if (s.includes("韩语")) return "ko";
  if (s.includes("日语")) return "ja";
  return "zh-CN";
}

function langRank(languages) {
  const s = (languages || []).join("");
  if (s.includes("简体") && !s.includes("英语")) return 0;
  if (s.includes("简体")) return 1;
  if (s.includes("繁体") && !s.includes("英语")) return 2;
  if (s.includes("繁体")) return 3;
  return 4;
}

exports.handler = async (event) => {
  const appId = process.env.APP_ID;
  if (appId && event.headers["x-app-id"] !== appId) {
    return { statusCode: 403, body: JSON.stringify({ error: "bad app id" }) };
  }
  const q = (event.queryStringParameters || {}).q || "";
  let gcid = null;
  for (const k of normalizeKeys(q)) {
    if (DB[k]) { gcid = DB[k]; break; }
  }
  const searchName = (() => {
    const m = q.toUpperCase().match(/[A-Z0-9]{2,}-[0-9]{3,}/);
    return gcid && m ? m[0] : q;
  })();

  let list = [];
  try {
    const resp = await fetch(GY_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: searchName, gcid: gcid || "0".repeat(40) }),
    });
    const data = await resp.json();
    if (data.code === 0) list = data.data.list || [];
  } catch (e) {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meta: { cache: "miss", sources: ["guangya"], errors: [String(e)] }, data: [] }),
    };
  }

  list = list
    .filter((s) => s.url && ["srt", "ass", "ssa", "smi", "vtt"].includes(s.ext))
    .sort((a, b) => langRank(a.languages) - langRank(b.languages) || (b.score || 0) - (a.score || 0));

  const data = list.map((s) => ({
    id: Buffer.from(JSON.stringify({ u: s.url, n: s.name, e: s.ext })).toString("base64url"),
    source: "guangya",
    language: langCode(s.languages),
    title: q,
    release: s.name.replace(/\.[^.]+$/, ""),
    format: s.ext,
    fileName: s.name.replace(/\.[^.]+$/, ""),
    downloadCount: s.score || 0,
    hearingImpaired: false,
    fromTrusted: (s.score || 0) > 0,
    uploadDate: "2026-01-01T00:00:00Z",
  }));

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ meta: { cache: "miss", sources: ["guangya"], errors: [] }, data }),
  };
};
