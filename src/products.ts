import { Router } from "express";
import { getProducts } from "./db.js";

export const productsRouter = Router();

productsRouter.get("/", async (_req, res) => {
  res.status(200).json(await getProducts());
});