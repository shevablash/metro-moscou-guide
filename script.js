
/* CONFIGURATION DES 8 STATIONS */

const STATIONS = [
 {
  id:1,
  nameFr:"Rimskaïa",
  nameRu:"Римская",
  descriptionFr:"Découvrez cette station emblématique du métro de Moscou.",
  x:68.7,y:51.5,
  videoUrl:"https://kinescope.io/pPeKfhFdKZ7CmvpL6Dxy6H"
 },
 {
  id:2,
  nameFr:"Dostoïevskaïa",
  nameRu:"Достоевская",
  descriptionFr:"Une nouvelle étape de notre voyage souterrain.",
  x:49.1,y:33.8,
  videoUrl:"https://kinescope.io/q7DmxrGTBwCHWbBXmqJjuU"
 },
 {
  id:3,
  nameFr:"Krasnyé Vorota",
  nameRu:"Красные ворота",
  descriptionFr:"Poursuivez votre découverte du métro moscovite.",
  x:60.5,y:41.5,
  videoUrl:"https://kinescope.io/sCkXSfrxnP8tHKxp321fpe"
 },
 {
  id:4,
  nameFr:"Komsomolskaïa",
  nameRu:"Комсомольская",
  descriptionFr:"L'histoire et l'architecture se rencontrent ici.",
  x:61.9,y:40.3,
  videoUrl:"https://kinescope.io/jCyTwimvvVFtGGVDKeYfuz"
 },
 {
  id:5,
  nameFr:"Smolenskaïa",
  nameRu:"Смоленская",
  descriptionFr:"Explorez une autre facette du métro de Moscou.",
  x:36.5,y:51.9,
  videoUrl:"https://kinescope.io/udnj8w1jgzVdcXdwMPfSXt"
 },
 {
  id:6,
  nameFr:"Arbatskaïa",
  nameRu:"Арбатская",
  descriptionFr:"Continuez votre itinéraire à travers la ville.",
  x:43.2,y:52.1,
  videoUrl:"https://kinescope.io/f7SvfwaKi1oy9BEaAyuGuT"
 },
 {
  id:7,
  nameFr:"Maïakovskaïa",
  nameRu:"Маяковская",
  descriptionFr:"Encore une étape avant la fin du voyage.",
  x:41.2,y:44.1,
  videoUrl:"https://kinescope.io/vXwuJnaqD837X8nYrnBTNA"
 },
 {
  id:8,
  nameFr:"Slavianski Boulevard",
  nameRu:"Славянский бульвар",
  descriptionFr:"La dernière étape de votre voyage dans le métro de Moscou.",
  x:15,y:56.7,
  videoUrl:"https://kinescope.io/4nwkd9Hry5Q2wxSGPjKAAG"
 }
];

const $ = id => document.getElementById(id);

const viewport = document.querySelector(".map-viewport");
const canvas = $("mapCanvas");

let completed = 0;
let opened = null;
let previousFocus = null;
let cameraTimer = null;

let kinescopeFactory = null;
let kinescopePlayer = null;
let playerOpening = false;

function save(){
  // Прогресс хранится только до перезагрузки страницы.
}

/* KINESCOPE API */

window.onKinescopeIframeAPIReady = function(factory){
  kinescopeFactory = factory;
};

function ensurePlayerContainer(){
  let container = $("kinescopePlayer");

  if(!container){
    container = document.createElement("div");
    container.id = "kinescopePlayer";
    container.className = "kinescope-player";

    const frame = document.querySelector(".video-frame");
    frame.insertBefore(container, $("placeholder"));
  }

  return container;
}

async function destroyKinescopePlayer(){
  if(kinescopePlayer){
    const oldPlayer = kinescopePlayer;
    kinescopePlayer = null;

    try{
      await oldPlayer.destroy();
    }catch(error){
      console.warn("Kinescope player cleanup:", error);
    }
  }

  ensurePlayerContainer();
}

async function createKinescopePlayer(url, stationIndex){
  if(!kinescopeFactory){
    $("videoStatus").textContent =
      "Le lecteur vidéo est en cours de chargement. Veuillez patienter.";

    return;
  }

  if(playerOpening)return;

  playerOpening = true;

  try{
    await destroyKinescopePlayer();

    if(opened !== stationIndex)return;

    const player = await kinescopeFactory.create(
      "kinescopePlayer",
      {
        url:url,
        size:{
          width:"100%",
          height:"100%"
        },
        behavior:{
          preload:"none",
          playsInline:true
        }
      }
    );

    kinescopePlayer = player;

    player.on(player.Events.Ended,()=>{
      if(opened === completed && opened === stationIndex){
        finishStep();
      }
    });

    player.on(player.Events.Error,()=>{
      $("videoStatus").textContent =
        "Une erreur est survenue lors du chargement de la vidéo.";
    });

  }catch(error){
    console.error("Kinescope error:",error);

    $("videoStatus").textContent =
      "Impossible de charger la vidéo. Veuillez réessayer.";

  }finally{
    playerOpening = false;
  }
}

/* CAMERA */

