let audioContext=null,volume=.35,voiceEnabled=true;
function context(){if(!audioContext){const Ctx=window.AudioContext||window.webkitAudioContext;if(Ctx)audioContext=new Ctx();}if(audioContext?.state==="suspended")audioContext.resume();return audioContext;}
function tone(freq,start,duration,type="sine",gain=.12,slide=0){
  const ctx=context();if(!ctx)return;
  const osc=ctx.createOscillator(),amp=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,ctx.currentTime+start);
  if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(1,freq+slide),ctx.currentTime+start+duration);
  amp.gain.setValueAtTime(.0001,ctx.currentTime+start);
  amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*volume),ctx.currentTime+start+.015);
  amp.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+start+duration);
  osc.connect(amp);amp.connect(ctx.destination);osc.start(ctx.currentTime+start);osc.stop(ctx.currentTime+start+duration+.03);
}
export const AudioEngine={
  setVolume(v){volume=Math.max(0,Math.min(1,Number(v)/100));},
  setVoice(v){voiceEnabled=Boolean(v);if(!voiceEnabled&&"speechSynthesis"in window)window.speechSynthesis.cancel();},
  alert(){tone(880,0,.09,"triangle",.14);tone(1320,.1,.16,"sine",.11);},
  tick(){tone(660,0,.08,"sine",.12);tone(990,.08,.16,"sine",.10);},
  levelUp(){tone(55,0,.65,"sine",.45,-25);tone(440,.12,.55,"triangle",.12,440);tone(660,.2,.7,"sine",.1,330);tone(880,.32,.75,"sine",.08,440);},
  speak(message){
    if(!voiceEnabled||!("speechSynthesis"in window))return;
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(message);
    utterance.lang="pt-BR";utterance.rate=.96;utterance.pitch=.92;utterance.volume=.95;
    const voices=window.speechSynthesis.getVoices();
    const pt=voices.find(v=>v.lang?.toLowerCase().startsWith("pt-br"))||voices.find(v=>v.lang?.toLowerCase().startsWith("pt"));
    if(pt)utterance.voice=pt;
    window.speechSynthesis.speak(utterance);
  },
  test(){this.alert();this.speak("Bio-System online. Yasmim, seu laboratório de Biomedicina está pronto.");}
};