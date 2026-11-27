import { Router } from "express";
import mongoose from "mongoose";
import Todo from "../models/Todo.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const todos = await Todo.find().sort({ createdAt: 1 });
    res.json(todos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not load todos" });
  }
});

router.post("/", async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

  if (!text) {
    res.status(400).json({ error: "text is required" });
    return;
  }

  try {
    const todo = await Todo.create({ text });
    res.status(201).json(todo);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not save the todo" });
  }
});

router.patch("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Invalid todo id" });
    return;
  }

  const updates = {};

  if (req.body?.text !== undefined) {
    if (typeof req.body.text !== "string" || !req.body.text.trim()) {
      res.status(400).json({ error: "text is required" });
      return;
    }
    updates.text = req.body.text.trim();
  }

  if (req.body?.done !== undefined) {
    if (typeof req.body.done !== "boolean") {
      res.status(400).json({ error: "done must be true or false" });
      return;
    }
    updates.done = req.body.done;
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "Nothing to update" });
    return;
  }

  try {
    const todo = await Todo.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!todo) {
      res.status(404).json({ error: "Todo not found" });
      return;
    }

    res.json(todo);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not update the todo" });
  }
});

router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Invalid todo id" });
    return;
  }

  try {
    const todo = await Todo.findByIdAndDelete(req.params.id);

    if (!todo) {
      res.status(404).json({ error: "Todo not found" });
      return;
    }

    res.json(todo);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not delete the todo" });
  }
});

export default router;
