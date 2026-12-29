"use strict";
const $=id=>document.getElementById(id);
const slider=$("radius"), graph=$("graph"), canvas=$("vessel"), c=canvas.getContext("2d");
const presets=[...document.querySelectorAll("[data-r]")];
const fmt=(x,n=2)=>x.toLocaleString("ru-RU",{maximumFractionDigits:n});
const pct=(x,n=2)=>fmt(x,n)+" %";
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
let dark=matchMedia("(prefers-color-scheme: dark)").matches;
let playing=!reduced, ratio=.75, frame=0, last=0;
const pi=Math.PI;
function gradient(ctx,y,h,colors) {
 const g=ctx.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 return g;
}
function ellipse(ctx,x,y,w,h,fill) {
 ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,pi*2);ctx.fillStyle=fill;ctx.fill();
}
function stroke(path,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.stroke(path);
}
function fill(path,color){
 c.fillStyle=color;c.fill(path);
}
// Pre-render each type of disc, including its dimple and lower rim.
const discs=[.36,.63,.88].map(tilt=>{
 const img=document.createElement("canvas");
 img.width=img.height=120;
 const g=img.getContext("2d");
 g.translate(60,54);
 ellipse(g,0,7,48,48*tilt+3,gradient(g,-45,96,["#dd4644","#a20920","#810d20"]));
 g.scale(1,tilt);
 const skin=g.createRadialGradient(-5,-6,2,0,0,49);
 ["#fc8978","#ff9b86","#f55248","#e41c26","#be0b23"].forEach((col,i)=>skin.addColorStop(i/4,col));
 ellipse(g,0,0,48,48,skin);
 const dimple=gradient(g,-20,42,["#af001bbe","#c4122099","#ff9282aa","#ffb5aacc"]);
 ellipse(g,0,1,25,22,dimple);
 g.strokeStyle="#ffe5c7bf";g.lineWidth=4;g.beginPath();g.arc(-2,1,41,3.8,5.22);g.stroke();
 g.strokeStyle="#ff938794";g.lineWidth=2;g.beginPath();g.arc(0,0,45,2.1,3.95);g.stroke();
 return img;
});
let seed=28573;
function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const cells=[];
for(let i=0;i<5;i++){
 for(let j=0;j<7;j++){
  const depth=rand();
  cells.push({x:(j+.6*(i%2)+rand()*.45)/7, y:(i-2)*.38+.10*(rand()-.5),
    phase:rand()*pi*2, depth, size:27+depth*18, index:Math.floor(rand()*3),
    angle:(rand()-.5)*1.8});
 }
}
cells.sort((a,b)=>a.depth-b.depth);
function vessel(dt=0){
 const h=77*ratio, outer=h+20, a=43, b=568, w=.42*outer, left=34, right=617;
 
 c.setTransform(2,0,0,2,0,0);
 c.clearRect(0,0,650,265);
 c.save();c.translate(0,132.5);c.lineCap="round";
 const outline=new Path2D();
 outline.moveTo(a,-outer);outline.lineTo(b,-outer);
 outline.ellipse(b,0,w,outer,0,-pi/2,pi/2);
 outline.lineTo(a,outer);outline.bezierCurveTo(a-31,outer*.96,a-31,-outer*.96,a,-outer);outline.closePath();
 c.shadowColor="#4a171933";c.shadowBlur=23;c.shadowOffsetY=12;
 fill(outline,gradient(c,-outer,2*outer,["#a43638","#e96b62","#ffb49a","#f99179","#ea6a61","#ce4445","#a72736","#782435"]));
 c.shadowColor="transparent";c.shadowBlur=0;c.shadowOffsetY=0;
 c.save();c.clip(outline);
 // Fine longitudinal fibres in the vessel wall.
 for(let i=0;i<26;i++){
  const f=new Path2D(),y=-outer+i*2*outer/26;
  f.moveTo(0,y);
  f.bezierCurveTo(150,y+Math.sin(i)*10,370,y-5,580,y+4*Math.cos(i));
  stroke(f,i%2?"#ffd6ad48":"#781c2433",1.3);
 }
 const cut=(s)=>{
  const d=new Path2D();
  d.moveTo(a+25,-s);d.lineTo(b-39,-s);
  d.bezierCurveTo(b-84,-s*.7,b-84,s*.7,b-39,s);
  d.lineTo(a+25,s);d.bezierCurveTo(a-5,s*.66,a-5,-s*.66,a+25,-s);d.closePath();
  return d;
 };
 fill(cut(h+12),gradient(c,-outer,2*outer,["#ffbd9d","#ffd5b5","#ffa385","#f48071"]));
 fill(cut(h+6),"#bf4243");
 fill(cut(h+3),"#ffe0c0");
 const lumen=cut(h);
 fill(lumen,gradient(c,-h,2*h,["#8b172b","#e96460","#ffac91","#ffc4a4","#ffb79b","#f58173","#c33542"]));
 c.save();c.clip(lumen);
 for(let k=-3;k<=3;k++){
  const s=new Path2D(),y=k*h*.265;
  s.moveTo(left,y);s.lineTo(right,y);stroke(s,"#fff4d947",1.3);
 }
 for(const cell of cells){
  // The maximum and mean velocities scale as r² at fixed pressure drop.
  const speed=128*ratio**2*(1-cell.y**2);
  cell.x=(cell.x+dt*speed/530)%1;
  cell.phase+=dt*speed*.006;
  const x=cell.x*530+9,y=cell.y*h;
  c.save();
  c.translate(x,y);
  c.rotate(cell.angle+.23*Math.sin(cell.phase));
  const size=cell.size*Math.min(1,ratio+.27);
  c.globalAlpha=(.4+.6*cell.depth)*Math.max(0,Math.min(1,(cell.depth+ratio**2-.78)*5));
  c.drawImage(discs[cell.index],-size/2,-size/2,size,size);
  c.restore();
 }
 for(let k=-1;k<=1;k++){
  const x=239+(k===0?36:0), y=k*h*.55, len=k===0?69:43;
  const arrow=new Path2D();arrow.moveTo(x,y);arrow.lineTo(x+len,y);
  arrow.moveTo(x+len-8,y-6);arrow.lineTo(x+len,y);arrow.lineTo(x+len-8,y+6);
  c.shadowColor="#87222699";c.shadowBlur=4;c.shadowOffsetY=1;
  stroke(arrow,"#fffbea",3.3);
 }
 c.restore();c.restore();
 // Layered rim at the right end, seen obliquely.
 const ring=(r,colors)=>ellipse(c,b,0,r*.42,r,gradient(c,-r,2*r,colors));
 ring(outer,["#ffe0b9","#f6aa8e","#ffd4ac"]);
 ring(h+16,["#b73439","#eb7165","#db5a56"]);
 ring(h+9,["#ffb093","#fff0ca","#ffbb93"]);
 ring(h+5,["#dd534c","#c33b40","#eb7060"]);
 ring(h+2,["#ffddac","#ffc3a0"]);
 ring(h,["#500f21","#791428","#ad2837","#d34d48"]);
 const ray=new Path2D();ray.moveTo(b,0);ray.lineTo(b,-h);ray.moveTo(b-5,-h);ray.lineTo(b+5,-h);
 stroke(ray,"#fff9e9",2.5);
 ellipse(c,b,0,3.7,3.7,"#fff9e9");
 c.fillStyle="#fff";c.font="italic bold 23px Georgia, serif";c.fillText("r",b+4,12);
 c.save();
 c.setLineDash([6,7]);
 for(const k of [-1,1]){
  const ref=new Path2D();ref.moveTo(23,77*k);ref.lineTo(625,77*k);
  stroke(ref,"#ffffffaa",4);stroke(ref,"#2d624b",2);
 }
 c.restore();c.restore();
}
function tick(time){
 if(!playing)return;
 const dt=last?Math.min(.06,(time-last)/1000):0;
 last=time;vessel(dt);frame=requestAnimationFrame(tick);
}
function play(state){
 playing=state;cancelAnimationFrame(frame);last=0;
 const label=state?"Пауза":"Запустить";
 $("play").setAttribute("aria-label",label);
 $("play").querySelector("span").textContent=label;
 $("playIcon").setAttribute("d",state?"M3 2h3v12H3zM10 2h3v12h-3z":"M3 1L15 8L3 15Z");
 if(state)frame=requestAnimationFrame(tick);
}
const X=v=>43+(v-50)*291/75,Y=q=>148-q*131/250;
const curve=Array.from({length:76},(_,i)=>(i?"L":"M")+X(i+50)+" "+Y(100*((i+50)/100)**4)).join("");
function chart(){
 const x=X(ratio*100), y=Y(100*ratio**4);
 let svg='<defs><linearGradient id="tint" x2="0" y2="1"><stop stop-color="#bff183" stop-opacity=".36"/><stop offset="1" stop-color="#bff183" stop-opacity=".04"/></linearGradient></defs>';
 for(const q of [0,100,200]){
  svg+='<path stroke="#527565" stroke-width="1" d="M43 '+Y(q)+'H334"/><text x="34" y="'+(Y(q)+5)+'" text-anchor="end">'+q+'</text>';
 }
 for(const r of [50,75,100,125]){
  svg+='<text x="'+X(r)+'" y="169" text-anchor="middle" fill="'+(r===ratio*100?'#dbffa3':'#c3d9cb')+'">'+r+'</text>';
 }
 svg+='<text x="4" y="16">Q, %</text><text x="287" y="183">r, %</text>';
 svg+='<path fill="url(#tint)" d="'+curve+'V148H43Z"/><path d="'+curve+'" fill="none" stroke="#d9f59e" stroke-width="3.3" stroke-linecap="round"/>';
 svg+='<path d="M'+X(100)+' '+Y(100)+'V148" stroke="#9ab9ac" stroke-dasharray="3 5"/><circle cx="'+X(100)+'" cy="'+Y(100)+'" r="4" fill="#163e32" stroke="#fafff5" stroke-width="2"/>';
 svg+='<path d="M43 '+y+'H'+x+'V148" stroke="#d9f59e" stroke-width="1.25" fill="none" stroke-dasharray="4 4"/>';
 svg+='<circle cx="'+x+'" cy="'+y+'" r="13" fill="#d9f59e" opacity=".19"/><circle cx="'+x+'" cy="'+y+'" r="6" stroke="#163e32" stroke-width="2" fill="#ddffa2"/>';
 graph.innerHTML='<g font-size="15" fill="#c3d9cb">'+svg+'</g>';
}
function change(v){
 slider.value=Math.max(50,Math.min(125,v));
 const n=Number(slider.value);
 ratio=n/100;
 $("drag").style.top=(50-ratio*7700/265)+"%";
 $("drag").setAttribute("aria-valuenow",n);
 $("drag").setAttribute("aria-valuetext",pct(n)+" от исходного");
 const a=ratio**2, q=ratio**4;
 $("value").textContent=pct(n);
 $("flow").textContent=pct(q*100);
 $("res").textContent="× "+fmt(1/q,2);
 slider.style.setProperty("--pct",(n-50)*100/75+"%");
 slider.setAttribute("aria-valuetext",pct(n)+" от исходного");
 presets.forEach(b=>b.setAttribute("aria-pressed",Number(b.dataset.r)===n));
 const less=n<100;
 $("insight").textContent=n===100?"Исходное состояние":n===50?"Радиус вдвое меньше. За секунду проходит в 16 раз меньше жидкости.":"Радиус "+(less?"уменьшился":"увеличился")+" на "+pct(Math.abs(100-n))+", а поток "+(less?"снизился":"вырос")+" на "+pct(Math.abs(1-q)*100)+".";
 $("why").textContent=n===100?"Попробуй 50 %. Что изменится сильнее — радиус или поток?":n===50?"Площадь просвета уменьшилась в 4 раза, средняя скорость тоже в 4 раза. Осталась 1/16 исходного потока.":"Площадь просвета и средняя скорость составляют по "+pct(a*100)+" от исходных значений. Вместе они дают "+pct(q*100)+" исходного потока.";
 $("breakdown").textContent="При выбранном радиусе Q / Q₀ = "+fmt(ratio)+"⁴ "+(n===50||n===100?"=":"≈")+" "+fmt(q,4)+". Сопротивление меняется обратно пропорционально потоку.";
 canvas.setAttribute("aria-label","Радиус "+pct(n)+". Жидкость движется слева направо. Средняя скорость "+pct(a*100)+" от исходной.");
 chart();vessel();
}
const handle=$("drag");
let startY=0,startR=0;
handle.onpointerdown=e=>{
 handle.setPointerCapture(e.pointerId); startY=e.clientY; startR=Number(slider.value);
};
handle.onpointermove=e=>{
 if(handle.hasPointerCapture(e.pointerId)){
  const scale=canvas.getBoundingClientRect().height/265;
  change(Math.round(startR+(startY-e.clientY)/(scale*.77)));
 }
};
handle.onkeydown=e=>{
 const n=Number(slider.value);
 const map={ArrowLeft:n-1,ArrowDown:n-1,ArrowUp:n+1,ArrowRight:n+1,Home:50,End:125,PageUp:n+5,PageDown:n-5};
 if(Object.hasOwn(map,e.key)){e.preventDefault();change(map[e.key])}
};
slider.oninput=()=>change(slider.value);
presets.forEach(b=>b.onclick=()=>change(b.dataset.r));
function fromGraph(event){
 const pos=new DOMPoint(event.clientX,event.clientY).matrixTransform(graph.getScreenCTM().inverse());
 change(Math.round(50+(pos.x-43)*75/291));
}
graph.onpointerdown=e=>{graph.setPointerCapture(e.pointerId);fromGraph(e)};
graph.onpointermove=e=>{if(graph.hasPointerCapture(e.pointerId))fromGraph(e)};
function theme(state){
 dark=state;
 document.documentElement.dataset.theme=dark?"dark":"light";
 
 vessel();
}

$("play").onclick=()=>play(!playing);
const answers=[...document.querySelectorAll(".answers button")];
answers.forEach((button,i)=>button.onclick=()=>{
 answers.forEach(b=>b.setAttribute("aria-pressed",b===button));
 $("feedback").textContent=["Вдвое уменьшился радиус. Возведи ½ в четвёртую степень.","В 4 раза уменьшилась площадь. Учти ещё изменение средней скорости.","Верно! (½)⁴ = 1/16. Сопротивление при этом выросло в 16 раз."][i];
 if(i===2)change(50);
});

change(75);
if(window.frameElement){
 const root=parent.document.documentElement;
 const sync=()=>theme(root.dataset.theme==="dark");
 sync();
 const observer=new MutationObserver(sync);
 observer.observe(root,{attributes:true,attributeFilter:["data-theme"]});
 window.addEventListener("pagehide",()=>observer.disconnect());
 new ResizeObserver(()=>window.frameElement.style.height=document.body.offsetHeight+"px").observe(document.body);
}else theme(dark);
play(playing);
new IntersectionObserver(([entry])=>{
 cancelAnimationFrame(frame);
 last=0;
 if(entry.isIntersecting && playing)frame=requestAnimationFrame(tick);
}).observe(canvas);

