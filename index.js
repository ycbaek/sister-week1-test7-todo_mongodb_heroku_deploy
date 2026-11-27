import dns from "node:dns";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import mongoose from "mongoose";
import Todo from "./models/Todo.js";
import todoRouter from "./routes/todos.js";

// Heroku's resolver often refuses mongodb+srv lookups and prefers IPv6.
if (process.env.PORT) {
  dns.setDefaultResultOrder("ipv4first");
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

try {
  process.loadEnvFile();
} catch (error) {
  if (error.code !== "ENOENT") {
    throw error;
  }
}

const app = express();
// Heroku sets PORT and reaches the app from outside the dyno.
const PORT = process.env.PORT || 5000;
const HOST = process.env.PORT ? "0.0.0.0" : "127.0.0.1";
const MONGODB_URI = process.env.MONGODB_URI;
let databaseError = "";

if (!MONGODB_URI) {
  console.error("MONGODB_URI is not set");
  process.exit(1);
}

function databaseMessage(error) {
  return String(error?.message || error).replaceAll(MONGODB_URI, "[mongodb-uri]");
}

app.use(express.json());
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});
app.use("/todos", (req, res, next) => {
  if (mongoose.connection.readyState === 1) {
    next();
    return;
  }
  res.status(503).json({
    error: databaseError || "Connecting to the database",
  });
});
app.use("/todos", todoRouter);
app.use(express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), "public")));

const server = app.listen(PORT, HOST, () => {
  console.log(`Server running on port ${PORT}`);
});

server.on("error", (error) => {
  console.error(error);
  process.exit(1);
});

async function connectDatabase() {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    await mongoose.connect(MONGODB_URI, {
      family: 4,
      serverSelectionTimeoutMS: 10000,
    });
    await Todo.createCollection();
    databaseError = "";
    console.log("mongodb connection success");
  } catch (error) {
    databaseError = databaseMessage(error);
    console.error("MongoDB connection failed");
    console.error(error);
    setTimeout(connectDatabase, 15000);
  }
}

await connectDatabase();
