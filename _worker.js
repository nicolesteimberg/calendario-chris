// Uploaded as-is by Cloudflare Pages. Do not import Node modules.
const COOKIE = "painel";
const MAX_AGE = 60 * 60 * 24 * 30;

function bytesToB64url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return bytesToB64url(new Uint8Array(sig));
}

function timingSafeEqual(a, b) {
  const aa = new TextEncoder().encode(a);
  const bb = new TextEncoder().encode(b);
  if (aa.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < aa.length; i++) diff |= aa[i] ^ bb[i];
  return diff === 0;
}

function readCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    if (trimmed.slice(0, eq) === name) return trimmed.slice(eq + 1);
  }
  return "";
}

async function sessionValid(request, secret) {
  const value = readCookie(request, COOKIE);
  const match = /^v1\.(\d+)\.([A-Za-z0-9_-]+)$/.exec(value);
  if (!match) return false;
  const exp = Number(match[1]);
  if (!Number.isFinite(exp) || exp * 1000 <= Date.now()) return false;
  const expected = await hmac(secret, "v1." + match[1]);
  return timingSafeEqual(expected, match[2]);
}

async function passwordsMatch(given, expected) {
  const a = await hmac("painel-senha", given);
  const b = await hmac("painel-senha", expected);
  return timingSafeEqual(a, b);
}

function loginPage(message) {
  const note = message
    ? `<p class="erro" role="alert">${message}</p>`
    : "";
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>Senha · Painel do Chris</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: calc(24px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));
      background:
        radial-gradient(700px 380px at 20% 0%, rgba(242, 169, 59, 0.28), transparent 58%),
        #F3EEE3;
      color: #060606;
      font-family: Helvetica, "Helvetica Neue", Arial, sans-serif;
    }
    form {
      width: min(420px, 100%);
      padding: 28px 24px;
      border-radius: 24px;
      border: 1px solid rgba(6, 6, 6, 0.12);
      background: rgba(255, 255, 255, 0.88);
      box-shadow: 0 16px 40px rgba(6, 6, 6, 0.08);
    }
    p.olho { margin: 0; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #3A342C; }
    h1 { margin: 6px 0 18px; font-size: 32px; letter-spacing: -0.03em; }
    label { display: block; font-weight: 700; margin-bottom: 8px; }
    input {
      width: 100%;
      height: 48px;
      border-radius: 14px;
      border: 1px solid #5C564E;
      background: #fff;
      color: #060606;
      padding: 0 14px;
      font: inherit;
      font-size: 18px;
    }
    button {
      margin-top: 16px;
      width: 100%;
      min-height: 48px;
      border: 0;
      border-radius: 999px;
      background: #F2A93B;
      color: #060606;
      font: inherit;
      font-size: 16px;
      font-weight: 700;
      cursor: pointer;
    }
    .erro { color: #8A5A16; font-weight: 700; }
  </style>
</head>
<body>
  <form method="post">
    <p class="olho">Painel</p>
    <h1>Senha</h1>
    ${note}
    <label for="senha">Senha</label>
    <input id="senha" name="senha" type="password" autocomplete="current-password" required>
    <button type="submit">Entrar</button>
  </form>
</body>
</html>`;
}

function html(status, message) {
  return new Response(loginPage(message), {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}

export default {
  async fetch(request, env) {
    const secret = env.PAINEL_SENHA;
    if (!secret) return html(503, "O painel ainda não tem senha configurada.");

    if (await sessionValid(request, secret)) return env.ASSETS.fetch(request);

    if (request.method === "POST") {
      let given = "";
      try {
        const form = await request.formData();
        given = String(form.get("senha") || "");
      } catch (err) {
        given = "";
      }
      if (given && await passwordsMatch(given, secret)) {
        const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
        const payload = "v1." + exp;
        const token = payload + "." + await hmac(secret, payload);
        const back = new URL(request.url);
        const headers = new Headers();
        headers.set("location", back.pathname + back.search);
        headers.set(
          "set-cookie",
          COOKIE + "=" + token + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + MAX_AGE
        );
        headers.set("cache-control", "no-store");
        return new Response(null, { status: 303, headers });
      }
      return html(401, "Senha incorreta.");
    }

    return html(401, "");
  },
};
