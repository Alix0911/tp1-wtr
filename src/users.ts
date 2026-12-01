import { Router } from "express";
import { getUsers } from "./db.js";

export const usersRouter = Router();

usersRouter.get("/", async (_req, res) => {
  res.status(200).json(await getUsers());
});