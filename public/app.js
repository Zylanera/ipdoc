const tbody = document.getElementById("tbody");
const q = document.getElementById("q");
const onlyFree = document.getElementById("onlyFree");
const onlyUsed = document.getElementById("onlyUsed");
const saveBtn = document.getElementById("saveBtn");
const downloadBtn = document.getElementById("downloadBtn");
const statusEl = document.getElementById("status");
const updatedAtEl = document.getElementById("updatedAt");

let model = { updatedAt: null, items: [] };

function setStatus(msg) {
  statusEl.textContent = msg || "";
}

function render() {
  const query = (q.value || "").trim().toLowerCase();
  const freeOnly = onlyFree.checked;
  const usedOnly = onlyUsed.checked;

  tbody.innerHTML = "";

  for (const row of model.items) {
    const machine = row.machine ?? "";
    const service = row.service ?? "";

    // frei = weder Maschine noch Service gesetzt
    const isFree = machine.trim() === "" && service.trim() === "";

    if (freeOnly && !isFree) continue;
    if (usedOnly && isFree) continue;

    if (query) {
      const hay = `${row.ip} ${machine} ${service}`.toLowerCase();
      if (!hay.includes(query)) continue;
    }

    const tr = document.createElement("tr");
    if (!isFree) tr.classList.add("row-used");

    const tdIp = document.createElement("td");
    tdIp.textContent = row.ip;

    // Maschine
    const tdMachine = document.createElement("td");
    const machineInput = document.createElement("input");
    machineInput.value = machine;
    machineInput.placeholder = "Free / Unused";
    machineInput.addEventListener("input", () => {
      row.machine = machineInput.value;
      tr.classList.toggle(
        "row-used",
        (row.machine ?? "").trim() !== "" || (row.service ?? "").trim() !== ""
      );
    });
    tdMachine.appendChild(machineInput);

    // Service
    const tdSvc = document.createElement("td");
    const svcInput = document.createElement("input");
    svcInput.value = service;
    svcInput.placeholder = "Free / Unused";
    svcInput.addEventListener("input", () => {
      row.service = svcInput.value;
      tr.classList.toggle(
        "row-used",
        (row.machine ?? "").trim() !== "" || (row.service ?? "").trim() !== ""
      );
    });
    tdSvc.appendChild(svcInput);

    tr.appendChild(tdIp);
    tr.appendChild(tdMachine);
    tr.appendChild(tdSvc);
    tbody.appendChild(tr);
  }
}

async function load() {
  setStatus("Lade…");
  const res = await fetch("/api/data");
  if (!res.ok) throw new Error("Load failed");
  model = await res.json();
  updatedAtEl.textContent = model.updatedAt
    ? `Stand: ${new Date(model.updatedAt).toLocaleString()}`
    : "";
  setStatus("");
  render();
}

async function save() {
  setStatus("Speichere…");
  const res = await fetch("/api/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: model.items })
  });
  if (!res.ok) throw new Error("Save failed");
  model = await res.json();
  updatedAtEl.textContent = model.updatedAt
    ? `Stand: ${new Date(model.updatedAt).toLocaleString()}`
    : "";
  setStatus("Gespeichert.");
  setTimeout(() => setStatus(""), 1200);
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(model, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ips.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

q.addEventListener("input", render);
onlyFree.addEventListener("change", () => {
  if (onlyFree.checked) onlyUsed.checked = false;
  render();
});
onlyUsed.addEventListener("change", () => {
  if (onlyUsed.checked) onlyFree.checked = false;
  render();
});
saveBtn.addEventListener("click", () => save().catch(() => setStatus("Fehler beim Speichern.")));
downloadBtn.addEventListener("click", downloadJson);

load().catch(() => setStatus("Fehler beim Laden."));
