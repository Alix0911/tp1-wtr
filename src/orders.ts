import { Router } from "express";
import { db, getUsers, getProducts, getOrders } from "./db.js";
import type { Order, Status } from "./types.js";
import { broadcastOrder, broadcastStock, send, subscribe } from "./sse.js";

export const ordersRouter = Router();

const nextStatuses: Record<Status, Status[]> = {
  preparing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isStatus(value: unknown): value is Status {
  return typeof value === "string" && Object.keys(nextStatuses).includes(value);
}

async function changeStatus(order: Order, status: Status) {
  order.status = status;
  broadcastOrder(status === "cancelled" ? "order-cancelled" : "order-updated", order);
  if (status === "cancelled") {
    const products = await getProducts();
    const product = products.find(p => p.id === order.productId);
    if (product) {
      product.stock += order.quantity;
      broadcastStock(product);
    }
    await db.push("/products", products);
  }
  await db.push("/orders", await getOrders());
  if (status === "shipped") scheduleDelivery(order.id);
}

// livre la commande 20 s après son expédition
function scheduleDelivery(id: Order["id"]) {
  setTimeout(async () => {
    const order = (await getOrders()).find(o => o.id === id);
    if (order?.status === "shipped") await changeStatus(order, "delivered");
  }, 20_000);
}

export async function resumeDeliveries() {
  for (const order of await getOrders()) {
    if (order.status === "shipped") scheduleDelivery(order.id);
  }
}

ordersRouter.get("/", async (_req, res) => {
  res.status(200).json(await getOrders());
});

ordersRouter.get("/:id", async (req, res) => {
  const order = (await getOrders()).find(o => o.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: "Commande introuvable" });
  res.status(200).json(order);
});

ordersRouter.get("/:id/stream", async (req, res) => {
  const order = (await getOrders()).find(o => o.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: "Commande introuvable" });
  subscribe(res, order.id);
  send(res, "order-state", order);
});

ordersRouter.post("/", async (req, res) => {
  const { userId, productId, quantity }: Record<string, unknown> = req.body ?? {};
  if (!isPositiveInt(userId) || !isPositiveInt(productId) || !isPositiveInt(quantity))
    return res.status(400).json({ error: "L'user id, le produit id et la quantité doivent être des entiers positifs" });

  const users = await getUsers();
  const products = await getProducts();
  const orders = await getOrders();

  if (!users.some(u => u.id === userId))
    return res.status(404).json({ error: "Utilisateur introuvable" });
  const product = products.find(p => p.id === productId);
  if (!product) return res.status(404).json({ error: "Produit introuvable" });

  if (product.stock < quantity)
    return res.status(409).json({ error: "Stock insuffisant" });
  product.stock -= quantity;

  const id = orders.reduce((max, o) => Math.max(max, o.id), 0) + 1;
  const order: Order = {
    id, userId, productId, quantity,
    status: "preparing",
    createdAt: new Date().toISOString(),
  };

    orders.push(order);
    broadcastOrder("order-created", order);
    broadcastStock(product);

  await db.push("/products", products);
  await db.push("/orders", orders);
  res.status(201).json(order);
});

ordersRouter.patch("/:id", async (req, res) => {
  const order = (await getOrders()).find(o => o.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: "Commande introuvable" });

  const status: unknown = req.body?.status;
  if (!isStatus(status)) return res.status(400).json({ error: "Statut invalide" });
  if (!nextStatuses[order.status].includes(status))
    return res.status(409).json({ error: `Impossible de passer de ${order.status} à ${status}` });

  await changeStatus(order, status);
  res.status(200).json(order);
});