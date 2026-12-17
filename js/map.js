'use strict';
// Peta ubin OpenStreetMap ringan tanpa pustaka luar. Butuh internet untuk ubin peta.
const HOME=[-5.4108,105.2637]
const clamp=(x,l,r)=>Math.min(r,Math.max(l,x))
function xy([lat,lon],z){
  const n=256*2**z
  return [(lon+180)/360*n,(1-Math.asinh(Math.tan(clamp(lat,-85,85)*Math.PI/180))/Math.PI)/2*n]
}
function geo([x,y],z){
  const n=256*2**z
  return [clamp(Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,-85,85),clamp(x/n*360-180,-180,180)]
}
function marker(k){
  return '<svg class="drop" viewBox="0 0 42 51" fill="'+WARNA_KATEGORI[k][1]+'"><path stroke="white" stroke-width="2.7" d="M21 49C18.8 49 2 30.8 2 21a19 19 0 1 1 38 0c0 10.4-16.8 28-19 28Z"/></svg>'+icon(k,21,2.25)
}
class CityMap {
 constructor(el,choose=null){
   this.el=el;this.choose=choose;this.center=[...HOME];this.zoom=13;this.rows=[];this.tiles=new Map()
   el.innerHTML='<canvas class="sketch"></canvas><div class="tiles"></div><div class="markers"></div><div class="credit"></div>'
   this.sketch=el.children[0];this.base=el.children[1];this.markers=el.children[2];this.credit=el.children[3]
   this.resize=new ResizeObserver(()=>this.render());this.resize.observe(el)
   this.bind()
 }
 fit(){return clamp(13+Math.log2(Math.min(this.el.clientWidth/870,this.el.clientHeight/700)),this.el.clientHeight>=700?11.8:11.85,13.35)}
 go(p=HOME,z=this.fit()){
   this.center=p;this.zoom=clamp(z,4,19);this.render()
 }
 shift(dx,dy){
   const [x,y]=xy(this.center,this.zoom)
   this.center=geo([x-dx,y-dy],this.zoom);this.render()
 }
 scale(by,dx=0,dy=0){
   const z=clamp(this.zoom+by,4,19),[x,y]=xy(this.center,this.zoom)
   const f=2**(this.zoom-z)
   this.go(geo([x+dx*(1-f),y+dy*(1-f)],this.zoom),z)
 }
 bind(){
   const e=this.el
   let points=new Map(),first,dist=0,dragged=false,last=0
   const span=()=>{const [a,b]=[...points.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
   const offset=(ev)=>{const rect=e.getBoundingClientRect();return [ev.clientX-rect.left-rect.width/2,ev.clientY-rect.top-rect.height/2]}
   e.addEventListener('pointerdown',ev=>{
     if(ev.button!==0||ev.target.closest('button,a'))return
     e.setPointerCapture(ev.pointerId)
     points.set(ev.pointerId,[ev.clientX,ev.clientY])
     if(points.size===1){first=[ev.clientX,ev.clientY];dragged=false}
     if(points.size===2){dist=span();dragged=true}
     e.classList.add('moving')
   })
   e.addEventListener('pointermove',ev=>{
     const prev=points.get(ev.pointerId);if(!prev)return
     points.set(ev.pointerId,[ev.clientX,ev.clientY])
     if(points.size===2){const d=span();if(dist>0 && d>0)this.scale(Math.log2(d/dist));dist=d;return}
     if(Math.hypot(ev.clientX-first[0],ev.clientY-first[1])>4)dragged=true
     if(dragged)this.shift(ev.clientX-prev[0],ev.clientY-prev[1])
   })
   const stop=ev=>{
     if(!points.has(ev.pointerId))return
     points.delete(ev.pointerId)
     if(points.size===0)e.classList.remove('moving')
     if(!dragged&&ev.type==='pointerup'&&this.choose){
       const [dx,dy]=offset(ev),[x,y]=xy(this.center,this.zoom)
       this.choose(geo([x+dx,y+dy],this.zoom))
     }
   }
   for(const name of ['pointerup','pointercancel','lostpointercapture'])e.addEventListener(name,stop)
   e.addEventListener('wheel',ev=>{
     ev.preventDefault()
     if(Date.now()-last<65)return
     last=Date.now();this.scale(ev.deltaY>0?-.5:.5,...offset(ev))
   },{passive:false})
   e.addEventListener('dblclick',ev=>{if(!this.choose&&!ev.target.closest('button,a'))this.scale(1,...offset(ev))})
   e.addEventListener('keydown',ev=>{
     const step={ArrowLeft:[80,0],ArrowRight:[-80,0],ArrowUp:[0,80],ArrowDown:[0,-80]}[ev.key]
     if(step){ev.preventDefault();this.shift(...step)}
     if(ev.key==='+'||ev.key==='=')this.scale(1)
     if(ev.key==='-')this.scale(-1)
     if(ev.key==='Enter'&&ev.target===e&&this.choose)this.choose(this.center)
   })
 }
 update(rows){
   this.rows=rows
   this.markers.innerHTML=rows.map(r=>'<button type="button" data-id="'+r.id+'" class="marker" title="'+esc(r.judul)+'" aria-label="'+esc(r.judul)+'">'+marker(r.kategori)+'</button>').join('')
   this.position()
 }
 position(){
   const [cx,cy]=xy(this.center,this.zoom)
   const project=(pos,el)=>{
     const [x,y]=xy(pos,this.zoom)
     el.style.left=(this.w/2+x-cx)+'px';el.style.top=(this.h/2+y-cy)+'px'
   }
   this.rows.forEach((r,i)=>project([r.lat,r.lng],this.markers.children[i]))
   for(const prop of ['you','selected']){
     if(!this[prop])continue
     let el=this.el.querySelector('.'+prop)
     if(!el){
       el=document.createElement('div');el.className=prop
       if(prop==='selected')el.innerHTML=marker('banjir')
       this.el.append(el)
     }
     project(this[prop],el)
   }
 }
 render(){
   const w=this.w=this.el.clientWidth,h=this.h=this.el.clientHeight
   if(!w||!h)return
   const z=Math.round(this.zoom),n=2**z,[cx,cy]=xy(this.center,z),f=2**(this.zoom-z)
   const l=cx-w/2/f,t=cy-h/2/f
   const active=new Set()
   for(let x=Math.max(0,Math.floor(l/256));x<Math.min(n,Math.ceil((l+w/f)/256));x++){
     for(let y=Math.max(0,Math.floor(t/256));y<Math.min(n,Math.ceil((t+h/f)/256));y++){
       const key=[z,x,y].join('/')
       let tile=this.tiles.get(key)
       if(!tile){
         tile=new Image();tile.alt='';tile.draggable=false
         tile.onload=()=>{tile.dataset.ok=1;this.ready()}
         tile.onerror=()=>{tile.dataset.err=1;this.ready()}
         tile.src='https://tile.openstreetmap.org/'+key+'.png'
         this.base.append(tile);this.tiles.set(key,tile)
       }
       active.add(key)
       const left=Math.floor((256*x-l)*f),top=Math.floor((256*y-t)*f)
       tile.style.cssText='left:'+left+'px;top:'+top+'px;width:'+Math.ceil(256*f+1)+'px;height:'+Math.ceil(256*f+1)+'px'
     }
   }
   for(const [k,tile] of this.tiles)if(!active.has(k)){tile.onload=tile.onerror=null;tile.remove();this.tiles.delete(k)}
   this.position();this.ready()
   if(!this.loaded){
     cancelAnimationFrame(this.frame)
     this.frame=requestAnimationFrame(()=>drawSketch(this.sketch,w,h,this.center,this.zoom,!!this.choose))
   }
 }
 ready(){
   let list=[...this.tiles.values()]
   const loaded=list.length>0&&list.every(t=>t.dataset.ok)
   const mode=loaded?'ok':list.some(t=>t.dataset.err)?'err':'wait'
   if(this.mode===mode)return
   this.mode=mode;this.loaded=loaded;this.base.style.visibility=loaded?'visible':'hidden'
   this.sketch.hidden=loaded
   this.credit.innerHTML=loaded?'<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>':(mode==='err'?'Peta tidak tersedia · ':'')+(this.choose?'Gunakan GPS atau koordinat':'Skema ilustratif')+' <button type="button" class="retry">Muat peta</button>'
   if(!loaded)this.credit.querySelector('button').onclick=()=>{this.tiles.clear();this.base.replaceChildren();this.mode='';this.render()}
 }
 destroy(){this.resize.disconnect();cancelAnimationFrame(this.frame)}
}
// Skema dekoratif hanya untuk orientasi saat ubin peta belum tersedia.
function drawSketch(canvas,w,h,center,z,form){
 const d=Math.min(window.devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d
 const c=canvas.getContext('2d');c.scale(d,d)
 c.fillStyle='#edf0ee';c.fillRect(0,0,w,h)
 const [cx,cy]=xy(center,z),[x,y]=xy(HOME,z),s=2**(z-13)
 c.translate(w/2+x-cx,h/2+y-cy);c.scale(s,s)
 if(z<10||z>15||form||Math.abs(x-cx)>1450*s||Math.abs(y-cy)>1300*s)return
 let seed=42
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const line=(p,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(p))}
 const land=(p,col)=>{c.fillStyle=col;c.fill(new Path2D(p))}
 c.lineJoin=c.lineCap='round'
 c.fillStyle='#e9edeb';c.fillRect(-1000,-900,2000,1800)
 for(let i=0;i<180;i++){
   let x=rnd()*1500-750,y=rnd()*1200-600
   if(Math.abs(x)<230&&Math.abs(y)<200&&rnd()<.8)continue
   c.save();c.translate(x,y);c.rotate(rnd()*Math.PI)
   c.fillStyle=['#c4e7cc','#d3e9cc','#d5e9ca','#c9e8d5'][i%4];c.fillRect(0,0,12+rnd()*45,10+rnd()*34);c.restore()
 }
 for(let i=-6;i<=5;i++)for(let j=-5;j<=4;j++){
   c.save();c.translate(142*i,142*j);c.beginPath();c.rect(-3,-3,150,150);c.clip();c.translate(72,72);c.rotate(rnd()*1.7-.8)
   c.strokeStyle='#fcfdfd';c.lineWidth=1.6
   for(let a=-105;a<110;a+=6+rnd()*11){
     c.beginPath();c.moveTo(a,-112);c.lineTo(a+rnd()*8-4,rnd()*59-30);c.lineTo(a+rnd()*12-6,111);c.stroke()
   }
   for(let a=-100;a<110;a+=14+rnd()*23){
     c.beginPath();c.moveTo(-110,a);c.lineTo(10,a+rnd()*9);c.lineTo(115,a+rnd()*14);c.stroke()
   }
   c.restore()
 }
 land('M-800 -700L-279 -670 -350 -360 -330 -301 -290 -279 -320 -250 -298 -231 -326 -220 -375 -142 -448 -120 -415 -75 -446 -30 -487 70 -544 200 -733 450Z M-650 700L-602 89 -392 111 -354 78 -311 82 -299 129 -266 123 -224 177 -168 177 -158 246 -123 280 -178 330 -198 422 -132 550Z M800 -550L483 -450 422 -283 478 -250 446 -156 564 -144 595 106 740 160Z M800 560L365 511 328 394 384 311 451 216 425 134 502 78 645 116Z','#c1e4c3')
 for(let i=0;i<200;i++){
   const x=rnd()*1400-700,y=rnd()*1200-600
   if((x< -380||x>510||x< -190&&y>163)&&y<460){c.beginPath();c.ellipse(x,y,15+rnd()*73,10+rnd()*49,rnd()*6,0,Math.PI*2);c.fillStyle=i%2?'#b4dfbb66':'#d6ebc977';c.fill()}
 }
 line('M-90 -600Q-50 -390 -76 -312T-59 -191T-16 -68T-29 25T-40 110T-68 287 M336 -560 Q310 -230 169 -134T91 13T59 163T85 331','#a5d8ee',3.5)
 const roads=['M-600 -248L-368 -168 -313 -139 -213 -123 -155 -70 -83 -25 -6 7 79 52 203 73 268 93 433 98 680 56',
 'M-102 -605L-93 -348 -117 -247 -97 -195 -47 -155 -45 -121 -31 -61 -56 -37 -37 2 -8 30 -31 103 -55 133 -54 207 -29 265',
 'M-550 292L-279 32 -262 -30 -229 -106 -235 -241 -155 -341 65 -335 135 -309 211 -282 284 -213 277 -148 328 -66 317 5 372 131 387 237 502 411',
 'M-60 -36L3 -81 58 -105 112 -128 177 -123 252 -155 367 -162 507 -200',
 'M-707 21L-480 28 -404 5 -275 33 -183 3 -170 45 -101 29 -45 37 -21 86 32 167 57 207 139 197 193 221 251 245 335 332 371 348 490 512',
 'M75 -533L46 -376 64 -317 51 -244 50 -207 24 -138 44 -95 24 -43 7 15 1 50 -40 108 -83 142 -114 215 -218 376',
 'M-208 -121L-153 -199 -96 -193 2 -203 88 -195 139 -197 170 -166 218 -121 200 -39 234 96 278 210 317 295',
 'M-350 94L-183 100 -107 52 -37 4 -5 -26 41 -15 103 3 205 71 234 86 287 89 413 209',
 'M-56 181L12 134 84 78 118 3 168 -31 184 -110 228 -213 320 -361 483 -497']
 for(const p of roads){line(p,'#d3d8d6',6);line(p,'#fff',4.8)}
 for(const i of [1,2,4]){line(roads[i],'#ead498',6.3);line(roads[i],'#ffebae',4.4)}
 land('M-738 890L-199 515 -211 422 -183 375 -121 321 -101 321 -92 287 -80 284 -76 263 -59 251 -42 257 -14 235 -9 244 11 232 29 237 49 228 60 237 82 224 88 235 124 214 160 226 185 249 210 246 254 269 270 295 293 313 299 341 321 332 357 367 344 396 381 428 368 467 428 488 430 508 577 881Z','#a7d9f4')
 land('M-57 321L-53 304 -31 290 -16 296 -13 313 -48 326Z M43 419L46 398 66 375 83 394 70 415Z','#c2e3bf')
 c.textAlign='center';c.lineWidth=3
 function label(t,x,y,size,color,weight=500,angle=0){
   c.save();c.translate(x,y);c.rotate(angle);c.font=weight+' '+size+'px Inter, Segoe UI, sans-serif'
   c.strokeStyle='rgba(255,255,255,.89)';c.strokeText(t,0,0);c.fillStyle=color;c.fillText(t,0,0);c.restore()
 }
 for(const [t,x,y] of [['RAJABASA',-168,-294],['KEDATON',-43,-171],['WAY HALIM',101,-119],['SUKARAME',241,-222],['KEMILING',-346,32],['LANGKAPURA',-238,-91],['TANJUNG KARANG',-96,-41],['ENGGAL',-3,87],['SUKABUMI',307,-18],['BUMI WARAS',143,163],['TELUK BETUNG',-79,194],['PANJANG',339,211],['TANJUNG SENANG',113,-341]])label(t,x,y,11,'#69767e',600)
 for(const [t,x,y,a] of [['Jl. Teuku Umar',-46,-103,1.23],['Jl. Imam Bonjol',-148,-58,.56],['Jl. Soekarno Hatta',301,-96,1.11],['Jl. Yos Sudarso',208,222,.39],['Jl. Sultan Agung',99,-130,-.33],['Jl. Raden Intan',-71,31,-.58]])label(t,x,y,11,'#68767c',500,a)
 label('Bandar Lampung',12,22,23,'#424f60',650)
 label('Teluk Lampung',140,336,15,'#4b95bb',500,-.14)
}