function moveCamera(index, zoom=2.5){
 const station=STATIONS[index];
 if(!station || !viewport || !canvas)return;

 clearTimeout(cameraTimer);

 requestAnimationFrame(()=>{
  const vr=viewport.getBoundingClientRect();
  const w=canvas.offsetWidth;
  const h=canvas.offsetHeight;

  if(!w || !h || !vr.width || !vr.height)return;

  const baseLeft=(vr.width-w)/2;
  const baseTop=(vr.height-h)/2;

  const targetX=station.x/100*w;
  const targetY=station.y/100*h;

  let dx=vr.width/2-baseLeft-w/2-zoom*(targetX-w/2);
  let dy=vr.height/2-baseTop-h/2-zoom*(targetY-h/2);

  const minX=vr.width-baseLeft-w/2*(1+zoom);
  const maxX=-baseLeft-w/2*(1-zoom);
  const minY=vr.height-baseTop-h/2*(1+zoom);
  const maxY=-baseTop-h/2*(1-zoom);

  dx=Math.max(minX,Math.min(maxX,dx));
  dy=Math.max(minY,Math.min(maxY,dy));

  canvas.style.setProperty("--camera-x",dx+"px");
  canvas.style.setProperty("--camera-y",dy+"px");
  canvas.style.setProperty("--camera-zoom",zoom);
  canvas.classList.add("camera-active");
 });
}

function resetCamera(){
 clearTimeout(cameraTimer);
 canvas.style.setProperty("--camera-x","0px");
 canvas.style.setProperty("--camera-y","0px");
 canvas.style.setProperty("--camera-zoom","1");
 canvas.classList.remove("camera-active");
}

/* ROUTE */

function drawRoute(){
 const svg=$("route");
 svg.innerHTML="";

 if(completed<1)return;

 const pts=STATIONS
  .slice(0,Math.min(completed+1,STATIONS.length))
  .map(s=>`${s.x*10},${s.y*6}`)
  .join(" ");

 const line=document.createElementNS(
  "http://www.w3.org/2000/svg","polyline"
 );

 line.setAttribute("points",pts);
 svg.appendChild(line);
}

/* STATIONS */

function render(){
 const layer=$("markers");
 layer.innerHTML="";

 STATIONS.forEach((s,i)=>{
  const b=document.createElement("button");
  const state=i<completed?"done":i===completed?"active":"locked";

  b.className=`marker ${state}`;
  b.style.left=s.x+"%";
  b.style.top=s.y+"%";

  const label=document.createElement("span");
  label.textContent=i<completed?"✓":s.id;
  b.appendChild(label);

  b.title=s.nameFr;
  b.setAttribute("aria-label",`${s.id}. ${s.nameFr}`);
  b.disabled=i>completed;

  if(i<=completed)b.onclick=()=>openStation(i);

  layer.appendChild(b);
 });

 drawRoute();

 $("stepLabel").textContent=
  completed===8
   ?"VOYAGE TERMINÉ"
   :`ÉTAPE ${String(completed+1).padStart(2,"0")} / 08`;

 $("percent").textContent=Math.round(completed/8*100)+" %";
 $("fill").style.width=completed/8*100+"%";
}

/* VIDEO MODAL */

async function openStation(i){
 if(i>completed || playerOpening)return;

 opened=i;
 previousFocus=document.activeElement;

 moveCamera(i);

 const s=STATIONS[i];

 $("modalStep").textContent=`ÉTAPE ${String(i+1).padStart(2,"0")} / 08`;
 $("modalTitle").textContent=s.nameFr;
 $("modalRussian").textContent=s.nameRu;
 $("modalDescription").textContent=s.descriptionFr;

 $("videoStatus").textContent=
  i<completed
   ?"Vous avez déjà terminé cette étape. Vous pouvez revoir la vidéo."
   :"Regardez la vidéo jusqu’à la fin pour débloquer la suite.";

 $("complete").hidden=i<completed;
 $("placeholder").hidden=!!s.videoUrl;

 ensurePlayerContainer();

 $("modal").classList.add("open");
 $("modal").setAttribute("aria-hidden","false");
 document.body.style.overflow="hidden";
 $("close").focus();

 if(s.videoUrl){
  await createKinescopePlayer(s.videoUrl,i);
 }
}

async function closeModal(){
 $("modal").classList.remove("open");
 $("modal").setAttribute("aria-hidden","true");

 opened=null;

 await destroyKinescopePlayer();

 document.body.style.overflow="";

 if(previousFocus)previousFocus.focus();
}

function finishStep(){
 if(opened===null || opened!==completed)return;

 completed=Math.min(8,completed+1);
 save();

 closeModal();
 render();

 if(completed===8){
  resetCamera();

  cameraTimer=setTimeout(()=>{
   $("finish").classList.add("open");
   $("finish").setAttribute("aria-hidden","false");
  },1100);
 }else{
  moveCamera(completed);
 }
}

/* EVENTS */

$("complete").onclick=finishStep;
$("close").onclick=closeModal;

$("modal").addEventListener("click",e=>{
 if(e.target===$("modal"))closeModal();
});

document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&$("modal").classList.contains("open")){
  closeModal();
 }
});

function goMap(){
 $("mapScene").scrollIntoView({behavior:"smooth"});

 cameraTimer=setTimeout(()=>{
  if(completed<8)moveCamera(completed);
  else resetCamera();
 },650);
}

$("start").onclick=goMap;
$("scrollHint").onclick=goMap;

/* RESET AND REPLAY */

function reset(){
 if(!confirm("Recommencer le voyage depuis la première station ?"))return;

 completed=0;
 save();

 $("finish").classList.remove("open");
 $("finish").setAttribute("aria-hidden","true");

 resetCamera();
 render();
}

$("reset").onclick=reset;

$("replay").onclick=()=>{
 completed=0;
 save();

 $("finish").classList.remove("open");
 $("finish").setAttribute("aria-hidden","true");

 resetCamera();
 render();

 $("intro").scrollIntoView({behavior:"smooth"});
};

render();

/* RESPONSIVE CAMERA */

window.addEventListener("resize",()=>{
 if(opened!==null){
  moveCamera(opened);
 }
});
