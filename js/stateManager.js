const STORAGE_KEY = "bio-system-yasmim-v1";
const today = () => new Date().toISOString().slice(0,10);
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;

export const EQUIPMENT_CATALOG = [
  { id:"eq-pipette", name:"Micropipeta de Precisão", reqStreak:3, icon:"⚗", bonus:"+10% de XP em sessões de bancada e estudo" },
  { id:"eq-micro", name:"Objetiva 100x Imersão", reqStreak:7, icon:"🔬", bonus:"Destaque em análise de lâminas e PER" },
  { id:"eq-biosafety", name:"Cabine de Biossegurança", reqStreak:14, icon:"🛡", bonus:"+1 dia de folga protegido sem perder streak" },
  { id:"eq-labcoat", name:"Jaleco Sênior", reqStreak:21, icon:"🥼", bonus:"Proteção contra penalidades de rotina" },
  { id:"eq-crown", name:"Medalha da Bancada", reqStreak:30, icon:"🏅", bonus:"+25% GOLD em registros acadêmicos" }
];

const seedState = () => ({
  version: 1,
  player: {
    name:"Yasmim",
    title:"BIOMEDICINA · LABORATÓRIO & CLÍNICA",
    directive:"Liberdade total para cadastrar cadeiras, conteúdos, horas de estudo, estágios, bancada e metas acadêmicas.",
    level:1, xp:0, gold:0,
    attributes:{INT:1,LAB:1,AGI:1,PER:1,WIS:1},
    streak:0, lastActiveDate:null, totalMissions:0
  },
  goals:{ targetHours:300, targetTopics:40, semester:"GRADUAÇÃO BIOMED", focus:"Bancada & Diagnóstico" },
  chairs:[
    { id:"c-hema", name:"Hematologia Clínica", area:"analises", targetHours:60, loggedHours:0, topics:[] },
    { id:"c-imuno", name:"Imunologia & Microbiologia", area:"micro", targetHours:60, loggedHours:0, topics:[] },
    { id:"c-bioq", name:"Bioquímica Metabólica", area:"bioquim", targetHours:50, loggedHours:0, topics:[] }
  ],
  quests:[
    {id:"q-bio",title:"Revisar 1 conteúdo de Biomedicina",category:"study",xp:45,gold:12,doneDate:null},
    {id:"q-lab",title:"Prática / protocolo de bancada ou atlas",category:"lab",xp:35,gold:10,doneDate:null},
    {id:"q-paper",title:"Ler artigo ou resumo técnico",category:"reading",xp:25,gold:7,doneDate:null},
    {id:"q-plan",title:"Organizar cadeiras e pendências",category:"personal",xp:20,gold:6,doneDate:null}
  ],
  rewards:[
    {id:"r-coffee",name:"Café especial pós-aula",description:"Pausa merecida após estudo ou bancada.",cost:50,icon:"☕"},
    {id:"r-series",name:"Episódio de série / descanso",description:"Lazer sem culpa no fim do dia.",cost:100,icon:"🎬"},
    {id:"r-book",name:"Livro / Atlas de Biomedicina",description:"Separar verba para material técnico.",cost:280,icon:"📘"}
  ],
  history:[],
  createdAt:new Date().toISOString()
});

function normalizeState(data){
  const base=seedState();
  return {...base,...data,
    player:{...base.player,...data.player,attributes:{...base.player.attributes,...(data.player?.attributes||{})}},
    goals:{...base.goals,...data.goals},
    chairs:Array.isArray(data.chairs)?data.chairs:base.chairs,
    quests:Array.isArray(data.quests)?data.quests:base.quests,
    rewards:Array.isArray(data.rewards)?data.rewards:base.rewards,
    history:Array.isArray(data.history)?data.history:[]
  };
}
let state;
try { state=normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)||"null")||seedState()); }
catch { state=seedState(); }

const listeners=new Set();
function notify(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));listeners.forEach(fn=>fn(state));}
function getState(){return structuredClone(state);}
function subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);}
function xpForNextLevel(level){return 500+(Math.max(0,level-1)*150);}
function rankForLevel(level){if(level>=50)return"S";if(level>=35)return"A";if(level>=22)return"B";if(level>=12)return"C";if(level>=5)return"D";return"E";}
function getEquipment(){return EQUIPMENT_CATALOG.map(eq=>({...eq,unlocked:state.player.streak>=eq.reqStreak}));}
function getTotalHours(){return state.chairs.reduce((acc,c)=>acc+Number(c.loggedHours||0),0);}
function getTotalTopics(){return state.chairs.reduce((acc,c)=>acc+(c.topics?.length||0),0);}

