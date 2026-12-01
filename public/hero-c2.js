/* [FIMMICK] C2 v0.2.5.2 static-first, movie art direction. t757s3623. */
(function(){
const hero=document.querySelector('.c2-hero'); if(!hero)return;
const offset=hero.getBoundingClientRect().top+scrollY;
hero.style.setProperty('--c2-offset',offset+'px');
if(hero.dataset.orb==='v2')return;

/* Static first paint (= reduced-motion / no-WebGL fallback). Deterministic, DPR-aware.
   Rounded-square "data pixels" (never circles — Rule 3) stream along gently curved rays INTO the one circle:
   sparse, small and dim far out (#424241 → #6B6B6A → #CFCFCD), packing tighter, larger and brighter as they arrive
   (#FFFFFF → #F8A6D7). Solid fills only — no alpha, no glow, no gradient (Cleo decision 4 keeps the circle itself flat). */
/* v0.2.5: drawn after the web fonts are ready, so the keep-clear zones use the real line boxes (not fallback-font metrics) */
document.fonts.ready.then(function(){
  const hero=document.querySelector('.c2-hero'), hr=hero.getBoundingClientRect(); const cv=document.getElementById('c2-field'),W=innerWidth,H=hero.clientHeight,dpr=devicePixelRatio||1;
  cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext('2d');g.scale(dpr,dpr);
  const r=document.getElementById('c2-circle').getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top-hr.top+r.height/2,R=r.width/2,mobile=W<600;
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  /* v0.2.5 keep-clear, soft (Willy via parent, "odd black blocks"; Cleo 3). No rectangular voids:
     - zones = the real line boxes of every text (nav, H1, sub, disclaimer, QC label) + the button, the link, the logo, the nav items (incl. the 繁中/EN divider), the scroll/menu icons;
       v0.2.5.2: + the #8BC540 rule above the H1 (at 1280×720 a particle landed 7px above it once the circle moved left). Applied only below 1366 wide: made global it would fade-delete 1 particle at 1440 (15 device px), and ≥1366 must stay pixel-identical to v0.2.5.1;
     - HARD: a particle is deleted if its EDGE (rotated square → circumscribed radius sz·√2/2, conservative) is < 24px from any zone;
     - FADE: from 24 to 24 + 50px the survival chance rises smoothly 0 → 1 (deterministic per-particle hash, no main-RNG draw),
       so the clear area around text ends as thinning density, never as a straight edge;
     - the scene slot is NOT cleared in the static: particles flow through it (Vera/Daphne clear it only while the film plays);
     - the old straight cut-offs (copy box + pad, y > 112/76 top line, slot rectangle) are gone.
     Particles are only deleted, never moved or added by these rules. */
  const HARD=24,FADE=50,zones=[];
  for(const e of document.querySelectorAll('.site-header a,.site-header button,.c2-copy .c2-rule,.c2-hero h1,.c2-sub,.c2-disc,.c2-call,.c2-scan,.c2-scroll')){
    if(!e.getClientRects().length||(e.matches('.c2-copy .c2-rule')&&W>=1366))continue;   // rule zone scoped to <1366 so ≥1366 stays pixel-identical to v0.2.5.1 (global would fade 1 particle at 1440)
    if(e.matches('.c2-call,.c2-scan,.c2-scroll,.site-header a,.site-header button,.c2-copy .c2-rule'))zones.push(e.getBoundingClientRect());
    const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!n.textContent.trim()||!n.parentElement.getClientRects().length)continue;
      const rg=document.createRange();rg.selectNodeContents(n);for(const q of rg.getClientRects())if(q.width>0)zones.push(q)}}
  const rd=(x,y,q)=>Math.hypot(Math.max(q.left-x,0,x-q.right),Math.max(q.top-hr.top-y,0,y-(q.bottom-hr.top)));
  const edge=(x,y,sz)=>Math.min(...zones.map(q=>rd(x,y,q)))-sz*Math.SQRT1_2;
  const hash=(i,j)=>{const v=Math.sin(i*12.9898+j*78.233)*43758.5453;return v-Math.floor(v)};
  const smooth=t=>t*t*(3-2*t);
  const st={hard:0,fade:0,drawn:0};const drawn=[];window.__p={zones:zones.map(q=>[q.left,q.top,q.right,q.bottom]),drawn,st};
  const rays=mobile?120:200, M=mobile?26:34, k=mobile?.62:1;
  const tone=j=>j<3?'#F8A6D7':j<6?(j%2?'#FFFFFF':'#F8A6D7'):j<11?'#FFFFFF':j<17?'#CFCFCD':j<24?'#6B6B6A':'#424241';
  for(let i=0;i<rays;i++){
    const a0=i/rays*Math.PI*2+(rnd()-.5)*.012, len=M*(.45+rnd()*.55);
    for(let j=0;j<len;j++){
      if(j>2&&rnd()<.08+j*.022)continue;                       // streams thin out with distance
      const sz=Math.max(1.6,(7.2-j*.2)*k);
      /* v0.2.5: first row starts 2px (edge) off the circle instead of 10·k from it (no black ring gap); row spacing unchanged */
      const d=R+7.2*k*Math.SQRT1_2+2+(9*j+.62*j*j)*k;
      const a=a0+.0045*j*j*(mobile?.8:1);                      // gentle spiral = motion into the circle
      const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;
      if(!(x>-10&&x<W+10&&y>-10&&y<H+10))continue;
      const e=edge(x,y,sz);
      if(e<HARD){st.hard++;continue}
      if(e<HARD+FADE&&hash(i,j)>smooth((e-HARD)/FADE)){st.fade++;continue}
      g.save();g.translate(x,y);g.rotate(a);g.fillStyle=tone(j);
      g.beginPath();g.roundRect(-sz/2,-sz/2,sz,sz,Math.max(.5,sz*.26));g.fill();g.restore();drawn.push([x,y,sz,a]);st.drawn++;
    }
  }
});

})();

