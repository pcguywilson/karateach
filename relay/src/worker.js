// Cloudflare Worker + one SQLite Durable Object per pairing code.
//
// Deploy (from the repo root, after `npx wrangler login`):
//   npx wrangler deploy --config relay/wrangler.toml
// The printed *.workers.dev host is RELAY_URL.
// Set that host in roku/source/config.brs (RelayUrl) and in the phone page.
// This file does not deploy itself. Shawn runs the command above.

import { corsFor, decideStore, decidePlayer, isValidCode } from "./room.js";

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sockets = new Set();
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(
        "CREATE TABLE IF NOT EXISTS room_state (id INTEGER PRIMARY KEY CHECK (id = 1), body TEXT NOT NULL, rev INTEGER NOT NULL)"
      );
      ctx.storage.sql.exec(
        "CREATE TABLE IF NOT EXISTS players (key TEXT PRIMARY KEY, body TEXT NOT NULL, updated INTEGER NOT NULL)"
      );
    });
  }

  load() {
    const row = this.ctx.storage.sql.exec("SELECT body FROM room_state WHERE id = 1").toArray()[0];
    if (!row) return null;
    return JSON.parse(row.body);
  }

  save(snapshot) {
    const body = JSON.stringify(snapshot);
    this.ctx.storage.sql.exec("DELETE FROM room_state WHERE id = 1");
    this.ctx.storage.sql.exec(
      "INSERT INTO room_state (id, body, rev) VALUES (1, ?, ?)",
      body,
      snapshot.rev
    );
    return body;
  }

  broadcast(body) {
    for (const socket of this.sockets) {
      try {
        socket.send(body);
      } catch {
        this.sockets.delete(socket);
      }
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();
    const cors = corsFor(method === "OPTIONS" ? request.headers.get("Access-Control-Request-Method") || "POST" : method, request.headers.get("Origin"));

    if (method === "OPTIONS") {
      if (!cors.ok) return new Response("origin not allowed", { status: 403, headers: cors.headers });
      return new Response(null, { status: 204, headers: cors.headers });
    }

    const pm = url.pathname.match(/\/players(?:\/([^/]+))?$/);
    if (pm) return this.players(request, method, pm[1] || "", cors);

    if (method === "GET" && url.pathname.endsWith("/ws")) {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("expected websocket", { status: 426, headers: cors.headers });
      }
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      server.accept();
      this.sockets.add(server);
      const current = this.load();
      if (current) server.send(JSON.stringify(current));
      server.addEventListener("close", () => this.sockets.delete(server));
      server.addEventListener("error", () => this.sockets.delete(server));
      return new Response(null, { status: 101, webSocket: client, headers: cors.headers });
    }

    if (method === "GET") {
      const current = this.load();
      if (!current) return new Response(null, { status: 204, headers: cors.headers });
      return new Response(JSON.stringify(current), {
        status: 200,
        headers: { ...cors.headers, "Content-Type": "application/json" },
      });
    }

    if (method === "POST") {
      if (!cors.ok) return new Response("origin not allowed", { status: 403, headers: cors.headers });
      const raw = await request.text();
      const decision = decideStore(this.load(), raw);
      if (!decision.ok) {
        return new Response(decision.error, { status: decision.status, headers: cors.headers });
      }
      const body = this.save(decision.snapshot);
      this.broadcast(body);
      return new Response(body, {
        status: 200,
        headers: { ...cors.headers, "Content-Type": "application/json" },
      });
    }

    return new Response("method not allowed", { status: 405, headers: cors.headers });
  }

  // GET /players lists every saved player; PUT /players/<key> saves one; DELETE removes it.
  async players(request, method, key, cors) {
    const json = { ...cors.headers, "Content-Type": "application/json" };
    if (method === "GET" && !key) {
      const rows = this.ctx.storage.sql.exec("SELECT body FROM players ORDER BY key").toArray();
      return new Response(`[${rows.map((r) => r.body).join(",")}]`, { status: 200, headers: json });
    }
    if (!cors.ok) return new Response("origin not allowed", { status: 403, headers: cors.headers });
    if (method === "PUT" && key) {
      const row = this.ctx.storage.sql.exec("SELECT body FROM players WHERE key = ?", key).toArray()[0];
      const decision = decidePlayer(key, row ? JSON.parse(row.body) : null, await request.text());
      if (!decision.ok) return new Response(decision.error, { status: decision.status, headers: cors.headers });
      const body = JSON.stringify(decision.player);
      this.ctx.storage.sql.exec("INSERT OR REPLACE INTO players (key, body, updated) VALUES (?, ?, ?)", key, body, decision.player.updated);
      return new Response(body, { status: 200, headers: json });
    }
    if (method === "DELETE" && key) {
      this.ctx.storage.sql.exec("DELETE FROM players WHERE key = ?", key);
      return new Response(null, { status: 204, headers: cors.headers });
    }
    return new Response("method not allowed", { status: 405, headers: cors.headers });
  }
}

function roomCode(pathname) {
  const match = pathname.match(/^\/rooms\/([A-Za-z0-9]{4,6})(?:\/ws|\/players(?:\/[a-z0-9]{1,24})?)?$/);
  if (!match) return null;
  return match[1].toUpperCase();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const code = roomCode(url.pathname);
    const method = request.method.toUpperCase();
    const cors = corsFor(
      method === "OPTIONS" ? request.headers.get("Access-Control-Request-Method") || "POST" : method,
      request.headers.get("Origin")
    );
    if (!code || !isValidCode(code)) {
      return new Response("code must be 4-6 letters or digits", { status: 404, headers: cors.headers });
    }
    if (method === "OPTIONS" && !cors.ok) {
      return new Response("origin not allowed", { status: 403, headers: cors.headers });
    }
    const id = env.ROOM.idFromName(code);
    return env.ROOM.get(id).fetch(request);
  },
};
