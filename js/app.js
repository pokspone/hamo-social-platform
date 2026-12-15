import {state,restore,persist,reset,uid,logTransaction,notify} from "./store.js";
import {$,toast,renderChrome,openModal,closeModal,escapeHTML,formatNumber} from "./ui.js";

import {renderHome,bindHome} from "./models/home.js";
import {renderRooms,bindRooms,openRoom} from "./models/rooms.js";
import {renderProfile,editProfile} from "./models/profile.js";
import {renderWallet,demoTopup} from "./models/wallet.js";
import {renderVIP} from "./models/vip.js";
import {renderAgencies,renderHosts,addAgency} from "./models/agency.js";
import {renderAdmin,bindAdmin} from "./models/admin.js";
import {renderMessages,renderGifts,renderNotifications,renderSettings,renderLeaderboard,renderSupport} from "./models/misc.js";

import {checkConnections,api} from "./services.js";
import {connectLiveRoom,toggleLiveMic,disconnectLiveRoom} from "./models/rooms.js";

restore();

const views={
home:renderHome,
rooms:renderRooms,
messages:renderMessages,
vip:renderVIP,
profile:renderProfile,
wallet:renderWallet,
agencies:renderAgencies,
hosts:renderHosts,
admin:renderAdmin,
gifts:renderGifts,
notifications:renderNotifications,
settings:renderSettings,
leaderboard:renderLeaderboard,
support:renderSupport
};

function renderAuth(){
  $("#view-root").innerHTML = `<section class="auth-screen"><div class="auth-card">
    <div class="auth-mark">PHANTOM <b>VOICE</b></div><p class="eyebrow">REAL COMMUNITY · REAL ACCOUNTS</p>
    <h1 id="auth-heading">مرحبًا بعودتك</h1><p class="page-subtitle">سجّل الدخول للوصول إلى مجتمع PHANTOM VOICE.</p>
    <form id="auth-form" class="form-grid">
      <div class="field full"><label>البريد الإلكتروني</label><input name="email" type="email" autocomplete="email" required placeholder="name@example.com"></div>
      <div class="field full"><label>كلمة المرور</label><input name="password" type="password" minlength="8" autocomplete="current-password" required placeholder="8 أحرف على الأقل"></div>
      <div class="field full" id="username-field" hidden><label>اسم المستخدم</label><input name="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" placeholder="HAMO_59"></div>
      <div class="field full"><button class="button" type="submit" id="auth-submit">تسجيل الدخول</button></div>
    </form>
    <p class="auth-switch"><span id="auth-switch-label">ليس لديك حساب؟</span> <button type="button" class="text-button" id="auth-mode">إنشاء حساب</button></p>
    <p class="auth-note">الحسابات وكلمات المرور تُدار عبر Supabase Auth. لا تستخدم كلمة مرورك في أي مكان آخر.</p>
    <div id="auth-error" class="auth-error" role="alert"></div>
  </div></section>`;
  let registerMode=false;
  const modeButton=$("#auth-mode");
  modeButton.onclick=()=>{
    registerMode=!registerMode;
    $("#auth-heading").textContent=registerMode?"إنشاء حساب جديد":"مرحبًا بعودتك";
    $("#username-field").hidden=!registerMode;
    $("#auth-switch-label").textContent=registerMode?"لديك حساب بالفعل؟":"ليس لديك حساب؟";
    modeButton.textContent=registerMode?"تسجيل الدخول":"إنشاء حساب";
    $("#auth-submit").textContent=registerMode?"إنشاء الحساب":"تسجيل الدخول";
  };
  $("#auth-form").addEventListener("submit",async e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget), button=$("#auth-submit"), error=$("#auth-error");
    button.disabled=true; button.textContent="جارٍ الاتصال..."; error.textContent="";
    try{
      const payload={email:String(fd.get("email")).trim(),password:String(fd.get("password"))};
      const result=registerMode?await api.register({...payload,username:String(fd.get("username")).trim()}):await api.login(payload);
      if(result.confirmationRequired){error.textContent=result.message;return;}
      localStorage.setItem("phantom_access_token",result.access_token);
      if(result.refresh_token)localStorage.setItem("phantom_refresh_token",result.refresh_token);
      await bootstrapAccount();
      render();
    }catch(err){error.textContent=err.message||"تعذر إتمام العملية";}
    finally{button.disabled=false;button.textContent=registerMode?"إنشاء الحساب":"تسجيل الدخول";}
  });
}

