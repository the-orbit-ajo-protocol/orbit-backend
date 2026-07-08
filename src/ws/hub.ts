import { WebSocketServer, WebSocket } from "ws";
import type { Server as HttpServer } from "node:http";

let wss: WebSocketServer | undefined;

export function initWebSocketHub(server: HttpServer) {
  wss = new WebSocketServer({ server, path: "/ws" });
  wss.on("connection", (socket) => {
    socket.send(JSON.stringify({ type: "connected" }));
  });
  return wss;
}

export function broadcast(message: unknown) {
  if (!wss) return;
  const payload = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}