/* MP4 controller: the same once/short/RM rules and localized accessible controls as Vera's reference. */
(function(){
const hero=document.querySelector('.c2-hero');if(!hero)return;
const video=hero.querySelector('video'),ctl=hero.querySelector('.c2-controls'),pause=hero.querySelector('.c2-pause'),skip=hero.querySelector('.c2-skip'),scene=hero.querySelector('.c2-scene');
const zh=(hero.dataset.lang||'').startsWith('zh'), mobile=innerWidth<=600;
const mq=matchMedia('(prefers-reduced-motion: reduce)'), SHORT_MQ='(max-height: 743.98px), (min-width: 601px) and (max-width: 1259.98px)',KEY='fimmick:hero-film:v1';
let done=false,userPaused=false,off=false,started=false,raf=0,hiddenAt=null;
const orb=hero.dataset.orb==='v2';
const position=()=>{
if(orb){video.loop=true;return;}
const r=hero.querySelector('.c2-circle').getBoundingClientRect(),h=hero.getBoundingClientRect();
const s=mobile?1:r.width/600;
Object.assign(video.style,{width:(mobile?390:1440*s)+'px',height:(mobile?844:900*s)+'px',left:(mobile?0:r.left-810*s)+'px',top:(mobile?-64:r.top-h.top-153*s)+'px'});
const poster=mobile?video.dataset.posterMobile:video.dataset.posterDesktop;if(poster)video.poster=poster;
};position();
if(orb){
hero.dataset.motion='poster';
if(mq.matches)return;
const finish=()=>{done=true;video.pause();video.removeAttribute('src');video.load();ctl.hidden=true;hero.dataset.motion='end-frame';};
pause.addEventListener('click',()=>{userPaused=!userPaused;pause.textContent=zh?(userPaused?'播放動畫':'暫停動畫'):(userPaused?'Play animation':'Pause animation');if(userPaused){video.pause();hero.dataset.motion='paused';}else{video.play().then(()=>{hero.dataset.motion='playing';}).catch(finish);}});
skip.addEventListener('click',finish);
const resume=()=>{if(done||userPaused||document.hidden){video.pause();return;}video.play().catch(finish);};
document.addEventListener('visibilitychange',resume);
const start=()=>{if(started)return;started=true;const webm=video.dataset.webm,mp4=mobile&&video.dataset.mobile?video.dataset.mobile:video.dataset.desktop;video.src=(!mobile&&webm&&video.canPlayType('video/webm'))?webm:mp4;ctl.hidden=false;video.play().then(()=>{hero.dataset.motion='playing';}).catch(finish);};
/* Phones keep the poster through the throttled trace. A touch or key starts the film; otherwise it starts after 20s. */
if(mobile){const go=()=>{removeEventListener('pointerdown',go);removeEventListener('keydown',go);setTimeout(start,300);};addEventListener('pointerdown',go,{once:true,passive:true});addEventListener('keydown',go,{once:true});setTimeout(start,20000);return;}
let gate=false;const idle=()=>{if(gate)return;gate=true;'requestIdleCallback'in window?requestIdleCallback(start,{timeout:1000}):setTimeout(start,200)};
try{if(PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')){const observer=new PerformanceObserver(()=>{observer.disconnect();idle()});observer.observe({type:'largest-contentful-paint',buffered:true})}else if(document.readyState==='complete')idle();else addEventListener('load',idle,{once:true});}catch(e){idle();}
setTimeout(start,Math.max(0,4000-performance.now()));
return;
}
const finish=()=>{if(done)return;done=true;video.pause();video.removeAttribute('src');video.load();cancelAnimationFrame(raf);if(ctl.contains(document.activeElement))hero.focus({preventScroll:true});ctl.hidden=true;scene.style.visibility='hidden';scene.textContent='';hero.dataset.motion='end-frame';};
hero.dataset.motion='end-frame';
if(mq.matches){try{localStorage.setItem(KEY,'played')}catch(e){}return;}
if(matchMedia(SHORT_MQ).matches)return;
/* Audit fix 5: no film when the visitor asked to save data; the poster stays. */
if(navigator.connection&&navigator.connection.saveData)return;
try{if(localStorage.getItem(KEY))return;localStorage.setItem(KEY,'played');}catch(e){return;}
const lines=zh?['資料、需求、限期，'+(mobile?'\n':'')+'散落各處。','AI 負責準備。','決定權在您的團隊。']:['Data, requests, deadlines,'+(mobile?'\n':' ')+'everywhere.','AI prepares the work.','Your people decide.'];
const frame=()=>{const t=video.currentTime;const i=t<.75?-1:t<3.25?0:t<6.25?1:t<9.85?2:-1;scene.textContent=i<0?'':lines[i];scene.style.visibility=i<0?'hidden':'visible';
if(i>=0){const start=[.75,3.25,6.25][i],end=[3.25,6.25,9.25][i];const enter=Math.min(1,(t-start)/.35),a=1-Math.pow(1-enter,4);let opacity=a,y=10*(1-a),scale=1;if(i<2&&t>end-.3){const e=Math.pow((t-end+.3)/.3,3);opacity=1-e;y=-8*e;}if(i===2&&t>=9.25){const e=Math.pow(Math.min(1,(t-9.25)/.6),3);opacity=1-e;y=(mobile?150:-150)*e;scale=1-.55*e;}scene.style.opacity=opacity;scene.style.transform='translateY('+y+'px) scale('+scale+')';}
if(t>=10.3){if(ctl.contains(document.activeElement))hero.focus({preventScroll:true});ctl.style.opacity=1-Math.pow(Math.min(1,(t-10.3)/.25),3);if(t>=10.55)ctl.hidden=true;}if(!done&&!video.paused)raf=requestAnimationFrame(frame);};
const resume=()=>{if(!started||done)return;if(document.hidden||off||userPaused){video.pause();cancelAnimationFrame(raf);return;}video.play().then(()=>{hero.dataset.motion='playing';cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);}).catch(finish);};
pause.addEventListener('click',()=>{userPaused=!userPaused;pause.textContent=zh?(userPaused?'播放動畫':'暫停動畫'):(userPaused?'Play animation':'Pause animation');hero.dataset.motion=userPaused?'paused':'playing';resume();});skip.addEventListener('click',finish);video.addEventListener('ended',finish);video.addEventListener('error',finish);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=performance.now();else if(hiddenAt!==null&&performance.now()-hiddenAt>30000){finish();return;}resume();});
new IntersectionObserver(e=>{off=e[e.length-1].intersectionRatio<.25;resume();},{threshold:[0,.25]}).observe(hero);
const width=innerWidth,orientation=screen.orientation?.type;let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth!==width||screen.orientation?.type!==orientation)finish();},150)});mq.addEventListener('change',e=>{if(e.matches)finish();});
/* AV1 WebM (58–63% smaller, same frames) only where the device decodes it smoothly and power-efficiently
   (MediaCapabilities, i.e. in hardware); software AV1 is heavy on low-end devices, so they get the H.264 MP4. */
