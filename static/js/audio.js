/* ============================================================
   ECONQUEST v4 — Audio Engine
   ============================================================ */

let audioCtx = null;

export function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

export function playSound(type) {
  if (!audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    switch(type) {
      case 'dice':
        osc.type='square';osc.frequency.value=200;
        gain.gain.setValueAtTime(0.15,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.15);
        osc.start(now);osc.stop(now+0.15);break;
      case 'coin':
        osc.type='sine';osc.frequency.setValueAtTime(800,now);osc.frequency.exponentialRampToValueAtTime(1200,now+0.15);
        gain.gain.setValueAtTime(0.2,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.2);
        osc.start(now);osc.stop(now+0.2);break;
      case 'loss':
        osc.type='sawtooth';osc.frequency.setValueAtTime(400,now);osc.frequency.exponentialRampToValueAtTime(150,now+0.3);
        gain.gain.setValueAtTime(0.12,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.3);
        osc.start(now);osc.stop(now+0.3);break;
      case 'correct':
        osc.type='sine';osc.frequency.setValueAtTime(523,now);
        gain.gain.setValueAtTime(0.2,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.35);
        osc.start(now);osc.stop(now+0.35);
        const o2=audioCtx.createOscillator();const g2=audioCtx.createGain();
        o2.connect(g2);g2.connect(audioCtx.destination);
        o2.type='sine';o2.frequency.value=659;
        g2.gain.setValueAtTime(0.2,now+0.12);g2.gain.exponentialRampToValueAtTime(0.001,now+0.4);
        o2.start(now+0.12);o2.stop(now+0.4);break;
      case 'wrong':
        osc.type='square';osc.frequency.setValueAtTime(300,now);osc.frequency.exponentialRampToValueAtTime(100,now+0.4);
        gain.gain.setValueAtTime(0.12,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.4);
        osc.start(now);osc.stop(now+0.4);break;
      case 'victory':
        const notes=[523,659,784,1047];
        notes.forEach((f,i)=>{
          const o=audioCtx.createOscillator();const g=audioCtx.createGain();
          o.connect(g);g.connect(audioCtx.destination);o.type='sine';o.frequency.value=f;
          g.gain.setValueAtTime(0.18,now+i*0.15);g.gain.exponentialRampToValueAtTime(0.001,now+i*0.15+0.4);
          o.start(now+i*0.15);o.stop(now+i*0.15+0.5);
        });break;
      case 'roll':
        osc.type='triangle';osc.frequency.setValueAtTime(150,now);osc.frequency.exponentialRampToValueAtTime(600,now+0.1);
        gain.gain.setValueAtTime(0.1,now);gain.gain.exponentialRampToValueAtTime(0.001,now+0.12);
        osc.start(now);osc.stop(now+0.12);break;
    }
  } catch(e){}
}

export function setupAudioInit() {
  document.addEventListener('click', initAudio, {once:true});
}
