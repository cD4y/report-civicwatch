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