const pickSrc=()=>{const mp4=mobile?video.dataset.mobile:video.dataset.desktop;const av1=mp4.replace(/\.mp4$/,'-av1.webm');const type='video/webm; codecs="av01.0.05M.08"';const mc=navigator.mediaCapabilities;if(!mc||!mc.decodingInfo||!video.canPlayType(type))return Promise.resolve(mp4);return mc.decodingInfo({type:'file',video:{contentType:type,width:mobile?390:1440,height:mobile?844:900,bitrate:mobile?210000:950000,framerate:30}}).then(r=>r.supported&&r.smooth&&r.powerEfficient?av1:mp4,()=>mp4);};
const start=()=>{if(started||done)return;started=true;pickSrc().then(src=>{if(done)return;video.src=src;ctl.hidden=false;resume();});};
let gate=false;const idle=()=>{if(gate)return;gate=true;'requestIdleCallback'in window?requestIdleCallback(start,{timeout:1000}):setTimeout(start,200)};
try{if(PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')){const observer=new PerformanceObserver(()=>{observer.disconnect();idle()});observer.observe({type:'largest-contentful-paint',buffered:true})}else if(document.readyState==='complete')idle();else addEventListener('load',idle,{once:true});}catch(e){idle();}setTimeout(start,Math.max(0,4000-performance.now()));
})();
