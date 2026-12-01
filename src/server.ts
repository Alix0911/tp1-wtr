import express from "express";
import { initDb } from "./db.js";
import { usersRouter } from "./users.js";
import { productsRouter } from "./products.js";
import { ordersRouter } from "./orders.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));
app.use("/users", usersRouter);
app.use("/products", productsRouter);
app.use("/orders", ordersRouter);

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

await initDb(); 

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));