// Kapibala subtitle download adapter: fetch Guangya subtitle, convert to UTF-8
exports.handler = async (event) => {
  const appId = process.env.APP_ID;
  if (appId && event.headers["x-app-id"] !== appId) {
    return { statusCode: 403, body: "bad app id" };
  }
  const id = (event.queryStringParameters || {}).id || "";
  let info;
  try {
    info = JSON.parse(Buffer.from(id, "base64url").toString("utf-8"));
  } catch (e) {
    return { statusCode: 400, body: "bad id" };
  }
  if (!info.u || !/^https:\/\/subtitle\.v\.geilijiasu\.com\//.test(info.u)) {
    return { statusCode: 400, body: "bad url" };
  }
  const resp = await fetch(info.u, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!resp.ok) return { statusCode: 502, body: "upstream " + resp.status };
  const buf = Buffer.from(await resp.arrayBuffer());
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch (e) {
    try {
      text = new TextDecoder("gb18030").decode(buf);
    } catch (e2) {
      text = buf.toString("utf-8");
    }
  }
  return {
    statusCode: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="subtitle.${info.e || "srt"}"`,
    },
    body: text,
  };
};
