
const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");

const el = document.getElementById("app");
el.innerHTML = `
  <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial; margin: 24px;">
    <div style="max-width: 1100px; margin: 0 auto; padding: 18px; border: 1px solid #ddd; border-radius: 14px;">
      <h2>KEA Scheduler Trial <span style="display:inline-block;padding:2px 8px;border-radius:999px;border:1px solid #ddd;font-size:12px;margin-left:6px;color:#444;">Netlify Frontend</span></h2>
      <p style="color:#666;font-size:13px;">
        This page uploads files to your backend API. Set <code>VITE_BACKEND_URL</code> in Netlify environment variables.
      </p>

      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
        <label>Template (.xlsx): <input id="template" type="file" accept=".xlsx" /></label>
        <label>Manual schedule (optional, .xlsx): <input id="manual" type="file" accept=".xlsx,.xlsm" /></label>
        <label>Threshold: <input id="threshold" type="number" min="0" value="10" style="width:80px" /></label>
        <label>Upload folder (Chrome/Edge): <input id="folder" type="file" webkitdirectory directory multiple /></label>
        <label>Upload files: <input id="files" type="file" multiple accept=".xlsx,.xlsm" /></label>
        <button id="run" style="cursor:pointer;font-size:14px;padding:8px 10px;">Generate schedule</button>
      </div>

      <div style="height:12px"></div>

      <div id="drop" style="border:2px dashed #aaa;border-radius:14px;padding:22px;text-align:center;">
        <strong>Drag & drop preference sheets here</strong>
        <div style="color:#666;font-size:13px;">Or use the file inputs above.</div>
      </div>

      <h3>Selected preference sheets</h3>
      <ul id="list" style="margin:8px 0;max-height:140px;overflow:auto;"></ul>

      <h3>Result</h3>
      <div id="result" style="color:#666;font-size:13px;">No run yet.</div>
      <pre id="log" style="background:#f7f7f7;padding:12px;border-radius:12px;overflow:auto;max-height:320px;"></pre>

      <div style="margin-top:12px;color:#666;font-size:13px;">
        Backend: <code id="backend"></code>
      </div>
    </div>
  </div>
`;

document.getElementById("backend").textContent = BACKEND_URL || "(not set)";

const drop = document.getElementById("drop");
const list = document.getElementById("list");
const log = document.getElementById("log");
const result = document.getElementById("result");
const fileInput = document.getElementById("files");
const folderInput = document.getElementById("folder");
const templateInput = document.getElementById("template");
const manualInput = document.getElementById("manual");
const thresholdInput = document.getElementById("threshold");
const runBtn = document.getElementById("run");

let selectedFiles = [];

function refreshList(){
  list.innerHTML = "";
  selectedFiles.forEach(f => {
    const li = document.createElement("li");
    li.textContent = f.name;
    list.appendChild(li);
  });
}

function addFiles(files){
  for (const f of files){
    const nm = f.name.toLowerCase();
    if (!nm.endsWith(".xlsx") && !nm.endsWith(".xlsm")) continue;
    selectedFiles.push(f);
  }
  const seen = new Set();
  selectedFiles = selectedFiles.filter(f => (seen.has(f.name) ? false : seen.add(f.name)));
  refreshList();
}

fileInput.addEventListener("change", e => addFiles(e.target.files));
folderInput.addEventListener("change", e => addFiles(e.target.files));

drop.addEventListener("dragover", e => { e.preventDefault(); drop.style.borderColor="#333"; });
drop.addEventListener("dragleave", e => { drop.style.borderColor="#aaa"; });
drop.addEventListener("drop", e => {
  e.preventDefault();
  drop.style.borderColor="#aaa";
  addFiles(e.dataTransfer.files);
});

runBtn.addEventListener("click", async () => {
  if (!BACKEND_URL){
    alert("Set VITE_BACKEND_URL (your deployed backend base URL) in Netlify env vars.");
    return;
  }
  if (!templateInput.files.length){
    alert("Please select the template/master .xlsx first.");
    return;
  }
  if (selectedFiles.length === 0){
    alert("Please select at least one completed preference sheet.");
    return;
  }

  const form = new FormData();
  form.append("template", templateInput.files[0]);
  selectedFiles.forEach(f => form.append("files", f));
  if (manualInput.files.length) form.append("manual_schedule", manualInput.files[0]);
  form.append("threshold", thresholdInput.value || "10");

  result.textContent = "Running...";
  log.textContent = "";

  const resp = await fetch(`${BACKEND_URL}/generate`, { method:"POST", body: form });
  if (!resp.ok){
    const txt = await resp.text();
    result.textContent = "Error";
    log.textContent = txt;
    return;
  }
  const data = await resp.json();
  log.textContent = JSON.stringify(data, null, 2);

  // download links (backend must serve /download)
  let html = "Done.";
  if (data.download_url){
    html += ` <a href="${BACKEND_URL}${data.download_url}" target="_blank" rel="noreferrer">Download schedule</a>`;
  }
  if (data.coverage_url){
    html += ` | <a href="${BACKEND_URL}${data.coverage_url}" target="_blank" rel="noreferrer">Download coverage report</a>`;
  }
  result.innerHTML = html;
});