async function bootstrapAccount(){
  const [me,rooms]=await Promise.all([api.me(),api.rooms()]);
  state.user.coins=0;
  state.user.diamonds=0;
  state.transactions=[];
  if(me.profile){
    state.user.name=me.profile.display_name||me.profile.username||me.user.email?.split("@")[0]||"Member";
    state.user.id=me.profile.id;
    state.user.bio=me.profile.bio||"";
    state.user.avatar=me.profile.avatar_url||"";
    state.user.vip=me.profile.vip_level||0;
  }
  state.rooms=(rooms.rooms||[]).map(r=>({...r,host:r.host_id===state.user.id?state.user.name:"عضو",listeners:0,locked:r.is_private,createdAt:Date.parse(r.created_at)}));
  persist();
}

function render(){
if(!localStorage.getItem("phantom_access_token")){renderAuth();return;}
renderChrome();
$("#view-root").innerHTML=(views[state.route]||renderHome)();

if(state.route==="home")bindHome();
if(state.route==="rooms")bindRooms();
if(state.route==="admin")bindAdmin();

persist();
}

function navigate(route){
state.route=route;
render();
window.scrollTo({top:0,behavior:"smooth"});
}

window.addEventListener("phantom:navigate",e=>navigate(e.detail));

window.addEventListener("phantom:open-room",e=>openRoom(e.detail));

function createRoomModal(){
openModal("إنشاء غرفة صوتية",`
<form id="room-form" class="form-grid">
<div class="field full">
<label>اسم الغرفة</label>
<input name="name" maxlength="36" required placeholder="اكتب اسم الغرفة">
</div>

<div class="field">
<label>التصنيف</label>
<select name="category">
<option>دردشة</option>
<option>موسيقى</option>
<option>تعارف</option>
<option>ألعاب</option>
</select>
</div>

<div class="field">
<label>الأيقونة</label>
<select name="icon">
<option>🎙️</option>
<option>🎧</option>
<option>🎵</option>
<option>🎮</option>
<option>🌙</option>
<option>💬</option>
</select>
</div>

<div class="field full">
<label>وصف الغرفة</label>
<textarea name="description" maxlength="120" placeholder="اكتب وصفًا مختصرًا"></textarea>
</div>

<label class="check-row full">
<input type="checkbox" name="locked">
غرفة خاصة (تجريبي)
</label>

<div class="field full">
<button class="button" type="submit">إنشاء الغرفة</button>
</div>
</form>
`);
}

document.addEventListener("click",e=>{

const route=e.target.closest("[data-route]");

if(route){
navigate(route.dataset.route);
return;
}

const action=e.target.closest("[data-action]")?.dataset.action;

if(!action)return;

switch(action){

case"close-modal":
closeModal();
break;

case"create-room":
createRoomModal();
break;

case"notifications":
navigate("notifications");
break;

case"wallet":
navigate("wallet");
break;

case"edit-profile":
editProfile();
break;

case"demo-topup":
demoTopup();
break;

case"wallet-history":
navigate("wallet");
document.querySelector("#transaction-list")?.scrollIntoView({behavior:"smooth"});
break;

case"add-agency":
addAgency();
break;

case"raise-hand":
toast("تم إرسال طلب الصعود (محاكاة)");
break;

case"gift-room":
navigate("gifts");
closeModal();
break;

case"vip-info":
toast("مزايا العضويات تجريبية وسيتم ضبطها من الخادم لاحقًا");
break;

case"support":
navigate("support");
break;

case"mark-read":
state.notifications.forEach(n=>n.read=true);
render();
toast("تم تحديد الإشعارات كمقروءة");
break;

case"reset-demo":
if(confirm("هل تريد إعادة ضبط بيانات العرض المحلية؟")){
reset();
location.reload();
}
break;

case"join-support":
navigate("support");
break;

case"logout":
disconnectLiveRoom();
localStorage.removeItem("phantom_access_token");
localStorage.removeItem("phantom_refresh_token");
renderAuth();
break;

case"toggle-mic":
toggleLiveMic().catch(err=>toast(err.message,"warning"));
break;

case"leave-room":
disconnectLiveRoom();
closeModal();
break;

case"check-connections":
toast("جاري فحص الخدمات...");
checkConnections().then(()=>{
if(state.route==="admin"&&state.currentAdminTab==="system")
navigate("admin");

toast("انتهى فحص الخدمات؛ راجع لوحة الإدارة > النظام");
});
break;

}

});

