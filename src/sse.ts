import type { Response } from "express";
import type { Order, Product } from "./types.js";

type Client = { res: Response; orderId: Order["id"] | null };

const clients = new Set<Client>();
let eventId = Date.now();

export function send(res: Response, event: string, data: unknown) {
  res.write(`id: ${eventId}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function broadcastOrder(event: string, order: Order) {
  eventId++;
  for (const { res, orderId } of clients) {
    if (orderId === null || orderId === order.id) send(res, event, order);
  }
}

export function broadcastStock(product: Product) {
  eventId++;
  for (const { res, orderId } of clients) {
    if (orderId === null) send(res, "stock-updated", product);
  }
}

export function subscribe(res: Response, orderId: Order["id"] | null) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();
  res.write("retry: 5000\n\n"); // délai avant reconnexion

  const client: Client = { res, orderId };
  clients.add(client);
  console.log("abonné connecté, total :", clients.size);

    // évite que le proxy coupe la connexion après 30 s 
  const ping = setInterval(() => res.write(": ping\n\n"), 15_000);

  res.on("close", () => {
    clearInterval(ping);
    clients.delete(client);
    console.log("abonné parti, total :", clients.size);
  });
}