import { JsonDB, Config } from "node-json-db";
import type { User, Product, Order } from "./types.js";

export const db = new JsonDB(new Config("data/db.json", true, true, "/"));

const users: User[] = [
  { id: 1, name: "Alix", username: "alix", email: "alix@mail.fr" },
  { id: 2, name: "Bob", username: "bob", email: "bob@mail.fr" },
];

const products: Product[] = [
  { id: 1, name: "Clavier", stock: 10 },
  { id: 2, name: "Souris", stock: 5 },
  { id: 3, name: "Écran", stock: 2 },
];

export async function initDb() {
  if (await db.exists("/users")) return;
  const orders: Order[] = [];
  await db.push("/", { users, products, orders });
}

export async function getUsers(): Promise<User[]> {
  return db.getObjectDefault<User[]>("/users", []);
}

export async function getProducts(): Promise<Product[]> {
  return db.getObjectDefault<Product[]>("/products", []);
}

export async function getOrders(): Promise<Order[]> {
  return db.getObjectDefault<Order[]>("/orders", []);
}