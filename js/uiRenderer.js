import {Store} from "./stateManager.js";
const $=id=>document.getElementById(id);
const catNames={study:"THEORY",lab:"LAB",reading:"PAPERS",personal:"ROUTINE",extra:"EXTRA",reward:"REWARD"};
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function renderQuests(state,target){
  const t=Store.today();
  $(target).innerHTML=state.quests.map(q=>{const done=q.doneDate===t;return `<div class="quest-item ${done?"completed":""}"><input class="quest-check" type="checkbox" data-quest="${q.id}" ${done?"checked disabled":""}><div class="quest-copy"><strong>${escapeHTML(q.title)}</strong><span>${catNames[q.category]||q.category} · DAILY</span></div><span class="quest-xp">+${q.xp} XP</span></div>`}).join("");
}
function renderChairs(state){
  $("chairs-grid").innerHTML=state.chairs.map(c=>{
    const pct=Math.min(100,Math.round((c.loggedHours/(c.targetHours||1))*100));
    const chips=(c.topics||[]).slice(0,4).map(t=>`<span class="topic-chip">${escapeHTML(t.title)} (${t.hours}h)</span>`).join("");
    return `<article class="panel chair-card">
      <div class="chair-top"><span>${escapeHTML(c.area.toUpperCase())}</span><strong>${pct}%</strong></div>
      <h3>${escapeHTML(c.name)}</h3>
      <div class="chair-hours">${c.loggedHours}h / ${c.targetHours}h · ${c.topics.length} conteúdos</div>
      <div class="mini-track"><i style="width:${pct}%"></i></div>
      <div class="topic-chips">${chips||'<span class="topic-chip">Sem conteúdos ainda</span>'}</div>
      <div class="chair-actions"><span class="fine-print" style="margin:0">ID: ${c.id.slice(0,6)}</span><button class="text-button" data-del-chair="${c.id}">REMOVER</button></div>
    </article>`;
  }).join("");
  const sel=$("topic-chair-select");
  const cur=sel.value;
  sel.innerHTML=state.chairs.map(c=>`<option value="${c.id}">${escapeHTML(c.name)}</option>`).join("");
  if(cur && state.chairs.some(c=>c.id===cur))sel.value=cur;
}
function renderEquipment(){
  const list=Store.getEquipment();
  $("equipment-grid").innerHTML=list.map(eq=>`<article class="panel reward-card ${eq.unlocked?"unlocked":"locked"}"><div class="reward-icon">${eq.icon}</div><h3>${escapeHTML(eq.name)}</h3><p>${escapeHTML(eq.bonus)}</p><div class="cost">${eq.unlocked?"EQUIPADO":`DESBLOQUEIA EM ${eq.reqStreak} DIAS`}</div></article>`).join("");
  $("active-equip-count").textContent=`${list.filter(e=>e.unlocked).length} / ${list.length}`;
}
function renderHistory(state){
  const s=$("history-search").value.toLowerCase(),f=$("history-filter").value;
  const rows=state.history.filter(h=>(f==="all"||h.category===f)&&h.topic.toLowerCase().includes(s));
  $("history-table").innerHTML=rows.map(h=>`<tr><td>${new Date(h.date).toLocaleDateString("pt-BR")}</td><td>${escapeHTML(h.topic)}</td><td>${catNames[h.category]||h.category}</td><td>${h.minutes} MIN</td><td>${h.xp>=0?"+":""}${h.xp}</td><td>${h.gold>=0?"+":""}${h.gold}</td></tr>`).join("");
  $("history-empty").classList.toggle("hidden",rows.length>0);
}
function renderRewards(state){
  $("reward-shop").innerHTML=state.rewards.map(r=>`<article class="panel reward-card"><div class="reward-icon">${escapeHTML(r.icon||"✧")}</div><h3>${escapeHTML(r.name)}</h3><p>${escapeHTML(r.description)}</p><div class="cost">${r.cost} GOLD</div><button class="secondary-button" data-redeem="${r.id}" ${state.player.gold<r.cost?"disabled":""}>REDEEM</button></article>`).join("");
}
function renderGoals(state){
  const g=state.goals,hrs=Store.getTotalHours(),topics=Store.getTotalTopics();
  $("hero-chairs").textContent=String(state.chairs.length);
  $("hero-topics").textContent=String(topics);
  $("hero-hours").textContent=`${hrs.toFixed(1)}h`;
  $("hours-progress-label").textContent=`${Math.min(100,Math.round(hrs/(g.targetHours||1)*100))}%`;
  const cards=[
    ["HORAS DO SEMESTRE",`${hrs.toFixed(1)}h`,`Meta: ${g.targetHours}h`],
    ["CONTEÚDOS VISTOS",String(topics),`Meta: ${g.targetTopics} tópicos`],
    ["FOCO ATUAL",g.focus,g.semester]
  ];
  $("goal-grid").innerHTML=cards.map(c=>`<article class="panel goal-card"><h3>${c[0]}</h3><div class="goal-number">${c[1]}</div><p>${c[2]}</p></article>`).join("");
}
function drawRadar(attrs){
  const canvas=$("radar-chart");if(!canvas)return;
  const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,cx=w/2,cy=h/2+3,r=74;
  ctx.clearRect(0,0,w,h);
  const keys=["INT","LAB","AGI","PER","WIS"],max=Math.max(8,...keys.map(k=>attrs[k]));
  for(let ring=1;ring<=4;ring++){ctx.beginPath();keys.forEach((k,i)=>{const a=-Math.PI/2+i*2*Math.PI/5,rr=r*ring/4,x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.strokeStyle="#1f4152";ctx.lineWidth=1;ctx.stroke();}
  keys.forEach((k,i)=>{const a=-Math.PI/2+i*2*Math.PI/5;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.strokeStyle="#1f4152";ctx.stroke();ctx.fillStyle="#94a3b8";ctx.font="10px JetBrains Mono";ctx.textAlign="center";ctx.fillText(k,cx+Math.cos(a)*(r+17),cy+Math.sin(a)*(r+17)+3);});
  ctx.beginPath();keys.forEach((k,i)=>{const a=-Math.PI/2+i*2*Math.PI/5,rr=Math.min(r,Math.max(5,attrs[k]/max*r));const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle="rgba(20,184,166,.22)";ctx.strokeStyle="#00e5ff";ctx.lineWidth=2;ctx.fill();ctx.stroke();
}
export function render(state){
  const p=state.player,next=Store.xpForNextLevel(p.level),rank=Store.rankForLevel(p.level),pct=Math.min(100,p.xp/next*100);
  $("player-name").textContent=p.name.toUpperCase();$("player-title").textContent=p.title;$("main-directive-copy").textContent=p.directive;
  $("rank").textContent=rank;$("level-label").textContent=`LEVEL ${p.level}`;$("gold-label").textContent=`${p.gold} GOLD`;
  $("hours-badge").textContent=`${Store.getTotalHours().toFixed(1)}h TOTAL`;
  $("xp-label").textContent=`${p.xp} / ${next} XP`;$("xp-bar").style.width=`${pct}%`;$("xp-next").textContent=`${next-p.xp} XP TO NEXT LEVEL`;$("xp-percent").textContent=`${Math.floor(pct)}%`;
  $("semester-label").textContent=state.goals.semester;$("streak-label").textContent=`${p.streak} DAYS`;$("missions-label").textContent=p.totalMissions;
  for(const k of ["INT","LAB","AGI","PER","WIS"]){$(`${k.toLowerCase()}-value`).textContent=p.attributes[k];$(`${k.toLowerCase()}-bar`).style.width=`${Math.min(100,p.attributes[k]/30*100)}%`;}
  $("shop-gold").textContent=`${p.gold} GOLD`;
  const st=Store.getWeeklyStats();$("week-minutes").textContent=`${st.minutes} min`;$("week-xp").textContent=`${st.xp} XP`;$("week-completion").textContent=`${st.completion}%`;
  $("quest-date").textContent=new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long"}).toUpperCase();
  renderQuests(state,"daily-quest-preview");renderQuests(state,"daily-quest-list");renderChairs(state);renderEquipment();renderHistory(state);renderRewards(state);renderGoals(state);drawRadar(p.attributes);
}
export function showReward(reward){
  $("reward-summary").textContent=reward.summary;$("reward-xp").textContent=reward.xp;$("reward-attribute").textContent=reward.attribute;$("reward-gold").textContent=reward.gold;$("reward-insight").textContent=reward.insight;$("reward-next").textContent=reward.next;
  $("reward-modal").classList.remove("hidden");
}
export function hideReward(){$("reward-modal").classList.add("hidden");}
export function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600);}
export function navigate(view){document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.view===view));document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${view}`));}