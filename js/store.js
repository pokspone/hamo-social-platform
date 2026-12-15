const defaults = {
  route:"home", filter:"الكل", currentRoom:null, currentAdminTab:"overview",
  user:{name:"HAMO",id:"1000001",level:12,coins:25000,diamonds:0,vip:0,bio:"مرحبًا بك في عالم PHANTOM VOICE",avatar:"",cover:"",country:"مصر",joinedAt:new Date().toISOString()},
  rooms:[
    {id:"r1",name:"سهرانين مع Phantom",host:"Phantom Host",category:"دردشة",listeners:24,icon:"🎧",locked:false,description:"لمة لطيفة وأصدقاء جدد",tags:["سهر","أصدقاء"],createdAt:Date.now()},
    {id:"r2",name:"ليلة موسيقى",host:"DJ Nova",category:"موسيقى",listeners:18,icon:"🎵",locked:false,description:"موسيقى وأجواء هادئة",tags:["موسيقى"],createdAt:Date.now()},
    {id:"r3",name:"فضفضة وأصحاب",host:"Moon",category:"تعارف",listeners:9,icon:"💬",locked:false,description:"مساحة للكلام باحترام",tags:["حوار"],createdAt:Date.now()},
    {id:"r4",name:"تحدي الألعاب",host:"Shadow",category:"ألعاب",listeners:31,icon:"🎮",locked:false,description:"تحديات وأسئلة جماعية",tags:["ألعاب"],createdAt:Date.now()},
    {id:"r5",name:"قعدة رايقة",host:"Luna",category:"دردشة",listeners:15,icon:"🌙",locked:true,description:"غرفة خاصة للأصدقاء",tags:["خاص"],createdAt:Date.now()},
    {id:"r6",name:"أغاني زمان",host:"Mido",category:"موسيقى",listeners:12,icon:"🎼",locked:false,description:"ذكريات وأغاني جميلة",tags:["قديم"],createdAt:Date.now()}
  ],
  transactions:[{id:"t1",title:"رصيد افتتاحي تجريبي",detail:"بيانات محلية للعرض فقط",amount:"+25,000",kind:"credit",date:Date.now()}],
  agencies:[{id:"a1",name:"ولاد البلد",agent:"HAMO",hosts:8,status:"نشطة",earned:"125,000",createdAt:Date.now()}],
  hosts:[{id:"h1",name:"Phantom Host",room:"سهرانين مع Phantom",hours:18,status:"نشط"},{id:"h2",name:"DJ Nova",room:"ليلة موسيقى",hours:12,status:"نشط"}],
  notifications:[{id:"n1",title:"أهلًا بك في PHANTOM VOICE",body:"هذه نسخة واجهات تجريبية تعمل محليًا.",time:"الآن",read:false}],
  gifts:[{id:"g1",icon:"🌹",name:"وردة",cost:100},{id:"g2",icon:"🎂",name:"كيكة",cost:500},{id:"g3",icon:"💎",name:"ماسة",cost:1000},{id:"g4",icon:"🦋",name:"فراشة",cost:2500},{id:"g5",icon:"👑",name:"تاج",cost:10000},{id:"g6",icon:"🚀",name:"صاروخ",cost:25000},{id:"g7",icon:"🏰",name:"قلعة",cost:50000},{id:"g8",icon:"🌌",name:"مجرة",cost:100000}],
  reports:[], moderation:[], settings:{sound:true,animations:true,privateRooms:true,language:"ar"},
  support:[{id:"s1",from:"system",text:"مرحبًا بك في الدعم الرسمي. كيف يمكننا مساعدتك؟",date:Date.now()}]
};
export const state=structuredClone(defaults);
export function persist(){try{localStorage.setItem("phantom_voice_demo_v2",JSON.stringify(state));}catch(error){console.warn("Storage unavailable",error);}}
export function restore(){try{const saved=JSON.parse(localStorage.getItem("phantom_voice_demo_v2")||"null");if(!saved)return;for(const [key,value] of Object.entries(saved)){if(value!==undefined)state[key]=value;}}catch(error){console.warn("Could not restore local state",error);}}
export function reset(){for(const key of Object.keys(state))delete state[key];Object.assign(state,structuredClone(defaults));persist();}
export function uid(prefix="id"){return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,7)}`;}
export function logTransaction(title,detail,amount,kind="credit"){state.transactions.unshift({id:uid("tx"),title,detail,amount,kind,date:Date.now()});state.transactions=state.transactions.slice(0,100);persist();}
export function notify(title,body){state.notifications.unshift({id:uid("nt"),title,body,time:"الآن",read:false});state.notifications=state.notifications.slice(0,50);persist();}
