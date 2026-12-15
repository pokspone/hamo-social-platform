import {state} from "../store.js";
import {escapeHTML,openModal,toast,formatNumber,emptyState} from "../ui.js";
import {api} from "../services.js";
let activeLiveRoom=null, microphoneEnabled=false;
const categories=["الكل","دردشة","موسيقى","تعارف","ألعاب"];
function cards(){const query=(document.querySelector("#room-search")?.value||"").trim().toLowerCase();const arr=state.rooms.filter(r=>(state.filter==="الكل"||r.category===state.filter)&&(!query||`${r.name} ${r.host} ${r.description||""}`.toLowerCase().includes(query)));return arr.map(r=>`<article class="room-card"><div class="room-card-top"><div class="room-art">${r.icon}</div><span class="live-badge">● ${r.locked?"خاصة":"مفتوحة"}</span></div><h4>${escapeHTML(r.name)}</h4><p class="room-description">${escapeHTML(r.description||"غرفة مجتمعية")}</p><div class="room-host">المضيف: ${escapeHTML(r.host)}</div><div class="room-meta"><span>♟ ${formatNumber(r.listeners)} مستمع</span><button class="button secondary" data-room="${r.id}">دخول</button></div></article>`).join("")||emptyState("◉","لا توجد غرف مطابقة","جرّب تغيير التصنيف أو كلمة البحث.");}
export function renderRooms(){return `<div class="page-heading"><div><div class="eyebrow">LIVE COMMUNITY</div><h1 class="page-title">الغرف الصوتية</h1><p class="page-subtitle">استكشف الغرف العامة وانضم إلى محادثات صوتية مباشرة.</p></div><button class="button" data-action="create-room">＋ إنشاء غرفة</button></div><div class="room-toolbar"><label class="search-box"><span>⌕</span><input id="room-search" placeholder="ابحث عن غرفة أو مضيف"></label><div class="filter-row">${categories.map(f=>`<button class="filter-pill ${state.filter===f?"active":""}" data-filter="${f}">${f}</button>`).join("")}</div></div><div class="room-grid" id="all-room-grid">${cards()}</div>`;}
export function bindRooms(){document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));document.querySelector("#all-room-grid").innerHTML=cards();bindRoomButtons();});document.querySelector("#room-search")?.addEventListener("input",()=>{document.querySelector("#all-room-grid").innerHTML=cards();bindRoomButtons();});bindRoomButtons();}
function bindRoomButtons(){document.querySelectorAll("[data-room]").forEach(b=>b.onclick=()=>{const room=state.rooms.find(x=>x.id===b.dataset.room);if(room)window.dispatchEvent(new CustomEvent("phantom:open-room",{detail:room}));});}
export async function openRoom(room){
  openModal("غرفة صوتية — "+escapeHTML(room.name),`<div class="room-stage">
    <div class="room-stage-head"><div class="eyebrow">PHANTOM LIVE ROOM</div><h2>${escapeHTML(room.name)}</h2>
    <p class="page-subtitle">المضيف: ${escapeHTML(room.host||"عضو")}</p>
    <p class="room-description">${escapeHTML(room.description||"مرحبًا بك في الغرفة")}</p>
    <div id="live-room-status" class="notice-box">جارٍ الاتصال بخادم الصوت...</div></div>
    <div id="live-audio" class="live-audio-mount" aria-live="polite"></div>
    <div class="room-controls">
      <button class="button secondary" data-action="toggle-mic" id="live-mic-button">🎙️ كتم الميكروفون</button>
      <button class="button danger" data-action="leave-room">مغادرة الغرفة</button>
    </div></div>`,true);
  try{await connectLiveRoom(room);}catch(error){const status=document.querySelector("#live-room-status");if(status)status.textContent=error.message||"تعذر الاتصال بالغرفة";}
}

export async function connectLiveRoom(room){
  await disconnectLiveRoom();
  const status=document.querySelector("#live-room-status");
  const credentials=await api.livekitToken(room.id);
  const {Room,RoomEvent,Track}=await import("https://esm.sh/livekit-client@2.15.6");
  const liveRoom=new Room({adaptiveStream:true,dynacast:true});
  liveRoom.on(RoomEvent.TrackSubscribed,(track,publication,participant)=>{
    if(track.kind===Track.Kind.Audio){const element=track.attach();element.autoplay=true;element.dataset.participant=participant.identity;document.querySelector("#live-audio")?.appendChild(element);}
  });
  liveRoom.on(RoomEvent.TrackUnsubscribed,track=>track.detach().forEach(el=>el.remove()));
  liveRoom.on(RoomEvent.Disconnected,()=>{if(status)status.textContent="انقطع الاتصال بالغرفة";});
  await liveRoom.connect(credentials.server_url,credentials.token);
  activeLiveRoom=liveRoom;
  await liveRoom.localParticipant.setMicrophoneEnabled(true);
  microphoneEnabled=true;
  if(status)status.textContent="متصل بالصوت المباشر · الميكروفون يعمل";
  const mic=document.querySelector("#live-mic-button");if(mic)mic.textContent="🎙️ كتم الميكروفون";
}
export async function toggleLiveMic(){
  if(!activeLiveRoom)throw new Error("اتصل بغرفة أولاً");
  microphoneEnabled=!microphoneEnabled;
  await activeLiveRoom.localParticipant.setMicrophoneEnabled(microphoneEnabled);
  const mic=document.querySelector("#live-mic-button");
  if(mic)mic.textContent=microphoneEnabled?"🎙️ كتم الميكروفون":"🔇 تشغيل الميكروفون";
  const status=document.querySelector("#live-room-status");
  if(status)status.textContent=microphoneEnabled?"متصل بالصوت المباشر · الميكروفون يعمل":"متصل بالغرفة · الميكروفون مكتوم";
}
export async function disconnectLiveRoom(){
  if(activeLiveRoom){try{await activeLiveRoom.disconnect();}catch{} activeLiveRoom=null;}
  microphoneEnabled=false;
}
