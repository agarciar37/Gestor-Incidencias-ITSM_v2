import { MongoClient } from "mongodb";

// if generado por IA para resolver problema de despliegue en DENO
if (Deno.env.get("DENO_DEPLOYMENT_ID") === undefined) {
  await import("jsr:@std/dotenv/load");
}

const uri = Deno.env.get("MONGO_URL");
const dbName = Deno.env.get("DB_NAME");

if (!uri || !dbName) {
  throw new Error("Faltan variables de entorno MONGO_URL o DB_NAME");
}

let client: MongoClient | null = null;
let db: ReturnType<MongoClient["db"]> | null = null;
let connecting: Promise<void> | null = null;

async function connectOnce() {
  if (db) return db;

  if (!client) client = new MongoClient(uri);

  if (!connecting) {
    connecting = client.connect().then(() => {});
  }

  await connecting;
  db = client.db(dbName);
  return db;
}

export async function getDb() {
  return await connectOnce();
}

export async function getCollections() {
  const database = await connectOnce();
  return {
    incidencias: database.collection("incidencias"),
    tareas: database.collection("tareas"),
    audit_log: database.collection("audit_log"),
  };
}
