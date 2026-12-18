const encoder = new TextEncoder();
const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const sessionSecret = Deno.env.get("EA_SESSION_SECRET");
if (!supabaseUrl || !serviceKey) throw new Error("Supabase server credentials are unavailable");
const allowedOrigins = new Set(
  (Deno.env.get("EA_ALLOWED_ORIGINS") || "https://amazonreprd-del.github.io")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const sessionSeconds = 60 * 60 * 24 * 30;

function base64url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function decodeBase64url(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

async function signSession(username: string, passwordVersion: string) {
  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("EA_SESSION_SECRET must contain at least 32 characters");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(sessionSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const payload = base64url(
    encoder.encode(JSON.stringify({
      iss: "ea-api",
      sub: username,
      ver: passwordVersion,
      exp: Math.floor(Date.now() / 1000) + sessionSeconds,
    })),
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${base64url(new Uint8Array(signature))}`;
}

async function verifySession(token: string) {
  if (!sessionSecret || sessionSecret.length < 32) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(sessionSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      decodeBase64url(signature),
      encoder.encode(payload),
    );
    if (!valid) return null;
    const claims = JSON.parse(new TextDecoder().decode(decodeBase64url(payload)));
    if (claims.iss !== "ea-api" || !claims.sub || claims.exp <= Date.now() / 1000) {
      return null;
    }
    return claims as { sub: string; ver: string; exp: number; iss: string };
  } catch {
    return null;
  }
}

function corsHeaders(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Headers": "apikey,authorization,content-type",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Vary": "Origin",
  };
}

function json(data: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function rest(path: string, init: RequestInit = {}) {
  return await fetch(`${supabaseUrl}${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
}

async function getUser(username: string) {
  const query = new URLSearchParams({
    select: "id,data",
    coll: "eq.users",
  });
  const response = await rest(`/rest/v1/ea_data?${query}`);
  if (!response.ok) throw new Error("Could not read app users");
  const rows = await response.json();
  return rows.find((row: { data?: { u?: string } }) =>
    row.data?.u?.toLowerCase() === username.toLowerCase()
  ) || null;
}

async function passwordHash(password: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(`ea1|${password}`),
  );
  return [...new Uint8Array(digest)].map((byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

async function requireUser(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  const claims = token ? await verifySession(token) : null;
  if (!claims) return null;
  const row = await getUser(claims.sub);
  return row && row.data.h === claims.ver
    ? { username: row.data.u, role: row.data.r, row }
    : null;
}

function collectionFrom(path: string) {
  const url = new URL(path, "https://ea.invalid");
  if (url.pathname !== "/rest/v1/ea_data") return null;
  const coll = url.searchParams.get("coll") || "";
  const match = /^(?:eq|neq)\.([a-z]+)$/.exec(coll);
  return match?.[1] || null;
}

function sanitizeRows(rows: Array<{ coll: string; data: Record<string, unknown> }>, isAdmin: boolean) {
  return rows.map((row) => {
    if (row.coll === "users") {
      const { h: _hash, p: _password, ...safeUser } = row.data || {};
      return { ...row, data: safeUser };
    }
    if (row.coll === "cfg" && !isAdmin) {
      const data = { ...row.data };
      if (data.wa && typeof data.wa === "object") {
        data.wa = { ...(data.wa as Record<string, unknown>), list: "" };
      }
      return { ...row, data };
    }
    return row;
  });
}

async function proxy(path: string, method: string, body: unknown, prefer: string | null, user: { username: string; role: string }) {
  const url = new URL(path, "https://ea.invalid");
  if (url.pathname !== "/rest/v1/ea_data" || !["GET", "POST", "DELETE"].includes(method)) {
    return new Response("Not allowed", { status: 400 });
  }
  if (
    method === "DELETE" &&
    (!/^eq\.[a-z]+$/.test(url.searchParams.get("coll") || "") ||
      !/^eq\..+/.test(url.searchParams.get("id") || ""))
  ) {
    return new Response("A collection and row id are required", { status: 400 });
  }
  const allowedCollections = new Set(["docs", "clients", "prods", "users", "marks", "inv", "mov", "cfg", "pics"]);
  const collections = method === "POST" && Array.isArray(body)
    ? body.map((item) => item?.coll)
    : [collectionFrom(path)];
  if (!collections.length || collections.some((coll) =>
    typeof coll !== "string" || !allowedCollections.has(coll)
  )) {
    return new Response("Not allowed", { status: 400 });
  }
  const isAdmin = user.role === "Administrador";
  if (collections.some((coll) => coll === "users" || coll === "cfg") && method !== "GET" && !isAdmin) {
    return new Response("Forbidden", { status: 403 });
  }

  let requestBody = body;
  if (method === "POST" && collections.includes("users") && Array.isArray(body)) {
    const rows = [];
    for (const item of body) {
      if (item?.coll !== "users") {
        rows.push(item);
        continue;
      }
      if (!item || item.coll !== "users" || !item.id || !item.data) {
        return new Response("Invalid user record", { status: 400 });
      }
      const old = await getUser(String(item.id));
      const data = { ...item.data };
      if (old && !("h" in data) && !("p" in data)) {
        if (old.data.h) data.h = old.data.h;
        if (old.data.p) data.p = old.data.p;
      } else if ("h" in data) {
        delete data.p;
      }
      rows.push({ ...item, data });
    }
    requestBody = rows;
  }

  const headers: Record<string, string> = {};
  if (prefer === "resolution=merge-duplicates,return=minimal") {
    headers.Prefer = prefer;
  }
  if (method === "GET" && url.searchParams.has("select")) {
    const selected = url.searchParams.get("select")!.split(",");
    if (!selected.includes("coll") && !selected.includes("*")) {
      url.searchParams.set("select", ["coll", ...selected].join(","));
    }
  }
  const response = await rest(url.pathname + url.search, {
    method,
    headers,
    body: method === "GET" || method === "DELETE"
      ? undefined
      : JSON.stringify(requestBody),
  });
  if (!response.ok) return new Response(await response.text(), { status: response.status });
  if (method === "GET") {
    const rows = await response.json();
    return Response.json(sanitizeRows(rows, isAdmin), { status: 200 });
  }
  return new Response(response.body, { status: response.status });
}
Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");
  const cors = corsHeaders(origin);
  if (origin && !allowedOrigins.has(origin)) {
    return json({ error: "Origin not allowed" }, 403, cors);
  }
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);

  try {
    const body = await request.json();
    if (!body || typeof body !== "object") return json({ error: "Invalid request" }, 400, cors);
    if (body.action === "login") {
      const username = String(body.username || "").trim();
      const password = String(body.password || "");
      if (!username || !password) return json({ error: "Usuario o contraseña incorrectos" }, 401, cors);
      const row = await getUser(username);
      const hash = await passwordHash(password);
      const valid = row && (
        row.data.h === hash ||
        row.data.h === `p:${password}` ||
        row.data.p === password
      );
      if (!valid) return json({ error: "Usuario o contraseña incorrectos" }, 401, cors);
      if (row.data.h !== hash || row.data.p) {
        const data = { ...row.data, h: hash };
        delete data.p;
        const saved = await rest("/rest/v1/ea_data?on_conflict=coll,id", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify([{ coll: "users", id: row.id, data }]),
        });
        if (!saved.ok) throw new Error("Could not migrate app user password");
      }
      const token = await signSession(row.data.u, hash);
      return json({ token, user: { u: row.data.u, r: row.data.r } }, 200, cors);
    }

    const user = await requireUser(request);
    if (!user) return json({ error: "Sesión vencida. Inicia sesión nuevamente." }, 401, cors);
    if (body.action === "validate") {
      return json({ user: { u: user.username, r: user.role } }, 200, cors);
    }
    if (body.action === "proxy") {
      const response = await proxy(
        String(body.path || ""),
        String(body.method || "GET").toUpperCase(),
        body.body,
        typeof body.prefer === "string" ? body.prefer : null,
        user,
      );
      const headers = new Headers(response.headers);
      Object.entries(cors).forEach(([key, value]) => headers.set(key, value));
      return new Response(response.body, { status: response.status, headers });
    }
    return json({ error: "Unknown action" }, 400, cors);
  } catch (error) {
    console.error("ea-api request failed", error);
    return json({ error: "No se pudo completar la solicitud." }, 500, cors);
  }
});
