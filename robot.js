/* Mira – animierte Roboter-Assistentin (eigene Figur). Zeichnet sich in #bot und folgt dem App-Zustand. */
(() => {
"use strict";
const host = document.getElementById("bot");
if (!host) return;
const css = document.createElement("style");
css.textContent = `/* ---- Animation (alle Ursprünge in SVG-Koordinaten) ---- */
.vb{transform-box:view-box}
.float{animation:float 4s ease-in-out infinite;transform-origin:200px 300px}
@keyframes float{50%{transform:translateY(-10px)}}
.shadow{animation:shad 4s ease-in-out infinite;transform-origin:200px 500px}
@keyframes shad{50%{transform:scaleX(.82);opacity:.45}}
.thr{animation:thr .18s ease-in-out infinite alternate;transform-origin:200px 432px}
@keyframes thr{to{transform:scaleY(1.15);opacity:.85}}
.hring{transform-box:fill-box;transform-origin:center;animation:hring 1.8s ease-out infinite;opacity:0}
@keyframes hring{0%{transform:translateY(0) scale(.5);opacity:.95}100%{transform:translateY(58px) scale(1.7);opacity:0}}
.hp{animation:hp 1.6s ease-in infinite;opacity:0}
@keyframes hp{0%{transform:translate(0,0);opacity:1}100%{transform:translate(var(--dx),60px);opacity:0}}
#bot[data-state=sleep] .hring,#bot[data-state=sleep] .hp{animation-duration:4s}
.head{animation:head 6s ease-in-out infinite;transform-origin:200px 410px;transition:transform .5s}
@keyframes head{0%,100%{transform:rotate(0)}30%{transform:rotate(-2deg)}70%{transform:rotate(1.6deg)}}
.earL .ring,.earR .ring{animation:spin 6s linear infinite}
.earL .ring{transform-origin:98px 166px}.earR .ring{transform-origin:302px 166px}
@keyframes spin{to{transform:rotate(360deg)}}
.finL{transform-origin:182px 98px;animation:finL 4s ease-in-out infinite}
.finR{transform-origin:218px 98px;animation:finR 4s ease-in-out infinite}
@keyframes finL{50%{transform:rotate(-5deg)}}@keyframes finR{50%{transform:rotate(5deg)}}
.ant{transform-origin:232px 98px;animation:ant 3s ease-in-out infinite}
@keyframes ant{25%{transform:rotate(7deg)}75%{transform:rotate(-6deg)}}
.armL{transform-origin:107px 240px;animation:armL 4s ease-in-out infinite}
.armR{transform-origin:293px 240px;animation:armR 4s ease-in-out infinite}
@keyframes armL{50%{transform:rotate(4deg)}}@keyframes armR{50%{transform:rotate(-4deg)}}
.foreR{transform-origin:296px 272px}.foreL{transform-origin:104px 272px}
.glow{animation:pulse 2.6s ease-in-out infinite}
@keyframes pulse{50%{opacity:.45}}
.chest .wave,.chest .load,.chest .heart,.chest .moon{display:none}
.fx>g{display:none}
.cheeks{opacity:0;transition:opacity .4s}#bot[data-state=happy] .cheeks{opacity:.4}
/* hört zu */
#bot[data-state=listen] .earL .ring,#bot[data-state=listen] .earR .ring{animation-duration:.8s}
#bot[data-state=listen] .head{animation:none;transform:rotate(-4deg)}
#bot[data-state=listen] .fx .rings{display:inline}
#bot[data-state=listen] .chest .wave{display:inline}
#bot[data-state=listen] .chest .idle{display:none}
.rings circle{fill:none;stroke:var(--ac);stroke-width:2;opacity:0;animation:ring 1.8s ease-out infinite;transform-origin:98px 166px}
.rings circle.r{transform-origin:302px 166px}
.rings circle:nth-child(2),.rings circle:nth-child(5){animation-delay:.6s}.rings circle:nth-child(3),.rings circle:nth-child(6){animation-delay:1.2s}
@keyframes ring{0%{transform:scale(.4);opacity:.9}100%{transform:scale(2.2);opacity:0}}
.wave rect{animation:bar .5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
.wave rect:nth-child(2){animation-delay:.1s}.wave rect:nth-child(3){animation-delay:.2s}.wave rect:nth-child(4){animation-delay:.3s}.wave rect:nth-child(5){animation-delay:.15s}
@keyframes bar{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
/* spricht */
#bot[data-state=speak] .chest .wave{display:inline}#bot[data-state=speak] .chest .idle{display:none}
#bot[data-state=speak] .armR{animation:gest 1.2s ease-in-out infinite}
@keyframes gest{50%{transform:rotate(-30deg)}}
/* denkt */
#bot[data-state=think] .head{animation:none;transform:rotate(3deg)}
#bot[data-state=think] .chest .load{display:inline}#bot[data-state=think] .chest .idle{display:none}
.load{animation:spin 1s linear infinite;transform-origin:200px 292px}
#bot[data-state=think] .fx .dots{display:inline}
#bot[data-state=think] .armL{animation:none;transform:rotate(40deg);transition:transform .5s}
.dots circle{fill:var(--ac);animation:dot 1.2s ease-in-out infinite}
.dots circle:nth-child(2){animation-delay:.2s}.dots circle:nth-child(3){animation-delay:.4s}
@keyframes dot{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-6px)}}
/* freut sich */
#bot[data-state=happy] .float{animation:hop .7s ease-in-out infinite}
@keyframes hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-22px)}}
#bot[data-state=happy] .chest .heart{display:inline}#bot[data-state=happy] .chest .idle{display:none}
#bot[data-state=happy] .fx .spark{display:inline}
#bot[data-state=happy] .armL{animation:upL .35s ease-in-out infinite alternate}
#bot[data-state=happy] .armR{animation:upR .35s ease-in-out infinite alternate}
@keyframes upL{from{transform:rotate(30deg)}to{transform:rotate(70deg)}}
@keyframes upR{from{transform:rotate(-30deg)}to{transform:rotate(-70deg)}}
#bot[data-state=happy] .finL{animation:finL .35s ease-in-out infinite}#bot[data-state=happy] .finR{animation:finR .35s ease-in-out infinite}
.spark path{fill:var(--ac2);animation:tw 1.1s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.spark path:nth-child(2){animation-delay:.35s}.spark path:nth-child(3){animation-delay:.7s}.spark path:nth-child(4){animation-delay:.2s}
@keyframes tw{0%,100%{transform:scale(.2);opacity:0}50%{transform:scale(1);opacity:1}}
/* winkt */
#bot[data-state=wave] .armR{animation:wave .45s ease-in-out infinite alternate}
@keyframes wave{from{transform:rotate(-120deg)}to{transform:rotate(-150deg)}}
#bot[data-state=wave] .head{animation:none;transform:rotate(3deg)}
/* nacht */
#bot[data-state=sleep] .float{animation-duration:7s}
#bot[data-state=sleep] .head{animation:none;transform:rotate(5deg) translateY(4px)}
#bot[data-state=sleep] .glow{opacity:.15;animation:none}
#bot[data-state=sleep] .thr{opacity:.25}
#bot[data-state=sleep] .earL .ring,#bot[data-state=sleep] .earR .ring{animation-duration:30s}
#bot[data-state=sleep] .chest .moon{display:inline}#bot[data-state=sleep] .chest .idle{display:none}
#bot[data-state=sleep] .fx .zzz{display:inline}
#bot[data-state=sleep] .body{filter:brightness(.7)}
.zzz text{fill:var(--ac);font-weight:700;opacity:0;animation:z 3s ease-in infinite}
.zzz text:nth-child(2){animation-delay:1s}.zzz text:nth-child(3){animation-delay:2s}
@keyframes z{0%{transform:translate(0,0);opacity:0}30%{opacity:1}100%{transform:translate(18px,-40px);opacity:0}}
.boop .head{animation:boop .5s ease-out!important}
@keyframes boop{35%{transform:rotate(-5deg) scale(1.04)}70%{transform:rotate(2deg)}}
@media (prefers-reduced-motion:reduce){*{animation-duration:8s!important}}
`;
document.head.appendChild(css);
const L = {shell:["#ffffff","#f3ede6","#c9bdb0"],trim:["#f6c9b4","#d08b72","#8e4f3c"],dark:["#2a2f3d","#0c0f17"],ac:"#5eead4",ac2:"#f9a8d4"};
const mir=d=>d.replace(/(-?\d+\.?\d*)[ ,](-?\d+\.?\d*)/g,(m,x,y)=>(400-x)+' '+y);
const g=(id,c,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${c.map((v,i)=>`<stop offset="${(i/(c.length-1)).toFixed(2)}" stop-color="${v}"/>`).join('')}</linearGradient>`;
const screw=(x,y,r=2.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#mb-trim)" stroke="#00000033" stroke-width=".6"/><path d="M${x-r*.6} ${y} H${x+r*.6}" stroke="#0005" stroke-width=".8"/>`;

function build(L){
 return `<defs>
 ${g('mb-shell',L.shell,.6,1)}${g('mb-shellV',[L.shell[0],L.shell[1],L.shell[2]])}${g('mb-trim',L.trim,1,1)}${g('mb-dark',L.dark)}
 <linearGradient id="mb-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4b5563"/><stop offset=".45" stop-color="#e5e7eb"/><stop offset=".6" stop-color="#9ca3af"/><stop offset="1" stop-color="#374151"/></linearGradient>
 <radialGradient id="mb-visor" cx="45%" cy="35%" r="80%"><stop offset="0" stop-color="${L.dark[0]}"/><stop offset="1" stop-color="${L.dark[1]}"/></radialGradient>
 <radialGradient id="mb-hl" cx="30%" cy="25%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <radialGradient id="mb-aglow"><stop offset="0" stop-color="${L.ac}" stop-opacity=".8"/><stop offset="1" stop-color="${L.ac}" stop-opacity="0"/></radialGradient>
 <radialGradient id="mb-halo"><stop offset="0" stop-color="${L.ac}" stop-opacity=".22"/><stop offset="1" stop-color="${L.ac}" stop-opacity="0"/></radialGradient>
 <radialGradient id="mb-ao"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
 <clipPath id="mb-bclip"><path d="M200 94 C268 94 300 118 300 172 L298 226 C294 296 256 362 214 394 C206 400 194 400 186 394 C144 362 106 296 102 226 L100 172 C100 118 132 94 200 94 Z"/></clipPath><clipPath id="mb-vclip"><rect x="124" y="118" width="152" height="90" rx="40"/></clipPath>
 </defs>
 <ellipse class="shadow vb" cx="200" cy="502" rx="70" ry="9" fill="#000" opacity=".5"/>
 <g class="float vb"><g class="body">
  <!-- Schwebe-Emitter mit Ringen und Partikeln -->
  <g class="hover">
   ${[0,1,2,3].map(i=>`<ellipse class="hring" cx="200" cy="414" rx="20" ry="5" fill="none" stroke="${L.ac}" stroke-width="2.2" style="animation-delay:${i*.45}s"/>`).join('')}
   ${[...Array(9)].map((_,i)=>`<circle class="hp" cx="${186+((i*7)%28)}" cy="414" r="${1.6+(i%3)*.9}" fill="${i%3?L.ac:'#fff'}" style="animation-delay:${(i*.27).toFixed(2)}s;--dx:${((i%5)-2)*7}px"/>`).join('')}
   <ellipse class="thr vb" cx="200" cy="418" rx="24" ry="14" fill="url(#mb-aglow)"/>
  </g>
  <ellipse cx="200" cy="404" rx="20" ry="6" fill="url(#mb-dark)"/>
  <ellipse cx="200" cy="404" rx="15" ry="3.6" fill="none" stroke="${L.ac}" stroke-width="2.5" class="glow"/>
  <ellipse cx="200" cy="405" rx="9" ry="2" fill="#fff" opacity=".6" class="glow"/>
  <g class="head vb">
   <!-- Ohren -->
   <g class="earL"><ellipse cx="104" cy="166" rx="12" ry="30" fill="url(#mb-trim)"/><ellipse cx="98" cy="166" rx="14" ry="30" fill="url(#mb-shell)"/>
    <circle class="ring vb" cx="98" cy="166" r="14" fill="none" stroke="url(#mb-trim)" stroke-width="3" stroke-dasharray="6 4"/><circle cx="98" cy="166" r="6" fill="${L.ac}" class="glow"/><circle cx="96" cy="164" r="2" fill="#fff" opacity=".8"/></g>
   <g class="earR"><ellipse cx="296" cy="166" rx="12" ry="30" fill="url(#mb-trim)"/><ellipse cx="302" cy="166" rx="14" ry="30" fill="url(#mb-shell)"/>
    <circle class="ring vb" cx="302" cy="166" r="14" fill="none" stroke="url(#mb-trim)" stroke-width="3" stroke-dasharray="6 4"/><circle cx="302" cy="166" r="6" fill="${L.ac}" class="glow"/><circle cx="300" cy="164" r="2" fill="#fff" opacity=".8"/></g>
   <!-- Flossen -->
   <g class="finL vb"><path d="M176 100 C164 86 148 78 132 76 C146 84 156 94 164 106 Z" fill="url(#mb-metal)"/><path d="M170 99 C160 89 148 82 138 79" stroke="${L.ac}" stroke-width="1.4" fill="none" class="glow"/></g>
   <g class="finR vb"><path d="M224 100 C236 86 252 78 268 76 C254 84 244 94 236 106 Z" fill="url(#mb-metal)"/><path d="M230 99 C240 89 252 82 262 79" stroke="${L.ac}" stroke-width="1.4" fill="none" class="glow"/></g>
   <g class="ant vb"><path d="M232 100 L244 64" stroke="url(#mb-metal)" stroke-width="3" stroke-linecap="round"/><circle cx="245" cy="61" r="2.6" fill="${L.ac}" class="glow"/></g>
   <!-- Ein-Stück-Körper -->
   <path d="M200 94 C268 94 300 118 300 172 L298 226 C294 296 256 362 214 394 C206 400 194 400 186 394 C144 362 106 296 102 226 L100 172 C100 118 132 94 200 94 Z" fill="url(#mb-shell)"/>
   <path d="M200 94 C268 94 300 118 300 172 L298 226 C294 296 256 362 214 394 C206 400 194 400 186 394 C144 362 106 296 102 226 L100 172 C100 118 132 94 200 94 Z" fill="url(#mb-hl)" opacity=".5"/>
   <g clip-path="url(#mb-bclip)">
   <path d="M282 150 C290 200 292 290 290 336 C288 370 266 392 230 400" stroke="#000" stroke-opacity=".08" stroke-width="10" fill="none" stroke-linecap="round"/>
   <path d="M126 112 C146 102 170 98 190 98" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
   <!-- Fugen & Details -->
   <path d="M100 246 C140 256 260 256 300 246" stroke="#0002" stroke-width="1.6" fill="none"/>
   <path d="M100 248 C140 258 260 258 300 248" stroke="#fff" stroke-opacity=".5" stroke-width="1" fill="none"/>
   <path d="M156 256 C160 320 176 370 192 396 M244 256 C240 320 224 370 208 396" stroke="#0002" stroke-width="1.2" fill="none"/>
   <path d="M120 318 C160 330 240 330 280 318" stroke="url(#mb-trim)" stroke-width="3" fill="none"/><path d="M104 250 C140 260 260 260 296 250" stroke="${L.ac}" stroke-width="1.2" fill="none" opacity=".55" class="glow"/>
   ${[0,1,2,3].map(i=>`<rect x="122" y="${270+i*6}" width="18" height="2.4" rx="1.2" fill="#0003"/><rect x="260" y="${270+i*6}" width="18" height="2.4" rx="1.2" fill="#0003"/>`).join('')}
   ${screw(118,128,2.2)}${screw(282,128,2.2)}${screw(122,232,2.2)}${screw(278,232,2.2)}${screw(170,328)}${screw(230,328)}
   
   </g>
   <!-- Status-Ring -->
   <g class="chest">
    <circle cx="200" cy="292" r="22" fill="url(#mb-trim)"/><circle cx="200" cy="292" r="18" fill="url(#mb-visor)"/>
    <g class="idle"><circle cx="200" cy="292" r="6" fill="${L.ac}" class="glow"/><circle cx="200" cy="292" r="11" fill="none" stroke="${L.ac}" stroke-width="1.5" opacity=".5"/></g>
    <g class="wave" fill="${L.ac}">${[-8,-4,0,4,8].map(x=>`<rect x="${198.5+x}" y="284" width="3" height="16" rx="1.5"/>`).join('')}</g>
    <g class="load vb"><circle cx="200" cy="292" r="10" fill="none" stroke="${L.ac}" stroke-width="3" stroke-dasharray="15 48" stroke-linecap="round"/></g>
    <path class="heart" d="M200 301 C186 292 190 282 196 284 C198 285 200 287 200 289 C200 287 202 285 204 284 C210 282 214 292 200 301 Z" fill="${L.ac2}"/>
    <path class="moon" d="M203 283 A9.5 9.5 0 1 0 208 299 A7.5 7.5 0 1 1 203 283 Z" fill="${L.ac}" opacity=".7"/>
    <ellipse cx="194" cy="285" rx="7" ry="3" fill="#fff" opacity=".18" transform="rotate(-25 194 285)"/>
   </g>
   <!-- Bildschirm -->
   <rect x="116" y="110" width="168" height="106" rx="46" fill="url(#mb-trim)"/>
   <rect x="120" y="114" width="160" height="98" rx="42" fill="#0a0c12"/>
   <rect x="124" y="118" width="152" height="90" rx="40" fill="url(#mb-visor)"/>
   <g clip-path="url(#mb-vclip)"><g id="mb-dimdots"></g><g id="mb-dots"></g><g id="mb-wdots"></g><g id="mb-cheeks"></g>
    <path d="M132 136 C150 120 190 118 214 120 L212 128 C188 126 154 130 136 146 Z" fill="#fff" opacity=".1"/></g>
   <rect x="124" y="118" width="152" height="90" rx="40" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>
   <!-- Arme -->
   <g class="armL vb"><path d="M100 232 C84 248 78 292 86 336 C89 350 100 350 103 336 C108 300 114 268 114 246 Z" fill="url(#mb-shell)"/><path d="M100 232 C84 248 78 292 86 336 C89 350 100 350 103 336 C108 300 114 268 114 246 Z" fill="url(#mb-hl)" opacity=".4"/><path d="M88 300 C90 318 92 330 95 340" stroke="url(#mb-trim)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M96 252 C92 270 90 290 90 300" stroke="#fff" stroke-width="2.4" opacity=".7" stroke-linecap="round" fill="none"/><circle cx="107" cy="240" r="9" fill="url(#mb-metal)"/><circle cx="107" cy="240" r="3.5" fill="${L.ac}" class="glow"/></g>
   <g class="armR vb"><path d="${mir('M100 232 C84 248 78 292 86 336 C89 350 100 350 103 336 C108 300 114 268 114 246 Z')}" fill="url(#mb-shell)"/><path d="${mir('M100 232 C84 248 78 292 86 336 C89 350 100 350 103 336 C108 300 114 268 114 246 Z')}" fill="url(#mb-hl)" opacity=".25"/><path d="${mir('M88 300 C90 318 92 330 95 340')}" stroke="url(#mb-trim)" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="293" cy="240" r="9" fill="url(#mb-metal)"/><circle cx="293" cy="240" r="3.5" fill="${L.ac}" class="glow"/></g>
  </g>
 </g></g>
 <g class="fx">
  <g class="rings vb"><circle cx="100" cy="166" r="20"/><circle cx="100" cy="166" r="20"/><circle cx="100" cy="166" r="20"/><circle class="r" cx="300" cy="166" r="20"/><circle class="r" cx="300" cy="166" r="20"/><circle class="r" cx="300" cy="166" r="20"/></g>
  <g class="dots"><circle cx="300" cy="80" r="5"/><circle cx="318" cy="68" r="6"/><circle cx="338" cy="54" r="7"/></g>
  <g class="spark">${[[80,110,10],[320,100,8],[340,260,9],[62,280,7]].map(([x,y,s])=>`<path d="M${x} ${y+s*.9} C${x-s*1.6} ${y-s*.1} ${x-s*.8} ${y-s*1.1} ${x} ${y-s*.3} C${x+s*.8} ${y-s*1.1} ${x+s*1.6} ${y-s*.1} ${x} ${y+s*.9} Z"/>`).join('')}</g>
  <g class="zzz"><text x="290" y="100" font-size="18">z</text><text x="290" y="100" font-size="24">z</text><text x="290" y="100" font-size="30">Z</text></g>
 </g>`;
}

// ---- LED-Matrix ----
const X0=126,Y0=120,SP=4.4,COLS=35,ROWS=20;let dots=[],wdots=[],L0;
function initMatrix(L){
 const NS='http://www.w3.org/2000/svg',dim=document.getElementById('mb-dimdots'),on=document.getElementById('mb-dots'),wh=document.getElementById('mb-wdots'),ch=document.getElementById('mb-cheeks');
 dots=[];wdots=[];let d1='',c='';
 for(let r=0;r<ROWS;r++)for(let k=0;k<COLS;k++){const x=X0+k*SP+(r%2?SP/2:0),y=Y0+r*SP;d1+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5"/>`;
  const a=document.createElementNS(NS,'circle');a.setAttribute('cx',x);a.setAttribute('cy',y);a.setAttribute('r',1.75);a.setAttribute('opacity',0);on.appendChild(a);
  const b=document.createElementNS(NS,'circle');b.setAttribute('cx',x);b.setAttribute('cy',y);b.setAttribute('r',1.75);b.setAttribute('opacity',0);wh.appendChild(b);
  dots.push({x,y,a,b,v:0,w:0});
  if((Math.hypot(x-150,y-178)<9)||(Math.hypot(x-250,y-178)<9))c+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7"/>`;}
 dim.innerHTML=d1;dim.setAttribute('fill','#fff');dim.setAttribute('opacity','.06');
 on.setAttribute('fill',L.ac);on.setAttribute('style',`filter:drop-shadow(0 0 1.5px ${L.ac})`);wh.setAttribute('fill','#fff');
 ch.innerHTML=c;ch.setAttribute('fill',L.ac2);ch.setAttribute('class','cheeks');
}
let lx=0,ly=0,tlx=0,tly=0,blink=1,nextBlink=performance.now()+2500,state='idle';
function ell(x,y,cx,cy,rx,ry){const d=((x-cx)/rx)**2+((y-cy)/ry)**2;return d<=1?Math.min(1,(1-d)*3+.35):0}
function face(x,y,t){
 let v=0,w=0;const ex=[160,240],ey=152;
 for(const s of [0,1]){const cx=ex[s]+lx,cy=ey+ly;
  if(state==='happy'){const d=Math.hypot(x-cx,y-(cy+10));if(d>14&&d<18.5&&y<cy+2)v=1;}
  else if(state==='sleep'){const yy=cy+4-((x-cx)/16)**2*-5;if(Math.abs(x-cx)<16&&Math.abs(y-yy)<2.4)v=Math.max(v,.7);}
  else{const rx=state==='listen'?20:18,ry=(state==='listen'?15:13)*blink,sg=s?-1:1;
   if(ry>1.5){const cut=cy-ry+2-sg*(x-cx)*.06;let e=ell(x,y,cx,cy,rx,ry);if(y<cut)e=0;v=Math.max(v,e);
    if(e&&Math.hypot(x-(cx-sg*7),y-(cy-1))<2.6)w=1;}
   else if(Math.abs(y-cy)<2.2&&Math.abs(x-cx)<rx)v=1;}
 }
 // Mund
 const my=188;
 if(state==='speak'){if(Math.abs(x-200)<22){const h=1.5+7*Math.abs(Math.sin(x*.35+t*.012))*Math.abs(Math.sin(t*.007+x*.05))*(1-Math.abs(x-200)/24);if(Math.abs(y-my)<h)v=Math.max(v,1);}}
 else if(state==='happy'){const d=Math.hypot(x-200,y-(my-14));if(d>10&&d<14&&y>my-6)v=Math.max(v,1);}
 else if(state==='sleep'){if(Math.abs(y-my)<1.6&&Math.abs(x-200)<5)v=Math.max(v,.6);}
 else if(state==='think'){if(Math.abs(y-(my+((x-200)*.12)))<1.8&&Math.abs(x-200)<8)v=Math.max(v,1);}
 
 return [v,w];
}
function frame(t){
 if(state==='think'){tlx=8;tly=-7}
 lx+=(tlx-lx)*.15;ly+=(tly-ly)*.15;
 if(t>nextBlink){blink=Math.max(.05,blink-.25);if(blink<=.05){nextBlink=t+2600+Math.random()*3000}}else if(blink<1)blink=Math.min(1,blink+.2);
 for(const d of dots){const [v,w]=face(d.x,d.y,t);d.v+=(v-d.v)*.5;d.w+=(w-d.w)*.5;d.a.setAttribute('opacity',d.v.toFixed(2));d.b.setAttribute('opacity',d.w.toFixed(2));}
 requestAnimationFrame(frame);
}

const svg = host.querySelector("svg");
svg.innerHTML = build(L);
initMatrix(L);
// sparsames Rendern: nur geänderte Punkte, 30 fps, nachts 8 fps, pausiert im Hintergrund
let last = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const fps = state === "sleep" ? 8 : 30;
  if (t - last < 1000 / fps) return; last = t;
  if (state === "think") { tlx = 8; tly = -7; }
  lx += (tlx - lx) * .25; ly += (tly - ly) * .25;
  if (t > nextBlink) { blink = Math.max(.05, blink - .35); if (blink <= .05) nextBlink = t + 2600 + Math.random() * 3000; }
  else if (blink < 1) blink = Math.min(1, blink + .3);
  for (const d of dots) {
    const [v, w] = face(d.x, d.y, t);
    const nv = d.v + (v - d.v) * .6, nw = d.w + (w - d.w) * .6;
    if (Math.abs(nv - d.v) > .015 || (v === 0 && d.v !== 0 && nv < .02)) { d.v = nv < .02 && v === 0 ? 0 : nv; d.a.setAttribute("opacity", d.v.toFixed(2)); }
    if (Math.abs(nw - d.w) > .015 || (w === 0 && d.w !== 0 && nw < .02)) { d.w = nw < .02 && w === 0 ? 0 : nw; d.b.setAttribute("opacity", d.w.toFixed(2)); }
  }
}
requestAnimationFrame(frame);
// Blick folgt Finger/Maus
function look(x, y) { const b = svg.getBoundingClientRect(); const dx = x - (b.left + b.width / 2), dy = y - (b.top + b.height * .3); const d = Math.hypot(dx, dy) || 1, m = Math.min(7, d / 60); tlx = dx / d * m; tly = dy / d * m * .7; clearTimeout(lookT); lookT = setTimeout(() => { tlx = 0; tly = 0; }, 4000); }
let lookT;
addEventListener("pointermove", e => look(e.clientX, e.clientY), { passive: true });
addEventListener("pointerdown", e => look(e.clientX, e.clientY), { passive: true });
// Zustand aus der App ableiten
const stateEl = document.getElementById("state"), talk = document.getElementById("talk"), heard = document.getElementById("heard");
let temp = null, tempUntil = 0;
function setTemp(s, ms) { temp = s; tempUntil = Date.now() + ms; tick(); }
function apply(s) { if (s === state) return; state = s; host.dataset.state = s; if (s !== "think") { tlx = 0; tly = 0; } }
function tick() {
  let s = "idle";
  const listening = talk.classList.contains("listen") || /^Ich höre zu/.test(stateEl.textContent);
  if (temp && Date.now() > tempUntil) temp = null;
  if (document.body.classList.contains("night")) s = "sleep";
  else if ("speechSynthesis" in window && speechSynthesis.speaking) s = "speak";
  else if (listening) s = "listen";
  else if (temp) s = temp;
  apply(s);
}
setInterval(tick, 150);
if (heard) new MutationObserver(() => { if (heard.textContent.trim()) setTemp("think", 900); }).observe(heard, { childList: true, characterData: true, subtree: true });
// Wenn Mira im Chat antwortet: sprechen (auch ohne Sprachausgabe sichtbar)
if (typeof window.say === "function") {
  const orig = window.say;
  window.say = function (t, link, me) { const r = orig.apply(this, arguments); if (!me && t) setTemp("speak", Math.min(6000, 900 + String(t).length * 55)); return r; };
}
// Antippen: kurzer Hüpfer
talk.addEventListener("pointerdown", () => { host.classList.remove("boop"); void host.offsetWidth; host.classList.add("boop"); setTimeout(() => host.classList.remove("boop"), 600); });
window.miraBot = { set: (s, ms = 2500) => setTemp(s, ms), happy: () => setTemp("happy", 1800), wave: () => setTemp("wave", 2500) };
state = "idle"; host.dataset.state = "idle";
setTemp("wave", 2600);
})();
