import {state,restore,persist,reset,uid,logTransaction,notify} from "./store.js";
import {$,toast,renderChrome,openModal,closeModal,escapeHTML,formatNumber} from "./ui.js";
import {renderHome,bindHome} from "./modules/home.js";
import {renderRooms,bindRooms,openRoom,requestRoomSeat,toggleLiveMic,disconnectLiveRoom,openGiftPicker,leaveCurrentRoom} from "./models/rooms.js";
import {renderProfile,editProfile} from "./modules/profile.js";
import {renderWallet,bindWallet,demoTopup} from "./modules/wallet.js";
import {renderVIP} from "./modules/vip.js";
import {renderAgencies,renderHosts,addAgency} from "./modules/agency.js";
import {renderAdmin,bindAdmin} from "./modules/admin.js";
import {renderMessages,renderGifts,renderNotifications,renderSettings,renderLeaderboard,renderSupport} from "./modules/misc.js";
import {api,checkConnections} from "./services.js";
import {renderAuth} from "./modules/auth.js";

restore();
let authenticated = false;
let authMode = "login";
let authBusy = false;
const views={home:renderHome,rooms:renderRooms,messages:renderMessages,vip:renderVIP,profile:renderProfile,wallet:renderWallet,agencies:renderAgencies,hosts:renderHosts,admin:renderAdmin,gifts:renderGifts,notifications:renderNotifications,settings:renderSettings,leaderboard:renderLeaderboard,support:renderSupport};
function render(){if(!authenticated){$("#desktop-sidebar").innerHTML="";$("#topbar").innerHTML="";$("#bottom-nav").innerHTML="";$("#view-root").innerHTML=renderAuth(authMode);return;}renderChrome();$("#view-root").innerHTML=(views[state.route]||renderHome)();if(state.route==="home")bindHome();if(state.route==="rooms")bindRooms();if(state.route==="wallet")bindWallet();if(state.route==="admin")bindAdmin();persist();}
function navigate(route){state.route=route;render();window.scrollTo({top:0,behavior:"smooth"});}
window.addEventListener("phantom:navigate",e=>navigate(e.detail));
window.addEventListener("phantom:open-room",e=>openRoom(e.detail));
window.addEventListener("phantom:open-room-gifts",()=>openGiftPicker().catch(err=>toast(err.message,"error")));
function createRoomModal(){openModal("إنشاء غرفة صوتية",`<form id="room-form" class="form-grid"><div class="field full"><label>اسم الغرفة</label><input name="name" maxlength="36" required placeholder="اكتب اسم الغرفة"></div><div class="field"><label>التصنيف</label><select name="category"><option>دردشة</option><option>موسيقى</option><option>تعارف</option><option>ألعاب</option></select></div><div class="field"><label>الأيقونة</label><select name="icon"><option>🎙️</option><option>🎧</option><option>🎵</option><option>🎮</option><option>🌙</option><option>💬</option></select></div><div class="field full"><label>وصف الغرفة</label><textarea name="description" maxlength="120" placeholder="اكتب وصفًا مختصرًا"></textarea></div><p class="notice-box full">الغرف الخاصة قيد التطوير؛ إنشاء الغرف العامة متاح الآن.</p><div class="field full"><button class="button" type="submit">إنشاء الغرفة</button></div></form>`);}
document.addEventListener("click",e=>{
 const authModeButton=e.target.closest("[data-auth-mode]");
 if(authModeButton){authMode=authModeButton.dataset.authMode;render();return;}
 const route=e.target.closest("[data-route]");if(route){navigate(route.dataset.route);return;}
 const action=e.target.closest("[data-action]")?.dataset.action;if(!action)return;
 switch(action){
  case"close-modal":if(document.querySelector("#room-modal-content")){leaveCurrentRoom().catch(()=>{});}closeModal();break;
  case"close-gift-picker":document.querySelector("#room-gift-panel")?.remove();break;
  case"create-room":createRoomModal();break;
  case"logout":if(confirm("هل تريد تسجيل الخروج؟")){localStorage.removeItem("phantom_access_token");localStorage.removeItem("phantom_refresh_token");authenticated=false;render();toast("تم تسجيل الخروج");}break;
  case"notifications":navigate("notifications");break;
  case"wallet":navigate("wallet");break;
  case"refresh-wallet":bindWallet();break;
  case"edit-profile":editProfile();break;
  case"demo-topup":toast("الشحن الحقيقي غير مفعّل بعد؛ لن نضيف رصيدًا وهميًا.","warning");break;
  case"wallet-history":navigate("wallet");document.querySelector("#transaction-list")?.scrollIntoView({behavior:"smooth"});break;
  case"add-agency":addAgency();break;
  case"raise-hand":requestRoomSeat().catch(err=>toast(err.message,"error"));break;
  case"toggle-mic":toggleLiveMic().catch(err=>toast(err.message,"error"));break;
  case"gift-room":window.dispatchEvent(new CustomEvent("phantom:open-room-gifts"));break;
  case"leave-room":leaveCurrentRoom().then(()=>closeModal()).catch(err=>toast(err.message,"error"));break;
  case"vip-info":toast("اشتراكات VIP والدفع لم يتم ربطهما بعد.","warning");break;
  case"support":navigate("support");break;
  case"mark-read":state.notifications.forEach(n=>n.read=true);render();toast("تم تحديد الإشعارات كمقروءة");break;
  case"reset-demo":if(confirm("هل تريد إعادة ضبط بيانات العرض المحلية؟")){reset();location.reload();}break;
  case"join-support":navigate("support");break;
  case"check-connections":toast("جاري فحص الخدمات...");checkConnections().then(()=>{if(state.route==="admin"&&state.currentAdminTab==="system")navigate("admin");toast("انتهى فحص الخدمات؛ راجع لوحة الإدارة > النظام");});break;
 }
});
document.addEventListener("submit",async e=>{
 if(e.target.id==="auth-login-form" || e.target.id==="auth-register-form"){
  e.preventDefault(); if(authBusy)return; authBusy=true;
  const form=e.target; const fd=new FormData(form);
  const payload={email:String(fd.get("email")).trim(),password:String(fd.get("password"))};
  try{
   const result=form.id==="auth-register-form" ? await api.register({...payload,username:String(fd.get("username")).trim().toLowerCase(),displayName:String(fd.get("displayName")).trim()}) : await api.login(payload);
   if(result.confirmationRequired || !result.session){authMode="login";render();toast("تم إنشاء الحساب. افتح بريدك الإلكتروني وأكّد الحساب، ثم سجّل الدخول.","success");}
   else {localStorage.setItem("phantom_access_token",result.session.access_token);if(result.session.refresh_token)localStorage.setItem("phantom_refresh_token",result.session.refresh_token);authenticated=true;const me=await api.me();state.user.name=me.profile?.display_name||result.user?.email?.split("@")[0]||"مستخدم";state.user.id=me.user.id;persist();render();toast("تم تسجيل الدخول بنجاح","success");}
  }catch(err){toast(err.message||"تعذر إتمام العملية. تحقق من اتصال السيرفر.","error");}
  finally{authBusy=false;}
  return;
 }
 if(e.target.id==="profile-form"){e.preventDefault();const fd=new FormData(e.target);state.user.name=String(fd.get("name")).trim()||state.user.name;state.user.bio=String(fd.get("bio")).trim();closeModal();render();toast("تم حفظ الملف محليًا");}
 if(e.target.id==="room-form"){e.preventDefault();const fd=new FormData(e.target);try{const result=await api.createRoom({name:String(fd.get("name")).trim(),category:String(fd.get("category")),icon:String(fd.get("icon")),description:String(fd.get("description")||""),isPrivate:fd.has("locked")});closeModal();const room={...result.room,host:state.user.name,listeners:0,locked:result.room.is_private};state.rooms.unshift(room);navigate("rooms");toast("تم إنشاء الغرفة على الخادم","success");}catch(err){toast(err.message||"تعذر إنشاء الغرفة","error");}}
 if(e.target.id==="live-gift-form"){e.preventDefault();}
 if(e.target.id==="agency-form"){e.preventDefault();const fd=new FormData(e.target);state.agencies.push({id:uid("agency"),name:String(fd.get("name")).trim(),agent:String(fd.get("agent")).trim(),hosts:0,status:"تجريبية",earned:"0",createdAt:Date.now()});closeModal();navigate("agencies");toast("تمت إضافة الوكالة محليًا");}
 if(e.target.id==="support-form"){e.preventDefault();const fd=new FormData(e.target);state.support.push({id:uid("msg"),from:"user",text:String(fd.get("message")).trim(),date:Date.now()});state.support.push({id:uid("msg"),from:"system",text:"تم استلام رسالتك التجريبية. هذه الواجهة غير متصلة بفريق دعم حقيقي بعد.",date:Date.now()});persist();render();toast("تم إرسال الرسالة في سجل العرض");}
});
document.addEventListener("click",e=>{
 const add=e.target.closest("[data-add-coins]");if(add){const amount=Number(add.dataset.addCoins);state.user.coins+=amount;logTransaction("إضافة رصيد تجريبي","لا توجد عملية دفع حقيقية","+"+formatNumber(amount),"credit");closeModal();navigate("wallet");toast("تمت إضافة العملات التجريبية");}
 const gift=e.target.closest("[data-gift]");if(gift){const cost=Number(gift.dataset.cost);if(state.user.coins<cost){toast("رصيدك التجريبي غير كافٍ","warning");return;}if(!confirm(`شراء ${gift.dataset.gift} مقابل ${formatNumber(cost)} عملة تجريبية؟`))return;state.user.coins-=cost;logTransaction("شراء هدية: "+gift.dataset.gift,"عملية محلية تجريبية","-"+formatNumber(cost),"debit");persist();render();toast("تم تسجيل اختيار الهدية محليًا");}
 const report=e.target.closest("[data-report]");if(report){state.reports.unshift({id:uid("report"),target:report.dataset.report,reason:"بلاغ تجريبي",date:Date.now(),status:"قيد المراجعة"});persist();toast("تم تسجيل البلاغ التجريبي");}
});
const savedToken=localStorage.getItem("phantom_access_token");
if(savedToken){api.me().then(me=>{authenticated=true;state.user.name=me.profile?.display_name||me.user.email?.split("@")[0]||"مستخدم";state.user.id=me.user.id;render();}).catch(()=>{localStorage.removeItem("phantom_access_token");localStorage.removeItem("phantom_refresh_token");render();});}
else render();
checkConnections();
document.addEventListener("change",e=>{const input=e.target.closest("[data-setting]");if(!input)return;state.settings[input.dataset.setting]=input.checked;persist();toast("تم حفظ التفضيل محليًا");});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) { window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("PWA worker unavailable",err))); }