document.addEventListener("submit",async e=>{

if(e.target.id==="profile-form"){
e.preventDefault();

const fd=new FormData(e.target);

const display_name=String(fd.get("name")).trim()||state.user.name;
const bio=String(fd.get("bio")).trim();
try{await api.updateMe({display_name,bio});state.user.name=display_name;state.user.bio=bio;closeModal();render();toast("تم حفظ الملف على الخادم");}
catch(error){toast(error.message||"تعذر حفظ الملف","warning");}
}

if(e.target.id==="room-form"){
e.preventDefault();

const fd=new FormData(e.target);

const submit=e.submitter;
if(submit){submit.disabled=true;submit.textContent="جارٍ إنشاء الغرفة...";}
try{
const result=await api.createRoom({
name:String(fd.get("name")).trim(),category:String(fd.get("category")),
icon:String(fd.get("icon")),description:String(fd.get("description")||""),
is_private:fd.has("locked")
});
const r=result.room;
state.rooms.unshift({...r,host:state.user.name,listeners:0,locked:r.is_private,createdAt:Date.parse(r.created_at)});
closeModal();navigate("rooms");toast("تم إنشاء الغرفة على الخادم");
}catch(error){toast(error.message||"تعذر إنشاء الغرفة","warning");}
finally{if(submit){submit.disabled=false;submit.textContent="إنشاء الغرفة";}}
}

if(e.target.id==="agency-form"){
e.preventDefault();

const fd=new FormData(e.target);

state.agencies.push({
id:uid("agency"),
name:String(fd.get("name")).trim(),
agent:String(fd.get("agent")).trim(),
hosts:0,
status:"تجريبية",
earned:"0",
createdAt:Date.now()
});

closeModal();
navigate("agencies");
toast("تمت إضافة الوكالة محليًا");
}

if(e.target.id==="support-form"){
e.preventDefault();

const fd=new FormData(e.target);

state.support.push({
id:uid("msg"),
from:"user",
text:String(fd.get("message")).trim(),
date:Date.now()
});

state.support.push({
id:uid("msg"),
from:"system",
text:"تم استلام رسالتك التجريبية. هذه الواجهة غير متصلة بفريق دعم حقيقي بعد.",
date:Date.now()
});

persist();
render();
toast("تم إرسال الرسالة في سجل العرض");
}

});

document.addEventListener("click",e=>{

const add=e.target.closest("[data-add-coins]");

if(add){
const amount=Number(add.dataset.addCoins);

state.user.coins+=amount;

logTransaction(
"إضافة رصيد تجريبي",
"لا توجد عملية دفع حقيقية",
"+"+formatNumber(amount),
"credit"
);

closeModal();
navigate("wallet");
toast("تمت إضافة العملات التجريبية");
}

const gift=e.target.closest("[data-gift]");

if(gift){
const cost=Number(gift.dataset.cost);

if(state.user.coins<cost){
toast("رصيدك التجريبي غير كافٍ","warning");
return;
}

if(!confirm(`شراء ${gift.dataset.gift} مقابل ${formatNumber(cost)} عملة تجريبية؟`))
return;

state.user.coins-=cost;

logTransaction(
"شراء هدية: "+gift.dataset.gift,
"عملية محلية تجريبية",
"-"+formatNumber(cost),
"debit"
);

persist();
render();
toast("تم تسجيل اختيار الهدية محليًا");
}

const report=e.target.closest("[data-report]");

if(report){
state.reports.unshift({
id:uid("report"),
target:report.dataset.report,
reason:"بلاغ تجريبي",
date:Date.now(),
status:"قيد المراجعة"
});

persist();
toast("تم تسجيل البلاغ التجريبي");
}

});

if(localStorage.getItem("phantom_access_token")){
  bootstrapAccount().then(()=>render()).catch(error=>{
    console.warn("Session bootstrap failed:",error);
    localStorage.removeItem("phantom_access_token");
    renderAuth();
  });
}else{renderAuth();}

checkConnections();

document.addEventListener("change",e=>{
const input=e.target.closest("[data-setting]");

if(!input)return;

state.settings[input.dataset.setting]=input.checked;

persist();
toast("تم حفظ التفضيل محليًا");
});
