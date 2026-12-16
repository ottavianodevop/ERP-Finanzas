(() => {
  "use strict";
  const KEY = "finanzas-personales-v1";
  const $ = id => document.getElementById(id);
  const today = new Date();
  const monthKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
  const money = n => new Intl.NumberFormat("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:0}).format(Number(n)||0);
  const monthName = key => { const [y,m]=key.split("-").map(Number); return new Intl.DateTimeFormat("es-AR",{month:"long",year:"numeric"}).format(new Date(y,m-1,1)); };
  const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  let state = load();
  let activeTab = "dashboard";

  function blank(){return {settings:{spaceName:"Mis finanzas"},entries:[],goals:[],contributions:[]};}
  function load(){try{return {...blank(),...JSON.parse(localStorage.getItem(KEY)||"{}")};}catch{return blank();}}
  function save(){localStorage.setItem(KEY,JSON.stringify(state));render();}
  function selectedMonth(){return $("monthPicker").value || monthKey(today);}
  function dateForMonth(){return `${selectedMonth()}-${String(today.getDate()).padStart(2,"0")}`;}
  function monthEntries(){return state.entries.filter(x=>x.date?.startsWith(selectedMonth()));}
  function monthContributions(){return state.contributions.filter(x=>x.date?.startsWith(selectedMonth()));}
  function total(arr){return arr.reduce((s,x)=>s+Number(x.amount||0),0);}
  function expenseEntries(){return monthEntries().filter(x=>x.type==="fixed"||x.type==="casual");}
  function allExpense(){return total(expenseEntries());}
  function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function empty(msg="Todavía no hay registros en este mes."){return `<div class="empty">${msg}</div>`;}

  function render(){
    const m=selectedMonth(), entries=monthEntries(), income=total(entries.filter(x=>x.type==="income")), expenses=allExpense(), savings=total(monthContributions()), balance=income-expenses-savings;
    $("balance").textContent=money(balance); $("incomeTotal").textContent=money(income); $("expenseTotal").textContent=money(expenses); $("savingTotal").textContent=money(savings);
    $("balanceStatus").textContent=entries.length||savings?"Balance actualizado":"Sin movimientos";
    const ratio=income?Math.min(100,Math.round(expenses/income*100)):0; $("expenseRatio").textContent=ratio+"%"; $("expenseProgress").style.width=ratio+"%";
    $("recentList").innerHTML=renderEntries([...entries,...monthContributions().map(c=>({...c,type:"contribution",name:`Aporte: ${goalName(c.goalId)}`}))].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8),true);
    $("fixedList").innerHTML=renderEntries(entries.filter(x=>x.type==="fixed"));
    $("casualList").innerHTML=renderEntries(entries.filter(x=>x.type==="casual"));
    $("goalList").innerHTML=renderGoals();
    $("historyList").innerHTML=renderHistory();
    $("spaceName").value=state.settings.spaceName||"Mis finanzas";
  }
  function renderEntries(arr, recent=false){
    if(!arr.length)return empty();
    return arr.map(x=>`<div class="item"><div class="item-main"><div class="item-title">${esc(x.name)}</div><div class="item-sub">${esc(x.category||typeLabel(x.type))} · ${formatDate(x.date)} ${x.paid===false?"· Pendiente":""}</div></div><div class="item-amount ${x.type==="income"?"positive":""}">${x.type==="income"?"+":"−"}${money(x.amount)}</div>${recent?"":`<div class="item-actions"><button class="mini-btn" data-edit="${x.id}" data-kind="${x.type}">Editar</button><button class="mini-btn" data-delete="${x.id}" data-kind="${x.type}">×</button></div>`}</div>`).join("");
  }
  function renderGoals(){
    if(!state.goals.length)return empty("Creá un objetivo para empezar a acumular tus ahorros.");
    return state.goals.map(g=>{
      const accumulated=total(state.contributions.filter(c=>c.goalId===g.id)), pct=g.target?Math.min(100,Math.round(accumulated/g.target*100)):0;
      return `<div class="item"><div class="item-main"><div class="item-title">${esc(g.name)}</div><div class="item-sub">${esc(g.reason||"Objetivo de ahorro")} · Meta ${money(g.target)}</div><div class="goal-progress"><i style="width:${pct}%"></i></div><div class="goal-meta"><span>${money(accumulated)} acumulados</span><span>${pct}% ${g.deadline?"· hasta "+formatDate(g.deadline):""}</span></div></div><div class="item-actions"><button class="mini-btn" data-contribute="${g.id}">＋</button><button class="mini-btn" data-delete-goal="${g.id}">×</button></div></div>`;
    }).join("");
  }
  function renderHistory(){
    const months=[...new Set([...state.entries.map(x=>x.date?.slice(0,7)),...state.contributions.map(x=>x.date?.slice(0,7))].filter(Boolean))].sort().reverse();
    if(!months.length)return empty("El historial aparecerá cuando registres movimientos.");
    return months.map(m=>{
      const e=state.entries.filter(x=>x.date?.startsWith(m)), c=state.contributions.filter(x=>x.date?.startsWith(m));
      const inc=total(e.filter(x=>x.type==="income")), out=total(e.filter(x=>x.type==="fixed"||x.type==="casual")), sav=total(c), bal=inc-out-sav;
      return `<div class="history-month"><strong>${esc(cap(monthName(m)))}</strong><span>${money(bal)}</span><div class="item-sub">Ingresos ${money(inc)} · Gastos ${money(out)} · Ahorros ${money(sav)}</div></div>`;
    }).join("");
  }
  function goalName(id){return state.goals.find(g=>g.id===id)?.name||"Objetivo eliminado";}
  function typeLabel(t){return ({fixed:"Gasto fijo",casual:"Gasto ocasional",income:"Ingreso",contribution:"Aporte de ahorro"})[t]||t;}
  function formatDate(s){if(!s)return "";const [y,m,d]=s.split("-");return `${d}/${m}/${y}`;}
  function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
  function switchTab(tab){activeTab=tab;document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${tab}`));}
  function openEntry(type, data=null){
    $("entryForm").reset(); $("entryType").value=type; $("entryDate").value=data?.date||dateForMonth(); $("entryName").value=data?.name||""; $("entryCategory").value=data?.category||""; $("entryAmount").value=data?.amount||"";
    $("entryPaid").checked=data?.paid!==false; $("goalReason").value=data?.reason||""; $("goalTarget").value=data?.target||""; $("goalDeadline").value=data?.deadline||"";
    $("formTitle").textContent=data?"Editar registro":({fixed:"Nuevo gasto fijo",casual:"Nuevo gasto ocasional",income:"Registrar ingreso",goal:"Nuevo objetivo",contribution:"Registrar aporte"})[type];
    $("formEyebrow").textContent=data?"MODIFICAR":"NUEVO REGISTRO";
    $("nameLabel").classList.toggle("hidden",type==="contribution"); $("categoryLabel").classList.toggle("hidden",type==="goal"||type==="contribution");
    $("paidWrap").classList.toggle("hidden",type==="goal"||type==="contribution");
    $("goalFields").classList.toggle("hidden",type!=="goal"); $("contributionFields").classList.toggle("hidden",type!=="contribution");
    $("entryAmount").parentElement.classList.toggle("hidden",type==="goal");
    if(type==="goal"){$("entryName").placeholder="Ej. Viaje";$("entryAmount").value="";$("entryAmount").required=false;}else{$("entryAmount").required=true;}
    if(type==="contribution"){
      $("goalSelect").innerHTML=state.goals.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join("");
      if(data?.goalId)$("goalSelect").value=data.goalId;
    }
    $("entryForm").dataset.editId=data?.id||"";
    $("entryDialog").showModal();
  }
  function closeEntry(){$("entryDialog").close();$("entryAmount").required=true;}
  $("entryForm").addEventListener("submit",e=>{
    e.preventDefault();const type=$("entryType").value, editId=$("entryForm").dataset.editId;
    if(type==="goal"){
      const goal={id:editId||uid(),name:$("entryName").value.trim(),reason:$("goalReason").value.trim(),target:Number($("goalTarget").value),deadline:$("goalDeadline").value};
      if(!goal.name||goal.target<=0){alert("Ingresá un nombre y una meta válida.");return;}
      if(editId)state.goals=state.goals.map(g=>g.id===editId?goal:g);else state.goals.push(goal);
    }else if(type==="contribution"){
      if(!$("goalSelect").value){alert("Primero creá un objetivo de ahorro.");return;}
      state.contributions.push({id:uid(),goalId:$("goalSelect").value,amount:Number($("entryAmount").value),date:$("entryDate").value});
    }else{
      const item={id:editId||uid(),type,name:$("entryName").value.trim(),category:$("entryCategory").value.trim(),amount:Number($("entryAmount").value),date:$("entryDate").value,paid:$("entryPaid").checked};
      if(!item.name||item.amount<=0||!item.date){alert("Completá concepto, monto y fecha.");return;}
      if(editId)state.entries=state.entries.map(x=>x.id===editId?item:x);else state.entries.push(item);
    }
    delete $("entryForm").dataset.editId;closeEntry();save();
  });
  document.addEventListener("click",e=>{
    const tab=e.target.closest("[data-tab]");if(tab)switchTab(tab.dataset.tab);
    const add=e.target.closest("[data-open-form]");if(add)openEntry(add.dataset.openForm);
    const edit=e.target.closest("[data-edit]");if(edit){const item=state.entries.find(x=>x.id===edit.dataset.edit);if(item)openEntry(item.type,item);}
    const del=e.target.closest("[data-delete]");if(del&&confirm("¿Eliminar este movimiento?")){state.entries=state.entries.filter(x=>x.id!==del.dataset.delete);save();}
    const dg=e.target.closest("[data-delete-goal]");if(dg&&confirm("¿Eliminar el objetivo y sus aportes?")){state.goals=state.goals.filter(g=>g.id!==dg.dataset.deleteGoal);state.contributions=state.contributions.filter(c=>c.goalId!==dg.dataset.deleteGoal);save();}
    const con=e.target.closest("[data-contribute]");if(con){if(!state.goals.length)return;openEntry("contribution");$("goalSelect").value=con.dataset.contribute;}
  });
  $("monthPicker").value=monthKey(today);$("monthPicker").addEventListener("change",render);
  $("closeDialog").onclick=closeEntry;$("cancelDialog").onclick=closeEntry;
  $("settingsBtn").onclick=()=>$("settingsDialog").showModal();$("closeSettings").onclick=()=>$("settingsDialog").close();
  $("saveSettings").onclick=()=>{state.settings.spaceName=$("spaceName").value.trim()||"Mis finanzas";$("settingsDialog").close();save();};
  $("exportExcel").onclick=()=>{
    const m=selectedMonth(), rows=[["Fecha","Tipo","Concepto","Categoría","Monto","Estado"]];
    monthEntries().forEach(x=>rows.push([x.date,typeLabel(x.type),x.name,x.category||"",x.amount,x.paid===false?"Pendiente":"Pagado"]));
    monthContributions().forEach(x=>rows.push([x.date,"Aporte de ahorro",goalName(x.goalId),"Ahorros",x.amount,"Registrado"]));
    if(window.XLSX){const wb=XLSX.utils.book_new();const ws=XLSX.utils.aoa_to_sheet(rows);XLSX.utils.book_append_sheet(wb,ws,"Movimientos");const goals=[["Objetivo","Motivo","Meta","Acumulado","Fecha objetivo"],...state.goals.map(g=>[g.name,g.reason,g.target,total(state.contributions.filter(c=>c.goalId===g.id)),g.deadline])];XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(goals),"Ahorros");XLSX.writeFile(wb,`finanzas-${m}.xlsx`);}
    else{const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")).join("\n");download(csv,`finanzas-${m}.csv`,"text/csv;charset=utf-8");}
  };
  $("exportPdf").onclick=()=>{switchTab("history");window.print();};
  $("backupBtn").onclick=()=>download(JSON.stringify(state,null,2),`respaldo-finanzas-${monthKey(today)}.json`,"application/json");
  $("restoreInput").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const parsed=JSON.parse(await file.text());if(!Array.isArray(parsed.entries)||!Array.isArray(parsed.goals)||!Array.isArray(parsed.contributions))throw Error();if(confirm("Esto reemplazará los datos actuales. ¿Continuar?")){state={...blank(),...parsed};save();alert("Respaldo restaurado.");}}catch{alert("El archivo no parece ser un respaldo válido.");}e.target.value="";});
  function download(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
  render();
})();