function addXP(amount){
  state.player.xp+=amount;
  let leveled=false;
  while(state.player.xp>=xpForNextLevel(state.player.level)){
    state.player.xp-=xpForNextLevel(state.player.level);
    state.player.level++;
    leveled=true;
  }
  return {leveled,level:state.player.level,rank:rankForLevel(state.player.level)};
}
function updateStreak(){
  const d=today(),last=state.player.lastActiveDate;
  if(last!==d){
    if(last){const diff=(new Date(d)-new Date(last))/(1000*60*60*24);state.player.streak=diff===1?state.player.streak+1:1;}
    else state.player.streak=1;
    state.player.lastActiveDate=d;
  }
}
function recordMission({topic,category,minutes,source="session",customAttr=null}){
  const map={study:{attr:"INT",mult:1.0},lab:{attr:"LAB",mult:1.2},reading:{attr:"PER",mult:.95},personal:{attr:"WIS",mult:1.0},extra:{attr:"PER",mult:1.1}};
  const cfg=map[category]||map.study;
  const xpBuff=state.player.streak>=3?1.10:1.0;
  const goldBuff=state.player.streak>=30?1.25:1.0;
  const xp=Math.max(5,Math.round(minutes*2*cfg.mult*xpBuff));
  const gold=Math.max(2,Math.round(minutes*.45*goldBuff));
  const attrKey=customAttr||cfg.attr;
  state.player.attributes[attrKey]+=Math.max(1,Math.floor(minutes/30));
  if(source==="timer")state.player.attributes.AGI+=1;
  state.player.attributes.WIS+=1;
  const levelResult=addXP(xp);
  state.player.gold+=gold;
  state.player.totalMissions++;
  updateStreak();
  const entry={id:uid(),topic,category,minutes,xp,gold,attribute:attrKey,date:new Date().toISOString(),source};
  state.history.unshift(entry);
  notify();
  return {...entry,attributeGain:Math.max(1,Math.floor(minutes/30)),levelResult};
}
function addChair(name,area,targetHours){
  state.chairs.push({id:uid(),name,area,targetHours:Math.max(1,Number(targetHours)||40),loggedHours:0,topics:[]});
  notify();
}
function removeChair(id){
  state.chairs=state.chairs.filter(c=>c.id!==id);
  notify();
}
function logChairTopic(chairId,topicTitle,hours,modality){
  const chair=state.chairs.find(c=>c.id===chairId);
  if(!chair)return null;
  const h=Math.max(0.25,Number(hours)||1);
  chair.loggedHours=Number((chair.loggedHours+h).toFixed(2));
  chair.topics.unshift({title:topicTitle,hours:h,modality});
  const attrMap={teoria:"INT",pratica:"LAB",revisao:"WIS",microscopia:"PER"};
  const catMap={teoria:"study",pratica:"lab",revisao:"personal",microscopia:"reading"};
  return recordMission({topic:`[${chair.name}] ${topicTitle}`,category:catMap[modality]||"study",minutes:Math.round(h*60),source:"chair-log",customAttr:attrMap[modality]||"INT"});
}
function completeQuest(id){
  const q=state.quests.find(x=>x.id===id);
  if(!q||q.doneDate===today())return null;
  q.doneDate=today();
  const res=recordMission({topic:q.title,category:q.category,minutes:Math.max(10,Math.round(q.xp/2)),source:"daily-quest"});
  return {...res,topic:q.title};
}
function simulateNextDay(){
  const allDone=state.quests.every(q=>q.doneDate===today());
  state.player.streak=allDone?state.player.streak+1:0;
  state.quests.forEach(q=>q.doneDate=null);
  notify();
  return allDone;
}
function updateProfile(profile){state.player={...state.player,...profile};notify();}
function addQuest(title,category){state.quests.push({id:uid(),title,category,xp:30,gold:8,doneDate:null});notify();}
function addReward(name,cost){state.rewards.push({id:uid(),name,description:"Recompensa personalizada.",cost:Number(cost),icon:"✧"});notify();}
function redeemReward(id){const r=state.rewards.find(x=>x.id===id);if(!r||state.player.gold<r.cost)return false;state.player.gold-=r.cost;state.history.unshift({id:uid(),topic:`Resgate: ${r.name}`,category:"reward",minutes:0,xp:0,gold:-r.cost,date:new Date().toISOString(),source:"reward"});notify();return true;}
function updateGoals(goals){state.goals={...state.goals,...goals};notify();}
function getWeeklyStats(){
  const since=new Date();since.setDate(since.getDate()-6);since.setHours(0,0,0,0);
  const rows=state.history.filter(h=>new Date(h.date)>=since&&h.category!=="reward");
  const minutes=rows.reduce((a,b)=>a+b.minutes,0),xp=rows.reduce((a,b)=>a+Math.max(0,b.xp),0);
  const completion=state.quests.length?Math.round(state.quests.filter(q=>q.doneDate===today()).length/state.quests.length*100):0;
  return {minutes,xp,completion};
}
function buildDailyReport(){
  const p=state.player,rank=rankForLevel(p.level);
  const done=state.quests.filter(q=>q.doneDate===today()).length;
  return `Relatório para ${p.name}. Nível ${p.level}, Rank ${rank}. ${done} de ${state.quests.length} missões concluídas. ${getTotalHours().toFixed(1)} horas registradas em ${state.chairs.length} cadeiras.`;
}
function exportState(){return JSON.stringify(state,null,2);}
export const Store={getState,subscribe,recordMission,addChair,removeChair,logChairTopic,completeQuest,simulateNextDay,updateProfile,getEquipment,getTotalHours,getTotalTopics,addQuest,addReward,redeemReward,updateGoals,getWeeklyStats,buildDailyReport,exportState,today,xpForNextLevel,rankForLevel};