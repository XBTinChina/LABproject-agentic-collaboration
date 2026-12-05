"use strict";

const $ = id => document.getElementById(id);
const make = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = String(text);
  return node;
};
let studies = [], providers = [];
let selected = 0, maxLiveCalls = 400, currentJob = null;
let result = null, busy = false, jsonPending = false, builder = null, editingBuiltStudy = false;
let providerOffline = false, caseEditor = null, planner = null, guidedBuilder = null;
let batchCaseIds = null; // null means follow single chosenCase()
const bundledStudies = new Map();
const pack = () => studies[selected];
const chosenCase = () => pack().cases.find(c => c.id === $("case").value);
const selectedConditions = () => [...$("conditions").querySelectorAll(":checked")].map(c => c.value);
const live = () => $("live").checked;
const provider = () => providers.find(p => p.id === $("provider").value);
const copy = value => JSON.parse(JSON.stringify(value));
const pretty = id => String(id).replace(/[_-]+/g," ").replace(/^\w/, c => c.toUpperCase());

function roleLabel(id) {
  const match=/^role_(\d+)(?:_|$)/.exec(id||"");
  const name=match && pack()?.study_builder?.roles?.[Number(match[1])-1]?.name;
  return name || pretty(id||"Environment");
}
function notice(text = "", error = false) {
  $("notice").textContent = text;
  $("notice").classList.toggle("error",error);
}
function option(value,label) {
  const node=make("option",label);
  node.value=value;
  return node;
}
function conditionTitle(id) { return pack().conditions[id]?.title || pretty(id); }
function batchRepetitions() {
  const raw = Number($("batch-reps")?.value);
  return Number.isInteger(raw) && raw >= 1 ? Math.min(20, raw) : 1;
}
function selectedBatchCases() {
  const p = pack();
  if (!p) return [];
  if (!batchCaseIds || !batchCaseIds.length) return chosenCase() ? [chosenCase().id] : [];
  const valid = new Set(p.cases.map(c => c.id));
  const kept = batchCaseIds.filter(id => valid.has(id));
  return kept.length ? kept : (chosenCase() ? [chosenCase().id] : []);
}
function conditionActCount(p, condId) {
  const settings = p.conditions[condId]?.settings || {};
  let total = 0;
  for (const step of p.protocol || []) {
    if (step.kind !== "act") continue;
    const when = step.when;
    if (when && typeof when === "object" && !("op" in when)) {
      let excluded = false;
      for (const [rawKey, expected] of Object.entries(when)) {
        const key = rawKey.replace(/^\$/, "");
        if (key.startsWith("settings.") && typeof expected !== "object" &&
            !(typeof expected === "string" && (/^\$/.test(expected) || /\{/.test(expected)))) {
          const parts = key.split(".").slice(1);
          let cur = settings, missing = false;
          for (const part of parts) {
            if (cur && typeof cur === "object" && part in cur) cur = cur[part];
            else { missing = true; break; }
          }
          if (missing || cur !== expected) { excluded = true; break; }
        }
      }
      if (excluded) continue;
    }
    total++;
  }
  return total;
}
function wholeCallLimit() {
  const p = pack();
  if (!p) return 0;
  const condCalls = selectedConditions().reduce((sum, cid) => sum + conditionActCount(p, cid), 0);
  return condCalls * selectedBatchCases().length * batchRepetitions();
}
function renderBatchControls() {
  const p = pack();
  if (!p || !$("batch-cases")) return;
  const active = new Set(selectedBatchCases());
  $("batch-cases").replaceChildren(...p.cases.map(c => {
    const lbl = make("label"); lbl.className = "batch-case-opt";
    const cb = make("input"); cb.type = "checkbox"; cb.value = c.id; cb.checked = active.has(c.id);
    cb.disabled = busy || jsonPending;
    cb.addEventListener("change", () => {
      const checked = [...$("batch-cases").querySelectorAll(":checked")].map(x => x.value);
      if (!checked.length) { cb.checked = true; return; }
      batchCaseIds = checked.length === 1 && checked[0] === chosenCase().id ? null : checked;
      updateBatchBadge();
      invalidate(false);
    });
    lbl.append(cb, make("span", c.title || pretty(c.id)));
    return lbl;
  }));
  updateBatchBadge();
}
function updateBatchBadge() {
  const cases = selectedBatchCases(), reps = batchRepetitions();
  if ($("batch-badge")) {
    $("batch-badge").textContent = (cases.length > 1 || reps > 1)
      ? `${cases.length} case${cases.length === 1 ? "" : "s"} × ${reps} rep${reps === 1 ? "" : "s"}`
      : "1 case × 1 rep";
  }
}
function keyClear() { $("api-key").value=""; }
function liveConnection() {
  const selectedProvider = provider();
  if (!live() || !selectedProvider) return null;
  const model = $("model").value.trim(), apiKey = $("api-key").value.trim();
  const resource = $("resource").value.trim();
  if (!model || !apiKey || (selectedProvider.requires_resource && !resource)) return null;
  return {provider:selectedProvider.id, model, api_key:apiKey, region:$("region").value || "", resource};
}
function safeError(msg) {
  const key=$("api-key").value;
  return key ? String(msg).split(key).join("[redacted]") : String(msg);
}
async function request(path,body) {
  const response=await fetch(path,body===undefined ? {cache:"no-store"} : {
    method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)
  });
  let data;
  try { data=await response.json(); }
  catch {throw new Error("Unable to reach the workbench. Check that the application is running.");}
  if(!response.ok) throw new Error(safeError(data.error || ("The request failed ("+response.status+").")));
  return data;
}
function showJSON() {
  $("full-pack").value=JSON.stringify(pack(),null,2);
  jsonPending=false;
}
function invalidate(refreshJSON=true) {
  result=null;
  $("results").hidden=true;
  if(refreshJSON) showJSON();
  syncButtons();
}
function syncButtons() {
  const ready=Boolean(pack());
  const ct=ready ? selectedConditions().length : 0;
  const max=wholeCallLimit();
  const p=provider();
  const missing=live() && !liveConnection();
  $("run").disabled=busy || jsonPending || !ct || (live() && (missing || max>maxLiveCalls));
  $("run").textContent=busy ? "Running…" : live() ? "Run with "+(p?.label || "provider") : "Run scripted demo";
  if(!busy) {
    const casesN = selectedBatchCases().length, repsN = batchRepetitions();
    const scope = (casesN > 1 || repsN > 1)
      ? ` across ${ct} condition${ct===1?"":"s"} × ${casesN} case${casesN===1?"":"s"} × ${repsN} rep${repsN===1?"":"s"}`
      : ` across ${ct} condition${ct===1?"":"s"}`;
    $("budget").textContent=!live() ? "No API calls or provider charges." :
      !ct ? "Select at least one condition." :
      max>maxLiveCalls ? "This selection allows up to "+max+" model calls. Reduce conditions, cases, repetitions or rounds to stay within "+maxLiveCalls+" per run." :
      "Up to "+max+" billable model call"+(max===1?"":"s")+scope+". Cost depends on your provider and token usage.";
  }
  $("live").disabled=busy || providerOffline || !providers.length;
  $("scripted").disabled=busy;
  $("export").disabled=busy || jsonPending || !ready;
  $("clone").disabled=busy || jsonPending || !ready;
  $("study").disabled=busy || jsonPending || !ready;
  $("import").disabled=busy || jsonPending;
  $("create-study").disabled=busy || jsonPending || !builder;
  $("plan-experiment").disabled=busy || jsonPending || !planner;
  $("discard-json").disabled=busy || !jsonPending;
  $("apply-json").disabled=busy || !jsonPending;
  $("full-pack").disabled=busy; $("case-controls").disabled=busy || jsonPending;
  $("edit-builder").disabled=busy || jsonPending;
  for(const id of ["case","edit-title","context","brief","batch-reps"]) if($(id)) $(id).disabled=busy || jsonPending;
  for(const el of $("roles").querySelectorAll("textarea")) el.disabled=busy || jsonPending;
  for(const el of $("conditions").querySelectorAll("input")) el.disabled=busy || jsonPending;
  for(const el of $("batch-cases").querySelectorAll("input")) el.disabled=busy || jsonPending;
  for(const id of ["batch-all-cases","batch-one-case"]) if($(id)) $(id).disabled=busy || jsonPending;
  for(const id of ["provider","region","resource","model","api-key","clear-key"]) $(id).disabled=busy;
}
function showChoices() {
  $("study").replaceChildren(...studies.map((p,i)=>option(i,p.title)));
  $("study").value=String(selected);
}
function preview() {
  const p=pack(), c=chosenCase(), actor=$("preview-role").value;
  if(!p||!c||!actor) return;
  const parts=[["Shared context",p.context],["Shared case",c.brief],["Role instructions",p.roles[actor]],["Private evidence",c.private?.[actor] || "No private evidence assigned to this role."]];
  $("preview-trace").replaceChildren(...parts.map(([name,text])=>{
    const i=make("div"), body=make("div");
    i.className="preview-step"; body.append(make("b",name),make("p",text || "None")); i.append(body); return i;
  }));
}
function renderRoles() {
  const p=pack(), c=chosenCase(), roleIds=Object.keys(p.roles);
  const previous=$("preview-role").value;
  $("preview-role").replaceChildren(...roleIds.map(id=>option(id,roleLabel(id))));
  if(roleIds.includes(previous)) $("preview-role").value=previous;
  $("role-count").textContent=String(roleIds.length);
  $("roles").replaceChildren(...roleIds.map((id,i)=>{
    const row=make("div");row.className="role-block";
    for(const [type,labelText,source] of [["brief","Responsibilities of "+roleLabel(id),p.roles[id]],["private","Private evidence for "+roleLabel(id)+" in this case",c.private?.[id]||""]]) {
      const label=make("label",labelText), input=make("textarea");
      input.id="role-"+i+"-"+type;label.htmlFor=input.id;input.rows=type==="brief"?3:2;input.value=source;
      input.addEventListener("input",()=>{
        if(type==="brief") p.roles[id]=input.value;
        else {if(!c.private)c.private={};if(input.value)c.private[id]=input.value;else delete c.private[id];}
        invalidate();preview();
      });
      row.append(label,input);
    }
    return row;
  }));
  preview();
}
function displayCase() {
  const c=chosenCase();
  $("case-note").textContent=c.brief||""; $("brief").value=c.brief||"";
  renderRoles();
  if(caseEditor)caseEditor.render();
}
function supportsForm(p) {
  if(!builder || !p.study_builder) return false;
  const sorted=value=>Array.isArray(value)?value.map(sorted):value && typeof value==="object"?
    Object.fromEntries(Object.keys(value).sort().map(k=>[k,sorted(value[k])])):value;
  try {
    if(p.study_builder.version===2 && window.StudioEngine) {
      const rendered=window.StudioEngine.compileStudio(p.study_builder,p.id,p.cases);
      return JSON.stringify(sorted(rendered))===JSON.stringify(sorted(p));
    }
    if(p.study_builder.version===1 && window.DiscussionBuilder) {
      const rendered=window.DiscussionBuilder.compile(p.study_builder,p.id);
      return JSON.stringify(sorted(rendered))===JSON.stringify(sorted(p));
    }
    return false;
  }catch{return false;}
}
function updateEditorAccess() {
  const built=supportsForm(pack());
  $("edit-builder").hidden=!built;
  $("edit-builder").textContent = pack().study_builder?.version === 2 ? "Edit team structure & design" : "Edit discussion design";
  for(const id of ["about-edit","role-edit","case-edit"]) $(id).hidden=built;
}
function updateCaseChoices(caseId) {
  $("case").replaceChildren(...pack().cases.map(c=>option(c.id,c.title||pretty(c.id))));
  $("case").value=caseId;
  renderBatchControls();
}
function renderStudy() {
  const p=pack();
  batchCaseIds = null;
  if($("batch-reps")) $("batch-reps").value = "1";
  $("workspace").hidden=false;$("title").textContent=p.title;$("description").textContent=p.description||"";
  $("edit-title").value=p.title;$("context").value=p.context||"";
  $("case").replaceChildren(...p.cases.map(c=>option(c.id,c.title||pretty(c.id))));
  displayCase();
  renderBatchControls();
  $("conditions").replaceChildren(...Object.entries(p.conditions).map(([id,cond],i)=>{
    const row=make("label");row.className="option";
    const input=make("input"); input.type="checkbox"; input.value=id; input.checked=i<8;
    input.addEventListener("change",()=>invalidate(false));
    const words=make("span");words.append(make("b",conditionTitle(id)));
    if(cond.description) words.append(make("small",cond.description));
    row.append(input,words);return row;
  }));
  updateEditorAccess();
  $("run-state").textContent=""; invalidate();
}
async function applyPack(p,append) {
  await request("api/validate",{pack:p});
  if(append){studies.push(p);selected=studies.length-1;}else studies[selected]=p;
  showChoices();renderStudy();
}
function providerLink(id,url) {
  const link=$(id);
  try {const address=new URL(url);if(address.protocol!=="https:")throw new Error();link.href=address.href;link.hidden=false;}
  catch{link.removeAttribute("href");link.hidden=true;}
}
function configureProvider() {
  keyClear();
  const p=provider();
  $("resource").value="";$("model").value=p?.model || "";
  $("model-suggestions").replaceChildren(...(p?.suggestions||[]).map(v=>option(v,v)));
  $("provider-help").textContent=p?.help || "";
  $("region").replaceChildren(...(p?.regions||[]).map(v=>option(v.id,v.label)));
  $("region-field").hidden=!(p?.regions||[]).length;
  $("resource-field").hidden=!p?.requires_resource;
  $("model-label").textContent=p?.requires_resource?"Azure model deployment name":"Model ID";
  providerLink("provider-doc",p?.docs); providerLink("key-link",p?.keys_url);
  syncButtons();
}
function modeChange() {
  $("demo-hint").hidden=live();$("provider-fields").hidden=!live();
  if(!live()) keyClear();
  $("run-state").textContent="";
  syncButtons();
}
function download(value,name,type="application/json") {
  const blob=new Blob([typeof value==="string"?value:JSON.stringify(value,null,2)+"\n"],{type});
  const url=URL.createObjectURL(blob), a=make("a");
  a.href=url;a.download=name.replace(/[^\w.-]+/g,"_");document.body.append(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function fmt(v){return v===null||v===undefined?"—":typeof v==="object"?JSON.stringify(v):String(v);}
function csvCell(v) {
  let s=v==null ? "" : typeof v==="object" ? JSON.stringify(v) : String(v);
  if(typeof v==="string" && /^[=+@\-\t\r]/.test(s)) s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
}
function scoresCSV() {
  const keys=[...new Set(result.runs.flatMap(r=>Object.keys(r.metrics||{})))];
  const rows=[["study","case","repetition","condition","mode","provider","model","status","workbench_version","workbench_commit",...keys]];
  for(const r of result.runs) rows.push([r.study,r.case,r.repetition||1,r.condition,result.mode,result.provider?.label||"",result.provider?.model||"",r.status,result.workbench_version,result.workbench_commit,...keys.map(k=>r.metrics?.[k])]);
  return rows.map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n";
}
function activeTraceRun() {
  const cond = $("trace-condition").value;
  const caseVal = $("trace-case-wrap").hidden ? null : $("trace-case").value;
  const repVal = $("trace-rep-wrap").hidden ? null : Number($("trace-rep").value);
  return result.runs.find(x =>
    x.condition === cond &&
    (!caseVal || x.case === caseVal) &&
    (!repVal || (x.repetition || 1) === repVal)
  ) || result.runs.find(x => x.condition === cond);
}
function renderTrace() {
  const r=activeTraceRun();
  if(!r){$("events").replaceChildren();return;}
  const actor=$("trace-person").value;
  const events=(r.events||[]).filter(e=>!actor || actor===e.actor);
  $("events").replaceChildren(...events.map(e=>{
    const d=make("details"), summary=make("summary"), body=make("div");
    d.className="event";body.className="detail-body";
    summary.append(make("span",pretty(e.step)),make("small",roleLabel(e.actor)+(e.anonymous?" (anonymous relay)":"")));
    if(e.text){const text=make("p",e.text);text.className="event-text";body.append(text);}
    body.append(make("b","Action"),make("p",e.kind+" · "+fmt(e.value)),make("b","Recipients"),make("p",(e.recipients||[]).map(roleLabel).join(", ")||"Private / no delivery"));
    if(e.error) body.append(make("b","Issue"),make("p",safeError(e.error)));
    if(e.observation!=null)body.append(make("b","Exact participant input"),make("pre",JSON.stringify(e.observation,null,2)));
    d.append(summary,body);return d;
  }));
  if(!events.length)$("events").append(make("p","No recorded turns for this selection."));
}
function renderPeople(){
  const r=activeTraceRun();
  const active=$("trace-person").value, roles=[...new Set((r?.events||[]).map(e=>e.actor).filter(Boolean))];
  $("trace-person").replaceChildren(option("","All actors"),...roles.map(a=>option(a,roleLabel(a))));
  if(roles.includes(active))$("trace-person").value=active;
  renderTrace();
}
function summarizeMetric(values) {
  const clean = values.filter(v => v !== null && v !== undefined);
  if (!clean.length) return "—";
  if (clean.every(v => typeof v === "boolean")) {
    const pct = Math.round((clean.filter(Boolean).length / clean.length) * 100);
    return `${clean.filter(Boolean).length}/${clean.length} (${pct}%)`;
  }
  if (clean.every(v => typeof v === "number")) {
    const mean = clean.reduce((a, b) => a + b, 0) / clean.length;
    return mean.toFixed(3);
  }
  const counts = new Map();
  for (const v of clean) { const s = String(v); counts.set(s, (counts.get(s) || 0) + 1); }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`).join(", ");
}
function renderResults() {
  const runs=result.runs;$("results").hidden=false;
  const distinctCases = [...new Set(runs.map(r => r.case))];
  const distinctReps = [...new Set(runs.map(r => r.repetition || 1))];
  const distinctConds = [...new Set(runs.map(r => r.condition))];
  const isBatch = distinctCases.length > 1 || distinctReps.length > 1 || runs.length > distinctConds.length;
  const scopeLabel = isBatch
    ? `${distinctCases.length} case${distinctCases.length===1?"":"s"} × ${distinctReps.length} rep${distinctReps.length===1?"":"s"} (${runs.length} episodes)`
    : (chosenCase()?.title || pretty(result.case));
  $("res-context").textContent=[scopeLabel,result.mode==="live"?result.provider.label+" · "+result.provider.model:"Scripted demonstration"].join("  /  ");
  const errs=runs.filter(r=>r.status!=="complete").map(r=>conditionTitle(r.condition)+": "+safeError(r.error||r.events?.find(e=>e.error)?.error||"Incomplete run"));
  if(result.skipped_conditions.length) errs.push("Skipped conditions: "+result.skipped_conditions.map(conditionTitle).join(", "));
  $("run-errors").hidden=!errs.length;$("run-errors").textContent=errs.join(" · ");

  const keys=[...new Set(runs.flatMap(r=>Object.keys(r.metrics||{})))];

  // Aggregated condition summary for multi-case / multi-rep batch runs
  const summaryBox = $("batch-summary");
  if (isBatch && summaryBox) {
    summaryBox.hidden = false;
    summaryBox.replaceChildren(make("h3", "Batch summary by condition"));
    const wrap = make("div"); wrap.className = "table-wrap";
    const st = make("table");
    const sh = st.createTHead().insertRow();
    sh.append(make("th", "Outcome (aggregated)"), ...distinctConds.map(c => make("th", conditionTitle(c))));
    const sb = st.createTBody();
    const addAgg = (label, vals) => {
      const tr = sb.insertRow(), th = make("th", label); th.scope = "row";
      tr.append(th, ...vals.map(v => make("td", v)));
    };
    addAgg("Completed episodes", distinctConds.map(c => {
      const cr = runs.filter(r => r.condition === c);
      return `${cr.filter(r => r.status === "complete").length}/${cr.length}`;
    }));
    for (const k of keys) {
      addAgg(pretty(k), distinctConds.map(c => summarizeMetric(runs.filter(r => r.condition === c && r.status === "complete").map(r => r.metrics?.[k]))));
    }
    wrap.append(st);
    summaryBox.append(wrap);
  } else if (summaryBox) {
    summaryBox.hidden = true;
    summaryBox.replaceChildren();
  }

  const table=$("metrics");table.replaceChildren();
  if (!isBatch) {
    const head=table.createTHead().insertRow();head.append(make("th","Outcome"),...runs.map(r=>make("th",conditionTitle(r.condition))));
    const body=table.createTBody();
    const add=(name,values)=>{const row=body.insertRow(),k=make("th",name);k.scope="row";row.append(k,...values.map(v=>make("td",fmt(v))));};
    add("Run status",runs.map(r=>r.status));for(const k of keys)add(pretty(k),runs.map(r=>r.metrics?.[k]));
  } else {
    const head=table.createTHead().insertRow();
    head.append(make("th","Case"),make("th","Rep"),make("th","Condition"),make("th","Status"),...keys.map(k=>make("th",pretty(k))));
    const body=table.createTBody();
    for(const r of runs) {
      const row=body.insertRow();
      row.append(make("td",r.case),make("td",r.repetition||1),make("td",conditionTitle(r.condition)),make("td",r.status),...keys.map(k=>make("td",fmt(r.metrics?.[k]))));
    }
  }

  $("trace-case-wrap").hidden = distinctCases.length <= 1;
  $("trace-case").replaceChildren(...distinctCases.map(cid => option(cid, pack().cases.find(c => c.id === cid)?.title || pretty(cid))));
  $("trace-rep-wrap").hidden = distinctReps.length <= 1;
  $("trace-rep").replaceChildren(...distinctReps.map(rep => option(String(rep), "Rep " + rep)));
  $("trace-condition").replaceChildren(...distinctConds.map(cid => option(cid, conditionTitle(cid))));
  renderPeople();
  $("results").scrollIntoView({behavior:"smooth",block:"start"});
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function liveRun(spec,connection) {
  const started=await request("api/jobs",{...spec,mode:"live",connection});
  if(!started.job_id) throw new Error("The workbench did not return a run ID.");
  currentJob=started.job_id;
  $("job-controls").hidden=false;$("cancel-run").disabled=false;
  let state=started;
  for(;;){
    const done=Number(state.calls_completed)||0, max=Number(state.call_limit)||wholeCallLimit();
    $("job-progress").max=Math.max(1,max);$("job-progress").value=Math.min(done,max);
    $("run-state").textContent=state.status==="cancelling" ?
      "Cancellation requested. The current provider call may finish." :
      done+" model call"+(done===1?"":"s")+" completed · upper bound "+max+". Keep this tab open to see the result.";
    if(["complete","cancelled","failed"].includes(state.status)) {
      $("run-state").textContent=state.status==="cancelled"?"Cancelled after "+done+" model calls.":state.status==="failed"?"The live run stopped.":done+" model call"+(done===1?"":"s")+" completed.";
      if(state.status==="failed" && !(state.runs||[]).length) throw new Error(safeError(state.error||"The live run could not complete."));
      return state;
    }
    await sleep(1000);
    try {state=await request("api/jobs/"+encodeURIComponent(currentJob));}
    catch(error){
      if(error.message.includes("404") || /not found|expired|unknown job/i.test(error.message)) {
        throw new Error("The workbench no longer has this run. Check the server before starting a new live run.");
      }
      $("run-state").textContent="The connection was interrupted. Reconnecting to the same run…";
      await sleep(2000);
    }
  }
}
async function runSelected() {
  if(busy||$("run").disabled)return;
  const p=copy(pack()), caseId=chosenCase().id, cases=selectedBatchCases(), reps=batchRepetitions(), conditions=selectedConditions();
  const isBatch = cases.length > 1 || reps > 1;
  const mode=live()?"live":"scripted";
  const connection=liveConnection();
  const details=mode==="live"?{id:provider().id,label:provider().label,model:connection.model,region:connection.region}:null;
  busy=true;result=null;$("results").hidden=true;syncButtons();notice();$("run-state").textContent=mode==="live"?"Starting the live run…":"Running the example…";
  try {
    const spec=isBatch ? {pack:p,cases,repetitions:reps,conditions} : {pack:p,case:caseId,conditions};
    const data=mode==="live"?await liveRun(spec,connection):await request("api/run",{...spec,mode});
    result={workbench_version:data.workbench_version,workbench_commit:data.workbench_commit ?? null,
      study:p,case:isBatch?"batch":caseId,cases,repetitions:reps,mode,conditions,provider:details,
      runs:data.runs||[],skipped_conditions:data.skipped_conditions||[]};
    if(data.batch) result.batch=data.batch;
    if(data.usage) result.usage=data.usage;
    if(data.error)result.error=safeError(data.error);
    if(mode==="scripted")$("run-state").textContent=isBatch?"Batch demo complete.":"Demo complete.";
    if(result.runs.length)renderResults();
  } catch(e){notice(safeError(e.message),true);$("run-state").textContent=safeError(e.message);}
  finally{busy=false;currentJob=null;$("job-controls").hidden=true;syncButtons();}
}
$("cancel-run").addEventListener("click",async()=>{
  if(!currentJob)return;
  $("cancel-run").disabled=true;
  try {
    await request("api/jobs/"+encodeURIComponent(currentJob)+"/cancel",{});
    $("run-state").textContent="Cancellation requested. Waiting for the current call to finish.";
  }catch(e){
    notice(safeError(e.message),true);$("cancel-run").disabled=false;
  }
});
$("study").addEventListener("change",()=>{selected=Number($("study").value);notice();renderStudy();});
$("case").addEventListener("change",()=>{if(!batchCaseIds) renderBatchControls(); displayCase();invalidate(false);});
$("batch-all-cases").addEventListener("click",()=>{batchCaseIds=pack().cases.map(c=>c.id);renderBatchControls();invalidate(false);});
$("batch-one-case").addEventListener("click",()=>{batchCaseIds=null;renderBatchControls();invalidate(false);});
$("batch-reps").addEventListener("input",()=>{updateBatchBadge();invalidate(false);});
$("preview-role").addEventListener("change",preview);
$("edit-title").addEventListener("input",()=>{pack().title=$("edit-title").value;$("title").textContent=pack().title;showChoices();invalidate();});
$("context").addEventListener("input",()=>{pack().context=$("context").value;invalidate();preview();});
$("brief").addEventListener("input",()=>{chosenCase().brief=$("brief").value;$("case-note").textContent=chosenCase().brief;invalidate();preview();});
$("full-pack").addEventListener("input",()=>{jsonPending=true;invalidate(false);notice("Apply your JSON edits to run or download the revised study.");});
$("apply-json").addEventListener("click",async()=>{try{await applyPack(JSON.parse($("full-pack").value),false);notice("Study changes applied.");}catch(e){notice(e.message,true);}});
$("discard-json").addEventListener("click",()=>{showJSON();syncButtons();notice("Unapplied JSON edits discarded.");});
function addStudyCopy(source) {
  const p=copy(source), old=p.id, ids=new Set(studies.map(s=>s.id));let n=1;
  while(ids.has(old+"_copy_"+n))n++;
  const built=supportsForm(p); p.id=old+"_copy_"+n;p.title=p.title+" (copy "+n+")";if(built)p.study_builder.title=p.title;studies.push(p);selected=studies.length-1;showChoices();renderStudy();
  return p;
}
$("clone").addEventListener("click",()=>{
  const p=addStudyCopy(pack()), built=supportsForm(p);
  if(built){editingBuiltStudy=true;builder.load(p);showBuilder(false);}
  else{$("about-edit").open=true;$("edit-title").focus();$("edit-title").select();}
  notice("Study duplicated. Download this copy to keep it.");
});
$("import").addEventListener("click",()=>$("file").click());
$("file").addEventListener("change",async()=>{
  const f=$("file").files[0];if(!f)return;
  try{if(f.size>950000)throw new Error("Choose a study file smaller than 950 KB.");await applyPack(JSON.parse(await f.text()),true);notice("Study imported for this session.");}
  catch(e){notice(e.message,true);}finally{$("file").value="";}
});
$("export").addEventListener("click",()=>download(pack(),pack().id+".json"));
$("run").addEventListener("click",runSelected);
$("scripted").addEventListener("change",modeChange);$("live").addEventListener("change",modeChange);
$("provider").addEventListener("change",configureProvider);
$("region").addEventListener("change",()=>{
  keyClear(); const p=provider();providerLink("key-link",p?.regions?.find(r=>r.id===$("region").value)?.keys_url || p?.keys_url);syncButtons();
});
$("resource").addEventListener("input",()=>{keyClear();syncButtons();});
$("model").addEventListener("input",syncButtons);$("api-key").addEventListener("input",syncButtons);
$("clear-key").addEventListener("click",()=>{keyClear();syncButtons();$("api-key").focus();});
window.addEventListener("pagehide",keyClear);
$("trace-case").addEventListener("change",renderPeople);$("trace-rep").addEventListener("change",renderPeople);
$("trace-condition").addEventListener("change",renderPeople);$("trace-person").addEventListener("change",renderTrace);
$("download-run").addEventListener("click",()=>download(result,[result.study.id,result.case,result.mode,"results.json"].join("-")));
$("download-scores").addEventListener("click",()=>download(scoresCSV(),[result.study.id,result.case,result.mode,"scores.csv"].join("-"),"text/csv;charset=utf-8"));
$("builder-close").addEventListener("click",()=>$("builder-dialog").close());
$("plan-experiment").addEventListener("click",()=>planner?.open());
function showBuilder(guided) {
  $("discussion-builder").hidden = guided;
  $("guided-builder").hidden = !guided;
  $("builder-dialog").classList.toggle("studio-wide", !guided && Boolean(window.StudioUI));
  $("builder-dialog").showModal();
}
function openGuidedDiscussion() {
  if (!guidedBuilder) {
    guidedBuilder = window.DiscussionBuilder.mount($("guided-builder"), async p => {
      await applyPack(p, true);
      $("builder-dialog").close();
      guidedBuilder = null;
      $("guided-builder").replaceChildren();
      notice("Discussion study created. Check the case and scoring before your pilot.");
    });
    // Keep researcher-written plans out of participant materials. The scaffold uses a fictional case.
    const example = window.DiscussionBuilder.example();
    example.rule = "vote";
    guidedBuilder.load(window.DiscussionBuilder.compile(example));
    $("guided-builder").querySelector("h2").id = "guided-discussion-title";
  }
  showBuilder(true);
}
$("create-study").addEventListener("click",()=>{
  if(!builder)return;
  if(editingBuiltStudy && builder.reset)builder.reset();
  editingBuiltStudy=false;showBuilder(false);
});
$("edit-builder").addEventListener("click",()=>{
  if(!builder?.load)return;builder.load(pack());editingBuiltStudy=true;showBuilder(false);
});
async function start() {
  try{
    if(window.CaseEditor){
      caseEditor=window.CaseEditor.mount($("case-authoring"),{
        getPack:pack,getCase:chosenCase,
        onEdit:()=>{
          const c=chosenCase(); updateCaseChoices(c.id);
          $("case-note").textContent=c.brief || ""; $("brief").value=c.brief || "";
          renderRoles(); updateEditorAccess(); invalidate();
        },
        onDuplicate:id=>{
          updateCaseChoices(id);displayCase();updateEditorAccess();invalidate();
          notice("Case duplicated. The copy is selected.");
        }
      });
    }
    if(window.StudioUI && window.StudioEngine){
      builder=window.StudioUI.mount($("discussion-builder"),{
        mode:"embedded",
        atlasHref:"team-structures.html",
        useLabel:"Use this study",
        onDownloadJson:p=>download(p,p.id+".json"),
        onUse:async p=>{
          const editing=editingBuiltStudy;
          await applyPack(p,!editing);$("builder-dialog").close();
          if(builder?.reset)builder.reset();editingBuiltStudy=false;
          notice(editing?"Team structure design updated.":"Study created in Team Structure Studio. Choose a decision source to run it.");
        }
      }) || {};
    } else if(window.DiscussionBuilder){
      builder=window.DiscussionBuilder.mount($("discussion-builder"),async p=>{
        const editing=editingBuiltStudy;
        await applyPack(p,!editing);$("builder-dialog").close();
        if(builder?.reset)builder.reset();editingBuiltStudy=false;
        notice(editing?"Discussion design updated.":"Discussion study created. Choose a decision source to run it.");
      }) || {};
    }
    const [list,catalog]=await Promise.allSettled([request("api/studies"),request("api/providers")]);
    if(list.status==="rejected")throw list.reason;
    studies=list.value.studies;
    const workbenchVersion = list.value.workbench_version;
    const workbenchCommit = list.value.workbench_commit;
    if (workbenchVersion) {
      $("workbench-version").textContent = "v" + workbenchVersion;
      $("workbench-version").hidden = false;
      const docs = "https://github.com/XBTinChina/LABproject-agentic-collaboration/blob/" + (workbenchCommit || "main") + "/docs/";
      $("proposal-guide-link").href = docs + "proposal-guide.md";
      $("pilot-guide-link").href = docs + "experiment-guide.md";
    }
    for (const source of studies) bundledStudies.set(source.id, copy(source));
    if (window.ExperimentPlanner && window.DesignOptions) {
      planner = window.ExperimentPlanner.mount({
        catalog: window.DesignOptions,
        workbenchVersion, workbenchCommit,
        getConnection: liveConnection,
        getModelName: () => (provider()?.label || "") + " " + $("model").value.trim(),
        openSettings: () => {
          $("connection").scrollIntoView({block:"center"});
          if ($("live").disabled || providerOffline) {
            notice("Live model settings are unavailable. The planner can still suggest designs from the built-in protocols.");
            $("plan-experiment").focus();
          } else {
            if (!live()) { $("live").checked = true; modeChange(); }
            $("provider").focus();
            notice("Choose a provider and enter your key, then reopen Plan an experiment. Your drafts stay in this tab.");
          }
        },
        askModel: (idea, connection) => request("api/design",{idea,connection}),
        getExampleTitle: id => bundledStudies.get(id)?.title,
        openStarter: id => {
          if (id === "builder") {
            openGuidedDiscussion();
            return;
          }
          const source = bundledStudies.get(id);
          if (!source) { notice("This example is unavailable.", true); return; }
          addStudyCopy(source);
          $("case").focus();
          notice("Opened a fresh copy of the example. Adapt its cases and scoring to your plan. Reopen the planner to see your draft.");
        },
        download
      });
    }
    if(catalog.status==="fulfilled"){
      providers=catalog.value.providers||[];
      maxLiveCalls=Number(catalog.value.max_live_calls)||120;
      $("provider").replaceChildren(...providers.map(p=>option(p.id,p.label)));configureProvider();
    }else providerOffline=true;
    if(studies.length){showChoices();renderStudy();}else{notice("Create or import a study to begin.");}
    // Check if the standalone Team Structure Studio handed over a compiled study
    try {
      const pending = window.sessionStorage.getItem("studioPendingStudy");
      if (pending) {
        window.sessionStorage.removeItem("studioPendingStudy");
        await applyPack(JSON.parse(pending), true);
        notice("Loaded study from the Team Structure Studio. Run a scripted check or select a live model.");
      }
    } catch (err) { notice(safeError(err.message), true); }
    modeChange();
    if(providerOffline)notice("The model settings could not be loaded. Scripted studies are available. Reload to retry.",true);
  }catch(e){notice(safeError(e.message),true);}
}
start();
