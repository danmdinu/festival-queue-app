import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import websocket from "@fastify/websocket";
import type { WebSocket } from "ws";
import type { AppDeps } from "../deps.js";
import { buildLiveBoard, type LiveQueueDto } from "../services/liveQueue.js";

function writeSse(raw: NodeJS.WritableStream, event: string, data: unknown): void {
  raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function pipeQueueSse(request: FastifyRequest, reply: FastifyReply, deps: AppDeps): Promise<void> {
  reply.hijack();
  const raw = reply.raw;
  raw.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
    "x-request-id": request.id,
  });
  const board = await buildLiveBoard(deps);
  for (const row of board) writeSse(raw, "queue", row);

  const unsubscribe = deps.hub.subscribe((row: LiveQueueDto) => {
    writeSse(raw, "queue", row);
  });
  const heartbeat = setInterval(() => {
    raw.write(`: heartbeat\n\n`);
  }, 15_000);
  heartbeat.unref();

  const cleanup = () => {
    clearInterval(heartbeat);
    unsubscribe();
  };
  request.raw.on("close", cleanup);
  reply.raw.on("close", cleanup);
}

export async function registerQueueStreams(app: FastifyInstance, deps: AppDeps): Promise<void> {
  await app.register(websocket);

  app.get("/api/v1/stream/queues", async (request, reply) => {
    await pipeQueueSse(request, reply, deps);
  });

  app.get("/api/v1/ws/queues", { websocket: true }, (socket: WebSocket) => {
    let unsubscribe = () => {};
    let closed = false;
    socket.on("close", () => {
      closed = true;
      unsubscribe();
    });
    void buildLiveBoard(deps)
      .then((board) => {
        if (closed) return;
        for (const row of board) {
          socket.send(JSON.stringify({ event: "queue", data: row }));
        }
        unsubscribe = deps.hub.subscribe((row) => {
          if (socket.readyState === socket.OPEN) {
            socket.send(JSON.stringify({ event: "queue", data: row }));
          }
        });
      })
      .catch((error: unknown) => {
        app.log.error(error);
        socket.close();
      });
  });
}
