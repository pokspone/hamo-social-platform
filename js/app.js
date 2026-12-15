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

import {checkConnections} from "./services.js";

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

function render(){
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

case"toggle-mic":
toast("الميكروفون غير متصل — سيتم ربط LiveKit لاحقًا","warning");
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

document.addEventListener("submit",e=>{

if(e.target.id==="profile-form"){
e.preventDefault();

const fd=new FormData(e.target);

state.user.name=String(fd.get("name")).trim()||state.user.name;
state.user.bio=String(fd.get("bio")).trim();

closeModal();
render();
toast("تم حفظ الملف محليًا");
}

if(e.target.id==="room-form"){
e.preventDefault();

const fd=new FormData(e.target);

const room={
id:uid("room"),
name:String(fd.get("name")).trim(),
host:state.user.name,
category:String(fd.get("category")),
icon:String(fd.get("icon")),
description:String(fd.get("description")||""),
listeners:1,
locked:fd.has("locked"),
tags:[],
createdAt:Date.now()
};

state.rooms.unshift(room);

closeModal();
navigate("rooms");
toast("تم إنشاء الغرفة محليًا");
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

render();

checkConnections();

document.addEventListener("change",e=>{
const input=e.target.closest("[data-setting]");

if(!input)return;

state.settings[input.dataset.setting]=input.checked;

persist();
toast("تم حفظ التفضيل محليًا");
});
