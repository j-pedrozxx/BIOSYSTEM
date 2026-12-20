import {Store} from "./stateManager.js";
import {AudioEngine} from "./audioEngine.js";
import {buildReward,EXTRA_OPTIONS} from "./rewardEngine.js";
import {render,showReward,hideReward,toast,navigate} from "./uiRenderer.js";

const $=id=>document.getElementById(id);
let timer=null,remaining=25*60,selectedMinutes=25,paused=true;

function syncExtraMeasures(){
  const meta=EXTRA_OPTIONS[$("extra-category").value]||EXTRA_OPTIONS.artigo;
  $("extra-measure").innerHTML=meta.measures.map(m=>`<option value="${m}">${m}</option>`).join("");
}
function finishMission(topic,category,minutes,source,customAttr=null){
  const entry=Store.recordMission({topic:topic||"Sessão de foco",category,minutes,source,customAttr});
  const reward=buildReward(entry,Store.getState());
  showReward(reward);AudioEngine.tick();
  if(entry.levelResult.leveled){AudioEngine.levelUp();AudioEngine.speak(`Level up. Nível ${entry.levelResult.level}. Rank ${entry.levelResult.rank}.`);}
  else AudioEngine.speak(reward.voice);
}
function updateTimer(){
  $("timer-minutes").textContent=String(Math.floor(remaining/60)).padStart(2,"0");
  $("timer-seconds").textContent=String(remaining%60).padStart(2,"0");
}
function stopTimer(){if(timer){clearInterval(timer);timer=null;}}
function setTimerMode(val){
  stopTimer();paused=true;
  selectedMinutes=val==="custom"?Number($("custom-duration").value||40):Number(val);
  remaining=selectedMinutes*60;updateTimer();
  $("timer-start").disabled=false;$("timer-pause").disabled=true;$("timer-pause").textContent="PAUSE";
}
function startTimer(){
  if(!paused)return;
  const topic=$("session-topic").value.trim()||"Sessão de Biomedicina",category=$("session-category").value;
  if(remaining<=0)setTimerMode(selectedMinutes);
  paused=false;$("timer-start").disabled=true;$("timer-pause").disabled=false;
  timer=setInterval(()=>{remaining--;updateTimer();if(remaining<=0){stopTimer();paused=true;$("timer-start").disabled=false;$("timer-pause").disabled=true;finishMission(topic,category,selectedMinutes,"timer");}},1000);
}

const state=Store.getState();
syncExtraMeasures();render(state);Store.subscribe(render);
AudioEngine.setVolume($("sfx-volume").value);AudioEngine.setVoice($("voice-toggle").checked);

document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.view)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
$("voice-toggle").addEventListener("change",e=>AudioEngine.setVoice(e.target.checked));
$("sfx-volume").addEventListener("input",e=>AudioEngine.setVolume(e.target.value));
$("test-voice").addEventListener("click",()=>AudioEngine.test());
$("daily-report-btn").addEventListener("click",()=>{const msg=Store.buildDailyReport();AudioEngine.alert();AudioEngine.speak(msg);toast("Relatório reproduzido.");});

$("open-profile-modal").addEventListener("click",()=>{
  const p=Store.getState().player;
  $("prof-name").value=p.name;$("prof-title").value=p.title;$("prof-directive").value=p.directive;
  $("profile-modal").classList.remove("hidden");
});
$("prof-close").addEventListener("click",()=>$("profile-modal").classList.add("hidden"));
$("profile-form").addEventListener("submit",e=>{
  e.preventDefault();
  Store.updateProfile({name:$("prof-name").value.trim(),title:$("prof-title").value.trim(),directive:$("prof-directive").value.trim()});
  $("profile-modal").classList.add("hidden");toast("Perfil atualizado.");
});

