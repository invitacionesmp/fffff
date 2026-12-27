(function(){
  'use strict';
  const C = window.CONFIG || {};
  const $ = (s,c=document)=>c.querySelector(s);
  const $$ = (s,c=document)=>[...c.querySelectorAll(s)];

  /* ---------- Nombre y textos desde config ---------- */
  $$('.nombre').forEach(n=>n.textContent=C.nombre);
  $('#introTexto').textContent='Había una vez una princesa llamada '+C.nombre;
  $$('.xv').forEach(n=>n.textContent=C.subtitulo);
  document.title = C.subtitulo + ' · ' + C.nombre;
  $('#btnMapa').href = C.mapaUrl;

  /* ---------- Equipos modestos: menos efectos simultáneos ---------- */
  const bajo=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=3;

  /* ---------- Lámparas flotantes (img/linterna.webp) ---------- */
  function crearLampara(caja,{min,max,op,lejos}){
    const l=document.createElement('div'); l.className='lantern'+(lejos?' lejos':'');
    const s=min+Math.random()*(max-min);
    l.style.cssText=`--s:${s}px;--t:${14+Math.random()*14}s;--d:${-Math.random()*26}s;--g:${-Math.random()*2}s;--x:${(Math.random()*90-45)}px;--o:${lejos?.7:op};left:${Math.random()*92}%`;
    l.innerHTML='<i class="halo"></i><img src="img/linterna.webp" alt="" decoding="async">';
    caja.appendChild(l);
  }
  const total=bajo?10:(C.lanternas||14)+4;
  for(let i=0;i<total;i++) crearLampara($('#lanternas'),{min:22,max:70,op:.95,lejos:i%3===0});

  /* ---------- Destellos (canvas, optimizado) ---------- */
  const cv=$('#destellos'), cx=cv.getContext('2d'); let W,H,parts=[];
  const ESC=Math.min(devicePixelRatio||1,1.5);          // resolución limitada: ahorra mucha GPU en móviles
  let anchoPrev=0;
  function medir(){ if(innerWidth===anchoPrev) return; anchoPrev=innerWidth;
    W=cv.width=Math.round(cv.clientWidth*ESC); H=cv.height=Math.round(cv.clientHeight*ESC); }
  addEventListener('resize',medir); medir();
  // El destello se dibuja una sola vez y se reutiliza (shadowBlur en cada partícula era muy pesado)
  const spr=document.createElement('canvas'); spr.width=spr.height=32;
  { const g=spr.getContext('2d'), gr=g.createRadialGradient(16,16,0,16,16,16);
    gr.addColorStop(0,'rgba(255,248,210,1)'); gr.addColorStop(.25,'rgba(255,228,150,.9)'); gr.addColorStop(1,'rgba(255,200,90,0)');
    g.fillStyle=gr; g.fillRect(0,0,32,32); }
  function nuevo(x,y,burst){
    return {x:x??Math.random()*W, y:y??Math.random()*H, r:(Math.random()*1.8+.6)*ESC,
      a:Math.random(), da:(Math.random()*.02+.006)*(Math.random()<.5?-1:1),
      vx:burst?(Math.random()-.5)*6*ESC:(Math.random()-.5)*.25*ESC, vy:burst?(Math.random()-.5)*6*ESC:-(Math.random()*.35+.05)*ESC, vida:burst?70:Infinity};
  }
  for(let i=0;i<(bajo?50:90);i++) parts.push(nuevo());
  let ult=0;
  function loop(t){
    requestAnimationFrame(loop);
    const dt=t-ult; if(dt<30) return;                   // ~30 cuadros por segundo es suficiente para estos destellos
    ult=t; const k=Math.min(dt,100)/16.7;               // mantiene la misma velocidad visual
    cx.clearRect(0,0,W,H);
    parts=parts.filter(p=>p.vida>0);
    for(const p of parts){
      p.x+=p.vx*k; p.y+=p.vy*k; p.a+=p.da*k; if(p.a>1||p.a<.1) p.da*=-1; p.vida-=k;
      if(p.vida===Infinity||p.vida>1e8){ if(p.y<-5) p.y=H+5; if(p.x<-5) p.x=W+5; if(p.x>W+5) p.x=-5; }
      else { const f=Math.pow(.97,k); p.vx*=f; p.vy*=f; }
      cx.globalAlpha=Math.max(0,Math.min(1,p.a)); const s=p.r*8;
      cx.drawImage(spr,p.x-s/2,p.y-s/2,s,s);
    }
  }
  requestAnimationFrame(loop);
  const explosion=(x,y,n=60)=>{ for(let i=0;i<n;i++) parts.push(nuevo(x*ESC,y*ESC,true)); };

  /* ---------- Ripple en botones ---------- */
  document.addEventListener('click',e=>{
    const b=e.target.closest('.btn'); if(!b) return;
    const r=b.getBoundingClientRect(), d=Math.max(r.width,r.height), s=document.createElement('span');
    s.className='ripple'; s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
    b.appendChild(s); setTimeout(()=>s.remove(),700);
  });

  /* ---------- Música ---------- */
  const audio=$('#audio'), btnM=$('#btnMusica');
  audio.src=C.musica; audio.volume=C.volumen??.6; let musicaIniciada=false;
  // se descarga en segundo plano cuando la página ya terminó de cargar
  addEventListener('load',()=>setTimeout(()=>{ if(!musicaIniciada){ audio.preload='auto'; audio.load(); } },2500),{once:true});
  btnM.addEventListener('click',()=>{
    if(audio.paused){ audio.play(); btnM.classList.remove('pausa'); }
    else { audio.pause(); btnM.classList.add('pausa'); }
  });

  /* ---------- Abrir el libro ---------- */
  const libro=$('#libro'), intro=$('#intro'); let entro=false, puedeSaltar=false;
  function entrar(){
    if(entro) return; entro=true;
    intro.classList.add('fuera'); document.body.classList.remove('bloqueado'); document.body.classList.add('abierto');
    setTimeout(()=>intro.remove(),1800);
  }
  $('#btnAbrir').addEventListener('click',e=>{
    e.currentTarget.style.pointerEvents='none';
    musicaIniciada=true; audio.play().catch(()=>{}); btnM.hidden=false;
    intro.classList.add('leyendo'); libro.classList.add('abierto');
    const r=libro.getBoundingClientRect(); explosion(r.left+r.width/2,r.top+r.height/2,90);
    setTimeout(()=>explosion(r.left+r.width/2,r.top+r.height/2,50),2400);
    setTimeout(()=>{ puedeSaltar=true; },5200);
    setTimeout(entrar,7600);               // se lee la invitación y luego pasa sola
  });
  intro.addEventListener('click',()=>{ if(puedeSaltar) entrar(); });   // o toca para continuar

  /* ---------- Revelar al scroll ---------- */
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('vis'); io.unobserve(e.target);} }),{threshold:.2});
  $$('.rev').forEach(el=>io.observe(el));

  /* ---------- Cuenta regresiva ---------- */
  const meta=new Date(C.fecha);
  const dias=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  const meses=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  $('#diaSemana').textContent=dias[meta.getDay()]; $('#diaNum').textContent=meta.getDate();
  $('#mesAnio').textContent=meses[meta.getMonth()]+' '+meta.getFullYear();
  const ids=['cd-d','cd-h','cd-m','cd-s'], previo=[];
  function tic(){
    let t=Math.max(0,meta-new Date())/1000;
    const v=[Math.floor(t/86400),Math.floor(t%86400/3600),Math.floor(t%3600/60),Math.floor(t%60)];
    v.forEach((n,i)=>{ const el=$('#'+ids[i]), s=String(n).padStart(2,'0');
      if(previo[i]!==s){ el.textContent=s; el.classList.remove('tic'); void el.offsetWidth; el.classList.add('tic'); previo[i]=s; } });
  }
  tic(); setInterval(tic,1000);

  /* ---------- Carrusel ---------- */
  const pista=$('#pista'), puntos=$('#puntos'), n=pista.children.length; let idx=0, auto;
  for(let i=0;i<n;i++){ puntos.appendChild(document.createElement('i')); }
  const marcar=()=>{ idx=Math.round(pista.scrollLeft/pista.clientWidth); [...puntos.children].forEach((p,i)=>p.classList.toggle('on',i===idx)); };
  pista.addEventListener('scroll',marcar,{passive:true}); marcar();
  const ir=i=>pista.scrollTo({left:i*pista.clientWidth,behavior:'smooth'});
  const iniciar=()=>{ clearInterval(auto); auto=setInterval(()=>ir((idx+1)%n),3800); };
  ['touchstart','mousedown'].forEach(ev=>pista.addEventListener(ev,()=>clearInterval(auto),{passive:true}));
  ['touchend','mouseup'].forEach(ev=>pista.addEventListener(ev,iniciar,{passive:true}));
  // el carrusel solo avanza mientras está en pantalla
  new IntersectionObserver(e=>{ if(e[0].isIntersecting) iniciar(); else clearInterval(auto); }).observe(pista);

  /* ---------- Parallax suave (solo mientras la foto está en pantalla) ---------- */
  const par=$('.par-img'), sec=$('.foto-par'); let parVis=false, parEsp=false;
  function parAct(){ parEsp=false; const r=sec.getBoundingClientRect(); par.style.transform=`translate3d(0,${(r.top-innerHeight/2)*-.18}px,0)`; }
  new IntersectionObserver(e=>{ parVis=e[0].isIntersecting; if(parVis) parAct(); },{rootMargin:'80px'}).observe(sec);
  addEventListener('scroll',()=>{ if(parVis&&!parEsp){ parEsp=true; requestAnimationFrame(parAct); } },{passive:true});

  /* ---------- Confirmación por WhatsApp ---------- */
  $('#btnConfirmar').addEventListener('click',()=>{
    const nom=$('#cfNombre').value.trim(), per=$('#cfPersonas').value;
    let msg=C.mensajeWhatsapp+per+(per==='1'?' persona':' personas');
    if(nom) msg+=' · Nombre: '+nom;
    window.open('https://wa.me/'+C.whatsapp+'?text='+encodeURIComponent(msg),'_blank');
  });
})();
