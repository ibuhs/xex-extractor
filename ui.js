"use strict";
const el = id => document.getElementById(id);
let url, payload;
el("choose").onclick = () => el("iso").click();
el("iso").onchange = async event => {
  const iso = event.target.files[0];
  if (!iso) return;
  event.target.value = "";
  if (url) URL.revokeObjectURL(url);
  payload = null;
  el("result").hidden = true;
  el("choose").disabled = true;
  el("status").className = "";
  el("status").textContent = "Reading the directory and checking the campaign file…";
  try {
    const file = await extract(iso);
    payload = {files:[file]};
    url = URL.createObjectURL(file);
    el("save").href = url;
    el("share").hidden = !(navigator.share && navigator.canShare?.(payload));
    el("save").className = el("share").hidden ? "" : "secondary";
    el("choose").className = "secondary";
    el("choose").textContent = "Choose another ISO";
    el("status").textContent = "Verified · scimitar_final.xex · 13.5 MB";
    el("result").hidden = false;
  } catch (error) {
    el("status").className = "error";
    el("status").textContent = error.name === "Error" ? error.message :
      "Unable to read this file. Download the ISO to local storage and retry in Safari or Chrome.";
  } finally {
    el("choose").disabled = false;
  }
};
el("share").onclick = async () => {
  try { await navigator.share(payload); }
  catch (error) {
    if (error.name !== "AbortError") el("status").textContent = "Sharing unavailable. Tap Download XEX below.";
  }
};
