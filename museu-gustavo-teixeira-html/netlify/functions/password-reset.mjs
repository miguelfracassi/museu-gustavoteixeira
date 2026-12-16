import origHandler from "../../api/password-reset.js";
export function adapt(handler) {
  return async (event) => {
    const url = new URL(event.rawUrl || `https://local${event.path}`);
    const query = {};
    for (const [k, v] of url.searchParams.entries()) query[k] = v;
    let body = undefined;
    if (event.body) {
      try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body); }
      catch { body = undefined; }
    }
    const headers = {};
    for (const [k, v] of Object.entries(event.headers || {})) headers[k.toLowerCase()] = v;
    if (event.headers && event.headers["x-forwarded-for"]) headers["x-forwarded-for"] = event.headers["x-forwarded-for"];
    const request = { method: event.httpMethod, query, headers, body };
    let statusCode = 200; let payload = undefined;
    const response = {
      status(code) { statusCode = code; return this; },
      json(obj) { payload = obj; return this; }
    };
    await handler(request, response);
    return { statusCode, headers: { "content-type": "application/json" }, body: JSON.stringify(payload ?? {}) };
  };
}
export const handler = adapt(origHandler);
export default handler;
