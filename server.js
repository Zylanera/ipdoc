import express from "express";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.use(express.json({ limit: "1mb" }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_FILE = path.join(__dirname, "ips.json");

app.use(express.static(PUBLIC_DIR));

function generateDefaultData() {
  const items = [];
  for (let i = 1; i <= 255; i++) {
    items.push({
      ip: `192.168.0.${i}`,
      machine: "",
      service: ""
    });
  }
  return { updatedAt: new Date().toISOString(), items };
}

async function readData() {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);

    // Map: ip -> { machine, service }
    const map = new Map(
      (parsed?.items ?? []).map((x) => [
        x.ip,
        {
          machine: x.machine ?? "",
          service: x.service ?? ""
        }
      ])
    );

    const items = [];
    for (let i = 1; i <= 255; i++) {
      const ip = `192.168.0.${i}`;
      const v = map.get(ip);
      items.push({
        ip,
        machine: v?.machine ?? "",
        service: v?.service ?? ""
      });
    }

    return { updatedAt: parsed?.updatedAt ?? new Date().toISOString(), items };
  } catch {
    const data = generateDefaultData();
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
    return data;
  }
}

async function writeData(data) {
  const payload = {
    updatedAt: new Date().toISOString(),
    items: Array.isArray(data?.items) ? data.items : []
  };
  await fs.writeFile(DATA_FILE, JSON.stringify(payload, null, 2), "utf8");
  return payload;
}

app.get("/api/data", async (_req, res) => {
  try {
    const data = await readData();
    res.json(data);
  } catch {
    res.status(500).json({ error: "Konnte Daten nicht laden." });
  }
});

app.post("/api/save", async (req, res) => {
  try {
    const incoming = req.body;

    const known = new Set();
    for (let i = 1; i <= 255; i++) known.add(`192.168.0.${i}`);

    const items = (incoming?.items ?? [])
      .filter((x) => x && known.has(x.ip))
      .map((x) => ({
        ip: x.ip,
        machine: String(x.machine ?? ""),
        service: String(x.service ?? "")
      }));

    // fehlende ergänzen + normalisieren
    const map = new Map(items.map((x) => [x.ip, { machine: x.machine, service: x.service }]));
    const normalized = [];

    for (let i = 1; i <= 255; i++) {
      const ip = `192.168.0.${i}`;
      const v = map.get(ip);
      normalized.push({
        ip,
        machine: v?.machine ?? "",
        service: v?.service ?? ""
      });
    }

    const saved = await writeData({ items: normalized });
    res.json(saved);
  } catch {
    res.status(500).json({ error: "Konnte nicht speichern." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`IP-Doku läuft: http://localhost:${PORT}`);
});
