"use strict";
const $ = id => document.getElementById(id);
const steps = Array.from(document.querySelectorAll("details"));
const key = "ac3-phone-guide-v1";
let done = new Set();
let saved = {};
try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
if (Array.isArray(saved.done)) done = new Set(saved.done.filter(i => steps[i]));
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({done:[...done],repo:$("repo").value,manual:document.body.classList.contains("manual")}));
  } catch {}
}
function route(manual) {
  document.body.classList.toggle("manual",manual);
  $("manual").setAttribute("aria-pressed", String(manual));
  $("agent").setAttribute("aria-pressed", String(!manual));
  $("intro").textContent = manual ? "Use your phone browser and a GitHub account. Follow each step yourself, with no AI connection required." :
    "Copy prompts for Codex or Claude Code. You’ll select the file on your phone and save the finished download.";
  persist();
}
$("manual").onclick = () => route(true);
$("agent").onclick = () => route(false);
const hint = $("hint").textContent;
function personalize() {
  const raw = $("repo").value.trim();
  const repo = raw.replace(/^https:\/\/github\.com\//i,"").replace(/\/$/,"");
  const valid = /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_-][a-z0-9_.-]{0,99}$/i.test(repo) &&
    repo.toLowerCase() !== "ibuhs/ac3ios";
  $("hint").textContent = !raw ? hint : valid ? "Links set for " + repo + ". Verify the Private badge before uploading." :
    "Use your own private copy in owner/name format. The public template cannot receive your files.";
  for (const link of document.querySelectorAll(".direct")) {
    link.hidden = !valid;
    link.removeAttribute("href");
  }
  if (valid) {
    const base = "https://github.com/" + repo;
    $("newRelease").href = base + "/releases/new?tag=game-input";
    $("workflow").href = base + "/actions/workflows/unsigned-ipa.yml";
    $("runs").href = base + "/actions";
  }
  const target = valid ? repo : "my private ac3-build repository (ask me for owner/name if unclear)";
  $("release").value = "Verify " + target + " is private. Stop if public or uncertain. Create a draft GitHub release tagged game-input targeting main and send the edit link. If it exists, send its link without changing it. I will attach scimitar_final.xex and publish it myself. If you lack access, show me how to do this on my phone.";
  $("run").value = "In " + target + ", confirm the repo is private and the published game-input release includes scimitar_final.xex. If either check fails, stop. Otherwise run unsigned-ipa.yml on main once with check_only=false. Send the run link and, if you can monitor it, the signed-in GitHub link to the unsigned-ipa artifact when ready. Don’t publish the IPA. If you can’t run Actions, give me the workflow link.";
  persist();
  return valid;
}
$("repo").value = saved.repo || "";
$("repo").oninput = () => {
  if (done.size) { done.clear(); paint(); }
  personalize();
};
for (const button of document.querySelectorAll(".copy")) {
  const original = button.textContent;
  button.onclick = async () => {
    const field = $(button.dataset.for);
    try {
      await navigator.clipboard.writeText(field.value);
      button.textContent = "Copied ✓";
    } catch {
      field.focus(); field.select();
      button.textContent = "Text selected · Tap Copy";
    }
    setTimeout(() => button.textContent = original, 2400);
  };
}
function paint() {
  $("counter").textContent = done.size === steps.length ? "5 of 5 complete ✓" : done.size + " of 5 complete";
  steps.forEach((step,i) => {
    step.querySelector(".num").textContent = done.has(i) ? "✓" : "0"+(i+1);
    step.querySelector(".finish").textContent = done.has(i) ? "Undo this step" : i === 4 ? "I saved my IPA  ✓" : "Mark complete  →";
    document.querySelector(".track").children[i].classList.toggle("done",done.has(i));
  });
  persist();
}
function focusStep(step) {
  steps.forEach(el => el.open = el === step);
  if (step) {
    step.querySelector("summary").focus({preventScroll:true});
    step.scrollIntoView({block:"start"});
  } else $("counter").scrollIntoView({block:"center"});
}
steps.forEach((step,i) => {
  const bar = document.createElement("button");
  bar.textContent = ["Copy","Extract","Release","Build","Save"][i];
  bar.onclick = () => focusStep(step);
  bar.style.setProperty("--tone",step.style.getPropertyValue("--tone"));
  document.querySelector(".track").append(bar);
  const finish = document.createElement("button");
  finish.className = "finish";
  step.querySelector(".body").append(finish);
  finish.onclick = () => {
    if (done.delete(i)) return paint();
    done.add(i); paint();
    focusStep(steps.find((s,n) => n > i && !done.has(n)) || steps.find((s,n) => !done.has(n)));
  };
});
$("reset").onclick = () => {
  done.clear(); $("repo").value = ""; personalize(); paint(); focusStep(steps[0]);
};
route(Boolean(saved.manual));
personalize();
paint();
if (done.size) steps.forEach((s,i) => s.open = i === steps.findIndex((s,n) => !done.has(n)));