$("chair-form").addEventListener("submit",e=>{
  e.preventDefault();
  Store.addChair($("chair-name").value.trim(),$("chair-area").value,$("chair-target-hours").value);
  e.target.reset();toast("Cadeira adicionada!");
});
$("topic-log-form").addEventListener("submit",e=>{
  e.preventDefault();
  const entry=Store.logChairTopic($("topic-chair-select").value,$("topic-title").value.trim(),$("topic-hours").value,$("topic-type").value);
  if(entry){const r=buildReward(entry,Store.getState());showReward(r);AudioEngine.tick();e.target.reset();toast("Horas e conteúdo lançados!");}
});
document.addEventListener("click",e=>{
  const delChair=e.target.dataset.delChair;if(delChair){Store.removeChair(delChair);toast("Cadeira removida.");}
  const redeem=e.target.dataset.redeem;if(redeem){if(Store.redeemReward(redeem)){AudioEngine.alert();toast("Recompensa resgatada.");}else toast("GOLD insuficiente.");}
});

$("extra-category").addEventListener("change",syncExtraMeasures);
$("extra-form").addEventListener("submit",e=>{
  e.preventDefault();
  const cat=$("extra-category").value,meta=EXTRA_OPTIONS[cat],mins=Number($("extra-minutes").value)||30;
  finishMission(`${meta.label}: ${$("extra-measure").value}`,"extra",mins,"extra",meta.attr);
  toast("Atividade extra registrada!");
});
$("next-day-btn").addEventListener("click",()=>{
  const ok=Store.simulateNextDay();
  toast(ok?"Novo dia! +1 streak.":"Dia virado. Streak resetado.");
});
document.querySelectorAll(".mode-button").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".mode-button").forEach(x=>x.classList.remove("active"));b.classList.add("active");
  $("custom-duration-wrap").classList.toggle("hidden",b.dataset.minutes!=="custom");setTimerMode(b.dataset.minutes);
}));
$("custom-duration").addEventListener("change",()=>{if(document.querySelector('.mode-button[data-minutes="custom"]').classList.contains("active"))setTimerMode("custom");});
$("timer-start").addEventListener("click",startTimer);
$("timer-pause").addEventListener("click",()=>{if(paused){startTimer();$("timer-pause").textContent="PAUSE";}else{stopTimer();paused=true;$("timer-start").disabled=false;$("timer-pause").textContent="RESUME";}});
$("timer-reset").addEventListener("click",()=>{setTimerMode(String(selectedMinutes));toast("Timer reset.");});
$("manual-log-button").addEventListener("click",()=>{
  const topic=$("session-topic").value.trim(),cat=$("session-category").value;
  const mins=Number(prompt("Quantos minutos concluídos?",String(selectedMinutes)));
  if(!Number.isFinite(mins)||mins<1||mins>600){toast("Duração inválida.");return;}
  finishMission(topic||"Sessão manual",cat,Math.round(mins),"manual");
});
document.addEventListener("change",e=>{
  const id=e.target.dataset.quest;if(!id||!e.target.checked)return;
  const res=Store.completeQuest(id);
  if(res){showReward(buildReward(res,Store.getState()));AudioEngine.tick();toast("Daily quest cleared.");}
});
$("new-quest-form").addEventListener("submit",e=>{e.preventDefault();Store.addQuest($("new-quest-title").value.trim(),$("new-quest-category").value);e.target.reset();toast("Quest adicionada.");});
$("reward-form").addEventListener("submit",e=>{e.preventDefault();Store.addReward($("reward-name").value.trim(),$("reward-cost").value);e.target.reset();toast("Recompensa criada.");});
$("goal-form").addEventListener("submit",e=>{
  e.preventDefault();
  Store.updateGoals({targetHours:Number($("target-hours").value),targetTopics:Number($("target-topics").value),semester:$("target-semester").value.trim(),focus:$("target-focus").value.trim()});
  toast("Metas de Biomedicina atualizadas!");
});
["history-search","history-filter"].forEach(id=>$(id).addEventListener("input",()=>render(Store.getState())));
$("export-data").addEventListener("click",()=>{const blob=new Blob([Store.exportState()],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="bio-system-yasmim-backup.json";a.click();URL.revokeObjectURL(url);toast("Backup exportado.");});
$("modal-close").addEventListener("click",hideReward);$("modal-continue").addEventListener("click",hideReward);
$("modal-chain").addEventListener("click",()=>{hideReward();navigate("cadeiras");});
$("reward-modal").addEventListener("click",e=>{if(e.target.id==="reward-modal")hideReward();});
$("system-clock").textContent=new Date().toLocaleString("pt-BR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
updateTimer();