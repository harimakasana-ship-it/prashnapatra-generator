'use strict';
/* પ્રશ્નપત્ર જનરેટર — frontend (તબક્કો 2) */
{
/* ================= helpers ================= */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=p=>p+Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,8);
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const ic=(n,c='')=>`<i data-lucide="${n}" class="ic ${c}"></i>`;
const icons=()=>{try{lucide.createIcons()}catch(e){}};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const DIFF={e:'સરળ',m:'મધ્યમ',h:'અઘરું'};
const TAG={board:'સત્તાવાર GSEB પેટર્ન',sem:'શાળા પરીક્ષા – સત્રાંત',unit:'શાળા પરીક્ષા – એકમ / પ્રકરણ',custom:'કસ્ટમ પેટર્ન'};
const ERR={network:'ઇન્ટરનેટ જોડાણ નથી. જોડાણ તપાસીને ફરી પ્રયાસ કરો.',server:'સર્વર તરફથી યોગ્ય જવાબ ન મળ્યો. થોડી વાર પછી પ્રયાસ કરો.',auth:'લૉગિન સમય પૂરો થયો. ફરી લૉગિન કરો.',bad_login:'વપરાશકર્તા નામ અથવા પાસવર્ડ ખોટો છે.',locked:'ઘણા ખોટા પ્રયાસ થયા. 10 મિનિટ પછી ફરી પ્રયાસ કરો.',forbidden:'આ કામ કરવાની તમને પરવાનગી નથી.',invalid:'જરૂરી માહિતી અધૂરી છે.',invalid_username:'વપરાશકર્તા નામ 3–30 અક્ષરનું રાખો — ફક્ત અંગ્રેજી નાના અક્ષર, અંક અને . _ -',username_taken:'આ વપરાશકર્તા નામ પહેલેથી વપરાયેલું છે.',weak_password:'પાસવર્ડ ઓછામાં ઓછા 6 અક્ષરનો રાખો.',last_admin:'ઓછામાં ઓછો એક સંચાલક સક્રિય રહેવો જરૂરી છે.',self:'પોતાનું ખાતું બંધ કરી શકાતું નથી.',has_questions:'આ વિષયમાં પ્રશ્નો છે. પહેલાં પ્રશ્નો કાઢી નાખો.',too_large:'આ માહિતી એક સાથે સાચવવા માટે ખૂબ મોટી છે.',invalid_backup:'આ બેકઅપ ફાઇલ યોગ્ય નથી.',already_setup:'ઍપ પહેલેથી ગોઠવાયેલી છે. લૉગિન કરો.',not_setup:'સર્વર હજુ ગોઠવાયું નથી (setup ચલાવો).',no_api:'સર્વરનું સરનામું (config.js) ગોઠવાયું નથી.'};
const emsg=e=>ERR[e&&e.code]||('ભૂલ : '+(e&&(e.message||e.code)||'અજાણી'));

/* ================= server ================= */
const API=window.QPG_API||'';
let TOKEN=ls.get('qpg-token')||'',ME=null,S=null;
async function call(action,data){
 if(!API)throw Object.assign(new Error('no_api'),{code:'no_api'});
 let r,j;
 try{r=await fetch(API,{method:'POST',body:JSON.stringify(Object.assign({action,token:TOKEN},data||{}))})}catch(e){throw Object.assign(new Error('network'),{code:'network'})}
 try{j=await r.json()}catch(e){throw Object.assign(new Error('server'),{code:'server'})}
 if(!j.ok){if(j.err==='auth'&&action!=='login'&&action!=='bootstrap')authLost();throw Object.assign(new Error(j.msg||j.err),{code:j.err})}
 return j}
/* background save queue */
const SQ=[];let sBusy=false;
function sync(action,dataFn,key){
 const i=key?SQ.findIndex((t,ix)=>t.key===key&&!(ix===0&&sBusy)):-1;
 if(i>-1)SQ[i].dataFn=dataFn;else SQ.push({action,dataFn,key});
 synInd();runQ()}
const deb={};function syncLater(action,dataFn,key,ms=700){clearTimeout(deb[key]);deb[key]=setTimeout(()=>sync(action,dataFn,key),ms)}
async function runQ(){
 if(sBusy)return;sBusy=true;
 while(SQ.length){const t=SQ[0];
  try{await call(t.action,t.dataFn());SQ.shift()}
  catch(e){if(e.code==='network'||e.code==='server'){sBusy=false;synInd('bad');setTimeout(runQ,6000);return}SQ.shift();toast(emsg(e));if(e.code==='auth'){SQ.length=0;break}}
  synInd()}
 sBusy=false;synInd()}
function synInd(st){const el=$('#syn');if(!el)return;const busy=SQ.length>0;el.className='syn'+(st==='bad'?' bad':busy?' busy':'');el.querySelector('span').textContent=st==='bad'?'જોડાણ નથી – ફરી પ્રયાસ થશે':busy?'સાચવી રહ્યું છે…':'સાચવાયેલું'}
window.addEventListener('beforeunload',e=>{if(SQ.length){e.preventDefault();e.returnValue=''}});

/* ================= defaults (first run) ================= */
function defSchool(){return {name:'',addr:'',phone:'',idx:'',logo:null,font:'Noto Serif Gujarati',wordFont:'Shruti',fs:'m',digits:'gu',stu:true,roll:true,inst:['દરેક પ્રશ્નની જમણી બાજુ દર્શાવેલ અંક તે પ્રશ્નના ગુણ દર્શાવે છે.','જરૂર જણાય ત્યાં સ્વચ્છ અને નામનિર્દેશવાળી આકૃતિ દોરવી.','પ્રશ્નોના ઉત્તર પ્રશ્નક્રમ પ્રમાણે જ લખવા.']}}
function defaultSeed(){
 const CH={
  sci:['રાસાયણિક પ્રક્રિયાઓ અને સમીકરણો','ઍસિડ, બેઇઝ અને ક્ષાર','ધાતુઓ અને અધાતુઓ','કાર્બન અને તેનાં સંયોજનો','જૈવિક ક્રિયાઓ','નિયંત્રણ અને સંકલન','સજીવો કેવી રીતે પ્રજનન કરે છે?','આનુવંશિકતા','પ્રકાશ – પરાવર્તન અને વક્રીભવન','માનવ આંખ અને રંગબેરંગી દુનિયા','વિદ્યુત','વિદ્યુતપ્રવાહની ચુંબકીય અસરો','આપણું પર્યાવરણ'],
  mat:['વાસ્તવિક સંખ્યાઓ','બહુપદીઓ','દ્વિચલ સુરેખ સમીકરણયુગ્મ','દ્વિઘાત સમીકરણ','સમાંતર શ્રેણી','ત્રિકોણ','યામ ભૂમિતિ','ત્રિકોણમિતિનો પરિચય','ત્રિકોણમિતિના ઉપયોજનો','વર્તુળ','વર્તુળ સંબંધિત ક્ષેત્રફળ','પૃષ્ઠફળ અને ઘનફળ','આંકડાશાસ્ત્ર','સંભાવના'],
  ss:['ભારતનો વારસો','ભારતનો સાંસ્કૃતિક વારસો : પરંપરાઓ અને હસ્તકલા','ભારતનો સાંસ્કૃતિક વારસો : શિલ્પ અને સ્થાપત્ય','ભારતનો સાહિત્યિક વારસો','ભારતનો વિજ્ઞાન અને ટેક્નોલોજીનો વારસો','ભારતનાં સાંસ્કૃતિક વારસાનાં સ્થળો','આપણા વારસાની જાળવણી','કુદરતી સંસાધનો','વન અને વન્યજીવ સંસાધન','ભારત : કૃષિ','ભારત : જળ સંસાધન','ભારત : ખનીજ અને ઊર્જા સંસાધનો'],
  guj:['ગદ્ય વિભાગ','પદ્ય વિભાગ','પૂરક વાચન','વ્યાકરણ','લેખન – નિબંધ, પત્ર, અહેવાલ'],eng:['Textual Prose','Poems','Supplementary Reading','Grammar','Writing Skills'],hin:['गद्य','पद्य','व्याकरण','लेखन'],san:['गद्य','पद्य','व्याकरण','लेखन']};
 CH.mab=CH.mat.slice();
 const subjects=[['sci','વિજ્ઞાન','SCI-10','3 કલાક'],['mat','ગણિત (સ્ટાન્ડર્ડ)','MAT-S','3 કલાક'],['mab','ગણિત (બેઝિક)','MAT-B','3 કલાક'],['ss','સામાજિક વિજ્ઞાન','SS-10','3 કલાક'],['guj','ગુજરાતી (પ્રથમ ભાષા)','GUJ-FL','3 કલાક'],['eng','અંગ્રેજી (દ્વિતીય ભાષા)','ENG-SL','3 કલાક 15 મિનિટ'],['hin','હિન્દી (દ્વિતીય ભાષા)','HIN-SL','3 કલાક'],['san','સંસ્કૃત (દ્વિતીય ભાષા)','SAN-SL','3 કલાક']]
  .map(([id,name,code,time])=>({id,std:10,name,code,marks:80,time,types:['mcq','fill','tf','one','short','point','long','match','fig','calc'],chapters:CH[id].map((n,i)=>({id:id+'-'+(i+1),name:n}))}));
 const sc=(sec,marks,count,attempt,types,internal=false)=>({sec,marks,count,attempt,types,inst:'',internal,subq:false});
 const board=sub=>({id:uid('p'),sub,tag:'board',name:'GSEB બોર્ડ પરીક્ષા પેટર્ન',marks:80,time:'3 કલાક',upd:'2026-06',ref:'બોર્ડના વર્તમાન બ્લૂપ્રિન્ટ સાથે ચકાસવું',gi:[],secs:[sc('A',1,24,24,['mcq','fill','tf','one']),sc('B',2,13,9,['short','match','calc']),sc('C',3,9,6,['short','point','fig','calc']),sc('D',4,8,5,['long','point','fig','calc'])]});
 const patterns=[board('sci'),board('mat'),board('mab'),
  {id:uid('p'),sub:'sci',tag:'sem',name:'શાળા સત્રાંત પરીક્ષા',marks:50,time:'2 કલાક',upd:'2026-07',ref:'શાળા સ્તરે નક્કી કરેલ',gi:[],secs:[sc('A',1,12,12,['mcq','fill','tf','one']),sc('B',2,6,5,['short','match','calc']),sc('C',3,5,4,['short','point','fig','calc']),sc('D',4,5,4,['long','point','fig','calc'])]},
  {id:uid('p'),sub:'sci',tag:'unit',name:'એકમ કસોટી (25 ગુણ)',marks:25,time:'1 કલાક',upd:'2026-07',ref:'શાળા સ્તરે નક્કી કરેલ',gi:[],secs:[sc('A',1,7,7,['mcq','fill','tf','one']),sc('B',2,5,4,['short','match','calc']),sc('C',3,3,2,['short','point','fig','calc']),sc('D',4,1,1,['long','point','fig','calc'],true)]},
  {id:uid('p'),sub:'mat',tag:'unit',name:'એકમ કસોટી (20 ગુણ)',marks:20,time:'45 મિનિટ',upd:'2026-07',ref:'શાળા સ્તરે નક્કી કરેલ',gi:[],secs:[sc('A',1,4,4,['mcq','fill','tf','one']),sc('B',2,3,3,['short','calc']),sc('C',3,2,2,['short','calc','fig']),sc('D',4,1,1,['long','calc'],true)]}];
 return {stds:Array.from({length:12},(_,i)=>({n:i+1,on:i===9})),
  sections:[{id:'A',name:'વિભાગ A',desc:'હેતુલક્ષી / અતિ ટૂંકા પ્રશ્નો'},{id:'B',name:'વિભાગ B',desc:'ટૂંકા જવાબી પ્રશ્નો'},{id:'C',name:'વિભાગ C',desc:'મધ્યમ જવાબી પ્રશ્નો'},{id:'D',name:'વિભાગ D',desc:'લાંબા જવાબી પ્રશ્નો'}],
  qtypes:[['mcq','બહુવિકલ્પ પ્રશ્નો (MCQ)'],['fill','ખાલી જગ્યા પૂરો'],['tf','ખરા-ખોટા'],['one','એક વાક્યમાં જવાબ આપો'],['short','ટૂંકા જવાબના પ્રશ્નો'],['point','મુદ્દાસર જવાબ આપો'],['long','વિસ્તૃત જવાબના પ્રશ્નો'],['match','જોડકાં જોડો'],['fig','આકૃતિ આધારિત પ્રશ્નો'],['calc','દાખલા / ગણતરી'],['other','અન્ય પ્રશ્ન પ્રકાર']].map(([id,name])=>({id,name})),
  exams:[['એકમ કસોટી','unit'],['પ્રકરણ કસોટી','unit'],['સત્રાંત પરીક્ષા','sem'],['વાર્ષિક પરીક્ષા','board'],['પ્રિલિમિનરી પરીક્ષા','board'],['બોર્ડ પરીક્ષા પેટર્ન','board'],['શિક્ષક દ્વારા બનાવેલ કસોટી','unit']].map(([name,kind])=>({name,kind})),
  subjects,patterns}}
function sampleQuestions(){
 const L=[],Q=(sub,ci,type,marks,diff,text,ans='',x={})=>{const s=S.subjects.find(v=>v.id===sub);if(!s||!s.chapters[ci])return;L.push({id:uid('q'),std:s.std,sub,ch:s.chapters[ci].id,sec:'ABCD'[marks-1]||'D',type,marks,diff,text,ans,medium:'ગુજરાતી',img:null,opts:x.o||null,ok:x.k??null,pa:x.a||null,pb:x.b||null})};
 Q('sci',0,'mcq',1,'e','નીચેનામાંથી કઈ પ્રક્રિયા વિઘટન પ્રક્રિયા છે?','',{o:['Zn + CuSO₄ → ZnSO₄ + Cu','CaCO₃ → CaO + CO₂','NaOH + HCl → NaCl + H₂O','2H₂ + O₂ → 2H₂O'],k:1});
 Q('sci',0,'fill',1,'e','શ્વસન એ ________ પ્રક્રિયા છે.','ઉષ્માક્ષેપક');Q('sci',0,'tf',1,'e','લોખંડ પર કાટ લાગવો એ ઑક્સિડેશનનું ઉદાહરણ છે.','ખરું');
 Q('sci',0,'one',1,'m','સમતોલિત રાસાયણિક સમીકરણ એટલે શું?','જે સમીકરણમાં બંને બાજુ દરેક તત્ત્વના પરમાણુઓની સંખ્યા સમાન હોય તે.');
 Q('sci',0,'short',2,'e','ખાદ્ય પદાર્થોમાં ખોરાપણું અટકાવવાના બે ઉપાય લખો.','પ્રતિ-ઑક્સિડન્ટ ઉમેરવા; હવાચુસ્ત પાત્રમાં અથવા નાઇટ્રોજન ભરીને સંગ્રહ કરવો.');
 Q('sci',0,'short',2,'m','રાસાયણિક પ્રક્રિયા થઈ છે તે કયાં અવલોકનો પરથી જાણી શકાય? કોઈ પણ બે લખો.','રંગમાં ફેરફાર, વાયુનો ઉદ્ભવ, તાપમાનમાં ફેરફાર, અવક્ષેપનું નિર્માણ.');
 Q('sci',0,'short',3,'m','વિસ્થાપન અને દ્વિવિસ્થાપન પ્રક્રિયા વચ્ચેનો તફાવત ઉદાહરણ સહિત સમજાવો.');Q('sci',0,'long',4,'h','ઑક્સિડેશન અને રિડક્શન એટલે શું? રેડોક્સ પ્રક્રિયા યોગ્ય ઉદાહરણ આપી સમજાવો.');
 Q('sci',1,'mcq',1,'e','શુદ્ધ પાણીની pH કેટલી હોય છે?','',{o:['0','5','7','14'],k:2});Q('sci',1,'fill',1,'m','ખાવાના સોડાનું રાસાયણિક નામ ________ છે.','સોડિયમ હાઇડ્રોજનકાર્બોનેટ');
 Q('sci',1,'tf',1,'e','ઍસિડ લાલ લિટમસપત્રને ભૂરું બનાવે છે.','ખોટું');
 Q('sci',1,'match',2,'m','નીચેનાં જોડકાં યોગ્ય રીતે જોડો.','ધોવાનો સોડા – Na₂CO₃·10H₂O, વિરંજન પાઉડર – CaOCl₂',{a:['ધોવાનો સોડા','વિરંજન પાઉડર'],b:['CaOCl₂','CaSO₄·½H₂O','Na₂CO₃·10H₂O']});
 Q('sci',1,'short',2,'m','ટૂથપેસ્ટ સામાન્ય રીતે બેઇઝિક શા માટે હોય છે?','મોંમાં બનતા ઍસિડનું તટસ્થીકરણ કરી દાંતનો સડો અટકાવવા.');Q('sci',1,'short',2,'e','ઍસિડ અને બેઇઝ વચ્ચેની તટસ્થીકરણ પ્રક્રિયા ઉદાહરણ સાથે લખો.','NaOH + HCl → NaCl + H₂O');
 Q('sci',1,'short',3,'m','વિરંજન પાઉડર કેવી રીતે બનાવાય છે? તેના બે ઉપયોગ લખો.');Q('sci',1,'short',3,'h','ઍસિડને મંદ કરતી વખતે ઍસિડ પાણીમાં ઉમેરવો જોઈએ, પાણી ઍસિડમાં નહીં — શા માટે?');
 Q('sci',1,'long',4,'h','pH માપક્રમ એટલે શું? દૈનિક જીવનમાં pH નું મહત્ત્વ ત્રણ ઉદાહરણ આપી સમજાવો.');
 Q('sci',2,'mcq',1,'e','ઓરડાના તાપમાને પ્રવાહી સ્વરૂપે મળતી ધાતુ કઈ છે?','',{o:['સોડિયમ','પારો','બ્રોમિન','ગૅલિયમ'],k:1});Q('sci',2,'one',1,'e','સૌથી વધુ તણાવપણું ધરાવતી ધાતુનું નામ આપો.','સોનું');
 Q('sci',2,'fill',1,'m','સોડિયમ ધાતુને ________ માં ડુબાડીને સંગ્રહવામાં આવે છે.','કેરોસીન');Q('sci',2,'short',2,'e','ધાતુઓના ક્ષારણને અટકાવવાના બે ઉપાય લખો.','રંગ લગાવવો, ગૅલ્વેનાઇઝેશન, તેલ કે ગ્રીઝ લગાવવું.');
 Q('sci',2,'short',3,'m','આયનીય સંયોજનોના ત્રણ ગુણધર્મો લખો.');Q('sci',2,'point',4,'m','ધાતુઓ અને અધાતુઓના ભૌતિક ગુણધર્મોની મુદ્દાસર સરખામણી કરો.');Q('sci',2,'fig',4,'h','કૉપરના વિદ્યુતવિભાજનીય શુદ્ધીકરણની નામનિર્દેશવાળી આકૃતિ દોરી પ્રક્રિયા સમજાવો.');
 Q('mat',3,'mcq',1,'m','સમીકરણ x² − 4x + 4 = 0 ના વિવેચકનું મૂલ્ય ________ છે.','',{o:['0','4','8','−4'],k:0});Q('mat',3,'tf',1,'m','દરેક દ્વિઘાત સમીકરણને ઓછામાં ઓછું એક વાસ્તવિક બીજ હોય છે.','ખોટું');
 Q('mat',3,'short',2,'e','x² − 3x − 10 = 0 ને અવયવીકરણની રીતે ઉકેલો.','x = 5, −2');Q('mat',3,'calc',3,'m','બે ક્રમિક ધન અયુગ્મ પૂર્ણાંકોના વર્ગોનો સરવાળો 290 છે. તે પૂર્ણાંકો શોધો.','11 અને 13');
 Q('mat',3,'calc',4,'m','દ્વિઘાત સૂત્રનો ઉપયોગ કરી ઉકેલો : 2x² − 7x + 3 = 0','x = 3, 1/2');Q('mat',4,'fill',1,'e','સમાંતર શ્રેણી 2, 7, 12, … નો સામાન્ય તફાવત ________ છે.','5');
 Q('mat',4,'one',1,'e','સમાંતર શ્રેણીનું n મું પદ શોધવાનું સૂત્ર લખો.','aₙ = a + (n − 1)d');Q('mat',4,'short',2,'m','સમાંતર શ્રેણી 10, 7, 4, … નું 30 મું પદ શોધો.','−77');
 Q('mat',4,'short',2,'m','શું 301 એ સમાંતર શ્રેણી 5, 11, 17, 23, … નું પદ છે? કારણ આપો.','ના, (301 − 5)/6 પૂર્ણાંક નથી.');Q('mat',4,'calc',3,'e','પ્રથમ 40 ધન પૂર્ણાંકોનો સરવાળો શોધો.','820');
 Q('mat',4,'long',4,'h','એક સમાંતર શ્રેણીનું 17 મું પદ તેના 10 મા પદ કરતાં 7 વધુ છે. તેનો સામાન્ય તફાવત શોધો અને પ્રથમ પદ 3 હોય તો પ્રથમ 20 પદોનો સરવાળો શોધો.','d = 1; S₂₀ = 250');
 return L}

/* ================= data access ================= */
let XQ={};
const subj=id=>S.subjects.find(s=>s.id===id)||{name:'—',time:'',marks:0,std:10};
const chs=id=>S.chapters[id]||[];
const chIdx=id=>{for(const k in S.chapters){const i=S.chapters[k].findIndex(c=>c.id===id);if(i>-1)return [k,i]}return [null,-1]};
const chName=(id,short)=>{const [k,i]=chIdx(id);if(i<0)return '—';return short?`પ્રકરણ ${i+1}`:`પ્રકરણ ${i+1}: ${S.chapters[k][i].name}`};
const qq=id=>S.questions.find(q=>q.id===id)||XQ[id];
const tname=id=>(S.qtypes.find(t=>t.id===id)||{name:id}).name;
const isAdmin=()=>ME&&ME.role==='admin';
const subsOf=n=>S.subjects.filter(s=>+s.std===+n);
const qOf=sid=>S.questions.filter(q=>q.sub===sid);
const pats=sid=>S.patterns.filter(p=>p.sub===sid);
const gd=n=>S.school.digits==='gu'?String(n).replace(/[0-9]/g,d=>'૦૧૨૩૪૫૬૭૮૯'[d]):String(n);
const fdate=iso=>{if(!iso)return '';const [y,m,d]=String(iso).slice(0,10).split('-');return `${d}/${m}/${y}`};
const secMarks=s=>s.attempt*s.marks;
const patTotal=p=>p.secs.reduce((a,s)=>a+secMarks(s),0);
const autoInst=s=>s.internal?'નીચેના પ્રશ્નનો ઉત્તર આપો. (આંતરિક વિકલ્પ આપેલ છે)':s.attempt<s.count?`નીચે આપેલા ${gd(s.count)} પ્રશ્નોમાંથી કોઈ પણ ${gd(s.attempt)} પ્રશ્નોના ઉત્તર આપો.`:'નીચે આપેલા બધા પ્રશ્નોના માગ્યા મુજબ ઉત્તર આપો.';
const inst=s=>s.inst||autoInst(s);
const activeStds=()=>S.stds.filter(s=>s.on&&subsOf(s.n).length).map(s=>s.n);
const saveSub=s=>syncLater('saveSubject',()=>({s}),'sub-'+s.id,400);
const saveCfg=k=>syncLater('saveConfig',()=>({key:k,value:S[k]}),'cfg-'+k,600);
const savePat=p=>syncLater('savePattern',()=>({p}),'pat-'+p.id,600);
const saveQ=q=>sync('saveQuestion',()=>({q}),'q-'+q.id);

/* images (Drive) */
const IMG={};
const imgId=v=>v&&String(v).startsWith('drive:')?String(v).slice(6):null;
const imgSrc=v=>!v?'':String(v).startsWith('data:')?v:(IMG[imgId(v)]||'');
async function ensureImgs(list){
 const need=[...new Set(list.map(imgId).filter(id=>id&&!(id in IMG)))];
 for(let i=0;i<need.length;i+=20){try{const r=await call('getImages',{ids:need.slice(i,i+20)});Object.assign(IMG,r.imgs)}catch(e){need.slice(i,i+20).forEach(id=>IMG[id]=null)}}}
function compressImg(file,max,type='image/jpeg'){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),w=Math.round(im.width*k),h=Math.round(im.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);res({data:c.toDataURL(type,.86),w,h})};im.src=fr.result};fr.readAsDataURL(file)})}

/* ================= generation ================= */
const tgt=(m,i)=>m==='bal'?['e','m','m','h','e','m','m'][i%7]:m;
function pool(w,sec,all){return S.questions.filter(q=>q.sub===w.sub&&w.chs.includes(q.ch)&&(all||(+q.marks===+sec.marks&&sec.types.includes(q.type))))}
function usedIn(w){const s=new Set();(w.slots||[]).flat().forEach(x=>{x.q&&s.add(x.q);x.alt&&s.add(x.alt)});return s}
function usedElsewhere(ex){const s=new Set();S.papers.forEach(p=>{if(p.id!==ex)(p.slots||[]).flat().forEach(x=>{x.q&&s.add(x.q);x.alt&&s.add(x.alt)})});return s}
function pick(w,sec,used,old,i){const t=tgt(w.mix,i);const c=pool(w,sec).filter(q=>!used.has(q.id));if(!c.length)return null;const sc=new Map(c.map(q=>[q.id,(old.has(q.id)?2:0)+(q.diff!==t?1:0)+Math.random()]));c.sort((a,b)=>sc.get(a.id)-sc.get(b.id));used.add(c[0].id);return c[0].id}
function generate(w){const old=w.avoid?usedElsewhere(w.editing):new Set(),used=new Set();w.slots=w.pat.secs.map(sec=>Array.from({length:sec.count},(_,i)=>{const s={q:pick(w,sec,used,old,i),alt:null,t:null,at:null};if(sec.internal)s.alt=pick(w,sec,used,old,i+3);return s}))}
function newW(){return {step:1,std:10,sub:null,exam:null,title:'',date:today(),chMode:'multi',chs:[],pid:null,custom:null,pat:null,slots:null,key:null,mix:'bal',avoid:true,ans:false,fs:S?S.school.fs:'m',editing:null,lastExam:null}}
const getPat=()=>W.pid==='custom'?W.custom:S.patterns.find(p=>p.id===W.pid);
const keyOf=w=>[w.sub,w.chs.join(','),w.pid,w.pid==='custom'&&w.custom?JSON.stringify(w.custom.secs):''].join('|');
function ensure(){const k=keyOf(W);if(W.key!==k||!W.slots){W.pat=clone(getPat());generate(W);W.key=k}}
const missing=w=>w.slots.reduce((a,sec,si)=>a+sec.reduce((b,s)=>b+(s.q?0:1)+(w.pat.secs[si].internal&&!s.alt?1:0),0),0);

/* ================= document model (paper / collection) ================= */
const ansOf=q=>q.type==='mcq'&&q.opts&&q.ok!=null?`(${'ABCD'[q.ok]}) ${q.opts[q.ok]}`:q.ans;
function imgBox(q){if(!q.img)return null;const k=Math.min(1,320/(q.iw||320),190/(q.ih||190));return {w:Math.round((q.iw||320)*k),h:Math.round((q.ih||190)*k)}}
function paperDoc(p,edit){
 const get=id=>(p.qs&&p.qs[id])||qq(id),pat=p.pat,sc=S.school,sb=subj(p.sub),B=[];
 B.push([{t:'head',title:p.title||'પ્રશ્નપત્ર',r1:[`ધોરણ : ${gd(p.std||sb.std)}`,`વિષય : ${sb.name}`,`કુલ ગુણ : ${gd(patTotal(pat))}`],r2:[`તારીખ : ${gd(fdate(p.date))}`,`સમય : ${pat.time}`,'માધ્યમ : ગુજરાતી'],stu:sc.stu,roll:sc.roll}]);
 const totQ=pat.secs.reduce((a,s)=>a+s.count,0);
 B.push([{t:'inst',list:[`આ પ્રશ્નપત્રમાં કુલ ${gd(totQ)} પ્રશ્નો છે, જે ${gd(pat.secs.length)} વિભાગમાં વહેંચાયેલા છે.`,...((pat.gi&&pat.gi.length)?pat.gi:sc.inst)]}]);
 let n=0;
 pat.secs.forEach((sec,si)=>{
  const head={t:'sec',title:`વિભાગ – ${sec.sec}`,inst:`પ્રશ્ન ક્રમાંક ${gd(n+1)} થી ${gd(n+sec.count)} : ${inst(sec)}`,marks:`[${gd(secMarks(sec))}]`};
  const slots=(p.slots&&p.slots[si])||[];if(!slots.length)B.push([head]);
  slots.forEach((s,i)=>{n++;const blk=[];if(i===0)blk.push(head);
   blk.push({t:'q',no:gd(n)+'.',q:get(s.q),txt:s.t,marks:`[${gd(sec.marks)}]`,ans:p.ans,edit:edit?`${si}:${i}:0`:''});
   if(sec.internal){blk.push({t:'or'});blk.push({t:'q',no:'',q:get(s.alt),txt:s.at,marks:`[${gd(sec.marks)}]`,ans:p.ans,edit:edit?`${si}:${i}:1`:''})}
   B.push(blk)})});
 B.push([{t:'end'}]);
 return {blocks:B,fs:p.fs||sc.fs,name:`${p.title||'પ્રશ્નપત્ર'} - ${sb.name}`}}
function collDoc(c){
 const sb=subj(c.sub),L=collList(c),B=[];
 const secTxt=c.secs.length&&c.secs.length<S.sections.length?c.secs.map(s=>'વિભાગ '+s).join(', '):'બધા વિભાગ';
 const chTxt=c.chs.length===chs(c.sub).length?'સંપૂર્ણ અભ્યાસક્રમ':c.chs.map(x=>chName(x,true)).join(', ');
 B.push([{t:'head',title:c.title||'પ્રશ્નસંગ્રહ',r1:[`ધોરણ : ${gd(sb.std)}`,`વિષય : ${sb.name}`,`કુલ પ્રશ્નો : ${gd(L.length)}`],r2:[secTxt,chTxt,c.ans?'ઉત્તર સાથે':'માધ્યમ : ગુજરાતી'],stu:false,roll:false}]);
 let n=0,last=null;
 L.forEach(q=>{const g=c.group==='sec'?`વિભાગ – ${q.sec} (${gd(q.marks)} ગુણના પ્રશ્નો)`:chName(q.ch);const blk=[];
  if(g!==last){blk.push({t:'grp',text:g});last=g}
  n++;blk.push({t:'q',no:gd(n)+'.',q,txt:null,marks:`[${gd(q.marks)}]`,ans:c.ans,edit:''});B.push(blk)});
 if(!L.length)B.push([{t:'grp',text:'પસંદ કરેલી શરતો મુજબ કોઈ પ્રશ્ન નથી.'}]);
 B.push([{t:'end'}]);
 return {blocks:B,fs:c.fs||S.school.fs,name:`${c.title||'પ્રશ્નસંગ્રહ'} - ${sb.name}`}}
function collList(c){
 const order=new Map(chs(c.sub).map((x,i)=>[x.id,i]));
 return S.questions.filter(q=>q.sub===c.sub&&c.chs.includes(q.ch)&&(!c.secs.length||c.secs.includes(q.sec))&&(!c.types.length||c.types.includes(q.type))&&(!c.diff||q.diff===c.diff))
  .sort((a,b)=>c.group==='sec'?(a.sec.localeCompare(b.sec)||order.get(a.ch)-order.get(b.ch)):(order.get(a.ch)-order.get(b.ch)||a.sec.localeCompare(b.sec)||a.marks-b.marks))}
const docImgs=d=>d.blocks.flat().filter(it=>it.t==='q'&&it.q&&it.q.img).map(it=>it.q.img);

/* html rendering of items */
function qBody(q,txt,edit){
 let h=`<div class="tx"${edit?` contenteditable="true" spellcheck="false" data-edit="${edit}"`:''}>${esc(txt??q.text)}</div>`;
 if(q.type==='tf')h+=`<div class="ptf">( ખરું કે ખોટું તે જણાવો. )</div>`;
 if(q.type==='mcq'&&q.opts){const sh=q.opts.every(o=>String(o).length<=14);h+=`<div class="popts ${sh?'':'two'}">${q.opts.map((o,i)=>`<span>(${'ABCD'[i]}) ${esc(o)}</span>`).join('')}</div>`}
 if(q.type==='match'&&q.pa){const n=Math.max(q.pa.length,(q.pb||[]).length);let r='';for(let i=0;i<n;i++)r+=`<tr><td>${q.pa[i]?`(${gd(i+1)}) ${esc(q.pa[i])}`:''}</td><td>${q.pb&&q.pb[i]?`(${'ABCDEF'[i]}) ${esc(q.pb[i])}`:''}</td></tr>`;h+=`<table class="pmt"><tr><th>વિભાગ – અ</th><th>વિભાગ – બ</th></tr>${r}</table>`}
 const bx=imgBox(q);if(bx)h+=`<img class="pimg" src="${esc(imgSrc(q.img))}" width="${bx.w}" height="${bx.h}" style="width:${bx.w}px;height:${bx.h}px" alt="">`;
 return h}
function itemHTML(it){
 const sc=S.school;
 switch(it.t){
  case 'head':return `<div class="ph">${sc.logo?`<img class="plogo" src="${esc(sc.logo)}" alt="">`:''}<div class="pn">${esc(sc.name||'શાળાનું નામ')}</div><div class="pa">${esc(sc.addr)}</div><div class="pt">${esc(it.title)}</div><table class="pmt2"><tr>${it.r1.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>${it.r2?`<tr>${it.r2.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`:''}</table>${it.stu||it.roll?`<div class="pst">${it.stu?'વિદ્યાર્થીનું નામ :<span class="ln"></span>':''}${it.roll?'રોલ નંબર :<span class="ln s"></span>':''}</div>`:''}</div>`;
  case 'inst':return `<div class="pin"><b>સામાન્ય સૂચનાઓ :</b><ol>${it.list.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`;
  case 'sec':return `<div class="ps"><div class="sh">${esc(it.title)}</div><div class="si"><span>${esc(it.inst)}</span><span>${esc(it.marks)}</span></div></div>`;
  case 'grp':return `<div class="ps"><div class="si" style="border-bottom-width:1.5px"><span>${esc(it.text)}</span></div></div>`;
  case 'or':return `<div class="or">અથવા</div>`;
  case 'end':return `<div class="pend">* * *</div>`;
  case 'q':{if(!it.q)return `<div class="pq miss"><span class="no">${it.no}</span><div class="tx">( આ સ્થાન માટે પ્રશ્ન પસંદ કરવાનો બાકી છે )</div><span class="pmk">${it.marks}</span></div>`;
   const a=it.ans&&ansOf(it.q)?`<div class="pans">ઉત્તર : ${esc(ansOf(it.q))}</div>`:'';
   return `<div class="pq"><span class="no">${it.no}</span><div>${qBody(it.q,it.txt,it.edit)}${a}</div><span class="pmk">${it.marks}</span></div>`}}
 return ''}
function paginate(doc){
 const m=$('#measure'),fs='fs-'+(doc.fs||'m');m.className='ppr '+fs;
 const bh=doc.blocks.map(b=>`<div class="blk">${b.map(itemHTML).join('')}</div>`);m.innerHTML=bh.join('');
 const hs=[...m.children].map(e=>e.getBoundingClientRect().height);m.innerHTML='';
 const H=1005,pages=[[]];let h=0;
 bh.forEach((b,i)=>{if(h+hs[i]>H&&pages[pages.length-1].length){pages.push([]);h=0}pages[pages.length-1].push(b);h+=hs[i]});
 return pages.map((pg,i)=>`<div class="sheet ppr ${fs}">${pg.join('')}<div class="pfoot">પાનું ${gd(i+1)} / ${gd(pages.length)}</div></div>`)}
const roP=new ResizeObserver(es=>es.forEach(e=>fit(e.target)));
function fit(el){const f=el.querySelector('.pgw');if(!f)return;const w=+getComputedStyle(f).getPropertyValue('--w')||794;const z=Math.min(1,(el.clientWidth-2)/w);el.style.setProperty('--z',z>0?z:1)}
async function showPages(el,doc){if(!el)return;await ensureImgs(docImgs(doc));if(!el.isConnected)return;el.innerHTML=paginate(doc).map(s=>`<div class="pgw" style="--w:794;--h:1123">${s}</div>`).join('');fit(el);roP.observe(el)}

/* ================= print / PDF / Word ================= */
let EXD=null,EXO={layout:'a4',duplex:false};try{Object.assign(EXO,JSON.parse(ls.get('qpg-exo')||'{}'))}catch(e){}
function physSheets(cells,o){
 let s;if(o.layout==='2up')s=cells.map(c=>({o:'l',cells:[c,c]}));
 else if(o.layout==='2pg'){s=[];for(let i=0;i<cells.length;i+=2)s.push({o:'l',cells:[cells[i],i+1<cells.length?cells[i+1]:null]})}
 else s=cells.map(c=>({o:'p',cells:[c]}));
 if(o.duplex&&s.length%2)s.push({o:s[0].o,cells:s[0].o==='l'?[null,null]:[null]});
 return s}
const physHTML=sh=>sh.o==='p'?`<div class="phys p">${sh.cells[0]||''}</div>`:`<div class="phys l">${sh.cells.map(c=>`<div class="half">${c||''}</div>`).join('')}</div>`;
async function openExport(doc){EXD=doc;await ensureImgs(docImgs(doc));exportModal()}
function exportModal(){
 const pages=paginate(EXD),sh=physSheets(pages,EXO),land=sh[0].o==='l',paper=EXO.duplex?Math.ceil(sh.length/2):sh.length;
 const L=[['a4','A4 સામાન્ય','એક પાનું = એક A4 (ઊભું)'],['2up','એક A4 માં બે નકલ','A5 કદ · નાની કસોટી માટે — કાપીને બે વિદ્યાર્થીને'],['2pg','એક A4 માં બે પાનાં','A5 કદ · પાનાં બાજુ-બાજુમાં, કાગળ બચે']];
 const hint=EXO.duplex?(land?'પ્રિન્ટ વિન્ડોમાં "Two-sided / બંને બાજુ" અને "Flip on short edge" પસંદ કરો.':'પ્રિન્ટ વિન્ડોમાં "Two-sided / બંને બાજુ" (Flip on long edge) પસંદ કરો.'):(land?'પ્રિન્ટ વિન્ડોમાં કાગળ A4 અને દિશા આડી (Landscape) રહેશે.':'પ્રિન્ટ વિન્ડોમાં કાગળ A4 પસંદ કરો અને Margins "None" / "Default" રાખો.');
 modal(dlg('છાપો / ડાઉનલોડ કરો',`<div class="exl">${L.map(([v,t,d])=>`<button class="opt ${EXO.layout===v?'on':''}" data-act="exLay" data-v="${v}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>
 <div class="row between">${sw(EXO.duplex,'exDup','આગળ-પાછળ (બંને બાજુ) પ્રિન્ટ')}<span class="chip pr">${pages.length} પાનાં → ${paper} કાગળ${EXO.layout==='2up'?' (દરેક કાગળમાં 2 નકલ)':''}</span></div>
 <div class="note i">${ic('info')}<span>${hint}${EXO.layout==='2up'&&EXO.duplex&&pages.length===2?' આ રીતે એક કાગળ કાપવાથી બે પૂરાં પ્રશ્નપત્રો મળશે.':''}</span></div>
 <div class="exprev"><div class="pages" id="exPrev">${sh.map(s=>`<div class="pgw" style="--w:${s.o==='l'?1123:794};--h:${s.o==='l'?794:1123}">${physHTML(s)}</div>`).join('')}</div></div>`,
 `<span class="small muted" style="margin-inline-end:auto">Word ફાઇલ હંમેશા A4 ઊભામાં બને છે, જેમાં ફેરફાર કરી શકાય.</span><button class="btn" data-act="exWord">${ic('file-text')}Word (.docx)</button><button class="btn" data-act="exPdf">${ic('download')}PDF ડાઉનલોડ</button><button class="btn p" data-act="exPrint">${ic('printer')}પ્રિન્ટ</button>`,'wide'));
 const el=$('#exPrev');fit(el);roP.observe(el)}
function fileName(n){return String(n).replace(/[^\p{L}\p{M}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,80)||'પ્રશ્નપત્ર'}
function saveBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
const loaded={};function lib(src){return loaded[src]||(loaded[src]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>{delete loaded[src];rej(new Error('lib'))};document.head.appendChild(s)}))}
function doPrint(){
 const sh=physSheets(paginate(EXD),EXO),land=sh[0].o==='l';
 $('#pageSize').textContent=`@page{size:A4 ${land?'landscape':'portrait'};margin:0}`;
 $('#printArea').innerHTML=sh.map(physHTML).join('');
 setTimeout(()=>{try{window.print()}catch(e){toast('આ બ્રાઉઝરમાં પ્રિન્ટ શક્ય નથી — PDF ડાઉનલોડ કરો.')}},80)}
async function doPDF(){
 try{
  toast('PDF તૈયાર થાય છે…',8000);
  await Promise.all([lib('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'),lib('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')]);
  const pages=paginate(EXD),area=$('#pdfArea');area.innerHTML=pages.map(p=>`<div class="pdfpg">${p}</div>`).join('');
  await Promise.all([...area.querySelectorAll('img')].map(im=>im.decode?im.decode().catch(()=>{}):null));
  const imgs=[];
  for(let i=0;i<pages.length;i++){toast(`PDF તૈયાર થાય છે… પાનું ${i+1} / ${pages.length}`,8000);const c=await html2canvas(area.children[i],{scale:2,backgroundColor:'#ffffff',logging:false,useCORS:true});imgs.push(c.toDataURL('image/jpeg',.9))}
  area.innerHTML='';
  const sh=physSheets(imgs,EXO),land=sh[0].o==='l',pdf=new window.jspdf.jsPDF({orientation:land?'l':'p',unit:'mm',format:'a4',compress:true});
  sh.forEach((s,k)=>{if(k)pdf.addPage('a4',land?'l':'p');
   if(s.o==='p'){if(s.cells[0])pdf.addImage(s.cells[0],'JPEG',0,0,210,297,undefined,'FAST')}
   else{s.cells.forEach((c,j)=>{if(c)pdf.addImage(c,'JPEG',j*148.5,0,148.5,210,undefined,'FAST')});if(s.cells[0]||s.cells[1]){pdf.setLineDashPattern([1.2,1.6],0);pdf.setDrawColor(170);pdf.line(148.5,4,148.5,206)}}});
  pdf.save(fileName(EXD.name)+'.pdf');toast('PDF ડાઉનલોડ થઈ.')
 }catch(e){$('#pdfArea').innerHTML='';toast('PDF બનાવવામાં ભૂલ આવી. ફરી પ્રયાસ કરો.')}}
function b64bytes(d){const b=atob(d.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
async function doWord(){
 try{
  toast('Word ફાઇલ તૈયાર થાય છે…',8000);
  await lib('https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.iife.js');await ensureImgs(docImgs(EXD));
  const D=window.docx,F=S.school.wordFont||'Shruti',font={ascii:F,hAnsi:F,cs:F,eastAsia:F},base={s:20,m:22,l:24}[EXD.fs||'m']||22;
  const NB={style:D.BorderStyle.NONE,size:0,color:'FFFFFF'},noB={top:NB,bottom:NB,left:NB,right:NB,insideHorizontal:NB,insideVertical:NB};
  const W=10206,run=(text,o={})=>new D.TextRun(Object.assign({text:String(text),font,size:o.size||base},o.b?{bold:true}:{},o.i?{italics:true}:{},o.color?{color:o.color}:{}));
  const P=(kids,o={})=>new D.Paragraph(Object.assign({children:Array.isArray(kids)?kids:[kids],spacing:{after:o.after??60,before:o.before??0}},o.center?{alignment:D.AlignmentType.CENTER}:{},o.right?{alignment:D.AlignmentType.RIGHT}:{},o.tabs?{tabStops:o.tabs}:{},o.border?{border:{bottom:{style:D.BorderStyle.SINGLE,size:o.border,color:'333333',space:2}}}:{},o.indent?{indent:o.indent}:{}));
  const cell=(kids,w,o={})=>new D.TableCell({children:kids,width:{size:w,type:D.WidthType.DXA},margins:{top:30,bottom:30,left:60,right:60},borders:o.borders||undefined});
  const out=[],sc=S.school;
  const content=it=>{const q=it.q,cw=W-1300,k=[P(run(it.txt??q.text),{after:40})];
   if(q.type==='tf')k.push(P(run('( ખરું કે ખોટું તે જણાવો. )',{size:base-2}),{after:40}));
   if(q.type==='mcq'&&q.opts){const sh=q.opts.every(o=>String(o).length<=14),o=q.opts.map((x,i)=>`(${'ABCD'[i]}) ${x}`);
    if(sh)k.push(P(o.flatMap((x,i)=>i?[run('\t'+x)]:[run(x)]),{tabs:[1,2,3].map(j=>({type:D.TabStopType.LEFT,position:Math.round(cw*j/4)})),after:40}));
    else for(let i=0;i<o.length;i+=2)k.push(P([run(o[i]),...(o[i+1]?[run('\t'+o[i+1])]:[])],{tabs:[{type:D.TabStopType.LEFT,position:Math.round(cw/2)}],after:20}))}
   if(q.type==='match'&&q.pa){const n=Math.max(q.pa.length,(q.pb||[]).length),rows=[new D.TableRow({children:[cell([P(run('વિભાગ – અ',{b:1}))],cw/2),cell([P(run('વિભાગ – બ',{b:1}))],cw/2)]})];
    for(let i=0;i<n;i++)rows.push(new D.TableRow({children:[cell([P(run(q.pa[i]?`(${gd(i+1)}) ${q.pa[i]}`:''))],cw/2),cell([P(run(q.pb&&q.pb[i]?`(${'ABCDEF'[i]}) ${q.pb[i]}`:''))],cw/2)]}));
    k.push(new D.Table({rows,width:{size:Math.round(cw*.92),type:D.WidthType.DXA}}))}
   const bx=imgBox(q),src=imgSrc(q.img);if(bx&&src)k.push(new D.Paragraph({children:[new D.ImageRun({data:b64bytes(src),transformation:{width:bx.w,height:bx.h}})],spacing:{after:40}}));
   if(it.ans&&ansOf(q))k.push(P(run('ઉત્તર : '+ansOf(q),{i:1,color:'1D4FA8',size:base-2})));
   return k};
  EXD.blocks.flat().forEach(it=>{
   if(it.t==='head'){
    if(sc.logo)out.push(new D.Paragraph({alignment:D.AlignmentType.CENTER,children:[new D.ImageRun({data:b64bytes(sc.logo),transformation:{width:56,height:56}})]}));
    out.push(P(run(sc.name||'',{b:1,size:base+10}),{center:1,after:0}),P(run(sc.addr||'',{size:base-3}),{center:1,after:20}),P(run(it.title,{b:1,size:base+4}),{center:1,after:80}));
    const row=r=>new D.TableRow({children:r.map(c=>cell([P(run(c,{size:base-1}),{after:0})],Math.floor(W/3)))});
    out.push(new D.Table({rows:[row(it.r1),...(it.r2?[row(it.r2)]:[])],width:{size:W,type:D.WidthType.DXA}}));
    if(it.stu||it.roll)out.push(P([...(it.stu?[run('વિદ્યાર્થીનું નામ : '+'_'.repeat(42)+'   ')]:[]),...(it.roll?[run('રોલ નંબર : '+'_'.repeat(12))]:[])],{before:140,after:60}));
    out.push(P(run(''),{border:12,after:60}))}
   else if(it.t==='inst'){out.push(P(run('સામાન્ય સૂચનાઓ :',{b:1}),{after:20}));it.list.forEach((x,i)=>out.push(P(run(`${gd(i+1)}. ${x}`,{size:base-1}),{indent:{left:360,hanging:280},after:10})))}
   else if(it.t==='sec')out.push(P(run(it.title,{b:1,size:base+2}),{center:1,before:160,after:20}),P([run(it.inst,{b:1}),run('\t'+it.marks,{b:1})],{tabs:[{type:D.TabStopType.RIGHT,position:W}],border:6,after:60}));
   else if(it.t==='grp')out.push(P(run(it.text,{b:1}),{border:8,before:160,after:60}));
   else if(it.t==='or')out.push(P(run('અથવા',{b:1}),{center:1,after:20}));
   else if(it.t==='end')out.push(P(run('* * *'),{center:1,before:200}));
   else if(it.t==='q'){
    const kids=it.q?content(it):[P(run('( આ સ્થાન માટે પ્રશ્ન પસંદ કરવાનો બાકી છે )',{i:1,color:'B3262E'}))];
    out.push(new D.Table({borders:noB,width:{size:W,type:D.WidthType.DXA},columnWidths:[650,W-1300,650],rows:[new D.TableRow({cantSplit:false,children:[cell([P(run(it.no,{b:1}))],650,{borders:noB}),cell(kids,W-1300,{borders:noB}),cell([P(run(it.marks,{b:1}),{right:1})],650,{borders:noB})]})]}))}});
  const doc=new D.Document({creator:'પ્રશ્નપત્ર જનરેટર',title:EXD.name,styles:{default:{document:{run:{font,size:base}}}},
   sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:800,right:850,bottom:800,left:850}}},
    footers:{default:new D.Footer({children:[new D.Paragraph({alignment:D.AlignmentType.CENTER,children:[new D.TextRun({font,size:18,children:['પાનું ',D.PageNumber.CURRENT,' / ',D.PageNumber.TOTAL_PAGES]})]})]})},children:out}]});
  saveBlob(await D.Packer.toBlob(doc),fileName(EXD.name)+'.docx');toast('Word ફાઇલ ડાઉનલોડ થઈ.')
 }catch(e){console.error(e);toast('Word ફાઇલ બનાવવામાં ભૂલ આવી.')}}

/* ================= navigation & shell ================= */
const NAV=[['મુખ્ય',[['home','layout-dashboard','મુખ્ય ડેશબોર્ડ'],['create','file-plus-2','પ્રશ્નપત્ર બનાવો'],['papers','files','તૈયાર કરેલ પ્રશ્નપત્રો']]],
 ['પ્રશ્નો',[['bank','library','પ્રશ્ન બેંક'],['add-question','square-plus','પ્રશ્ન ઉમેરો'],['collection','printer','પ્રશ્નસંગ્રહ પ્રિન્ટ']]],
 ['વ્યવસ્થાપન',[['subjects','book-open','વિષય વ્યવસ્થાપન'],['chapters','list-ordered','પ્રકરણ વ્યવસ્થાપન'],['sections','layers','વિભાગ વ્યવસ્થાપન'],['patterns','table-properties','પ્રશ્નપત્ર પેટર્ન વ્યવસ્થાપન']]],
 ['શાળા',[['school','settings','શાળા સેટિંગ્સ']]]];
const ADMIN_R=new Set(['subjects','chapters','sections','patterns','school']);
const navItems=()=>NAV.map(([g,it])=>[g,it.filter(([r])=>isAdmin()||!ADMIN_R.has(r))]).filter(([,it])=>it.length);
function shell(){
 $('#side').innerHTML=`<div class="brand"><div class="logo">પ્ર</div><div><b>પ્રશ્નપત્ર જનરેટર</b><small>${esc(S.school.name||'ગુજરાતી માધ્યમ · GSEB')}</small></div></div>${navItems().map(([g,items])=>`<div class="ng">${g}</div>`+items.map(([r,i,l])=>`<button class="nv" data-act="nav" data-r="${r}">${ic(i)}${l}</button>`).join('')).join('')}<div class="sidefoot">${esc(ME.name)} · ${isAdmin()?'સંચાલક':'શિક્ષક'}</div>`;
 $('#bnav').innerHTML=[['home','layout-dashboard','ડેશબોર્ડ'],['bank','library','પ્રશ્ન બેંક'],['create','plus','બનાવો'],['papers','files','પ્રશ્નપત્રો'],['more','ellipsis','વધુ']].map(([r,i,l])=>r==='create'?`<button class="bn" data-act="nav" data-r="create"><span class="fab">${ic(i)}</span>${l}</button>`:`<button class="bn" data-act="${r==='more'?'more':'nav'}" data-r="${r}">${ic(i)}${l}</button>`).join('');
 $('#um').innerHTML=`<span class="av">${esc((ME.name||'?').trim().charAt(0))}</span><b>${esc(ME.name)}</b>`;icons()}
const VIEWS={home:[vHome,'મુખ્ય ડેશબોર્ડ'],create:[vCreate,'પ્રશ્નપત્ર બનાવો'],papers:[vPapers,'તૈયાર કરેલ પ્રશ્નપત્રો'],bank:[vBank,'પ્રશ્ન બેંક'],'add-question':[vAdd,'પ્રશ્ન ઉમેરો'],collection:[vColl,'પ્રશ્નસંગ્રહ પ્રિન્ટ'],subjects:[vSubjects,'ધોરણ અને વિષય વ્યવસ્થાપન'],chapters:[vChapters,'પ્રકરણ વ્યવસ્થાપન'],sections:[vSections,'વિભાગ વ્યવસ્થાપન'],patterns:[vPatterns,'પ્રશ્નપત્ર પેટર્ન વ્યવસ્થાપન'],school:[vSchool,'શાળા સેટિંગ્સ']};
const route=()=>{const r=location.hash.slice(1);return VIEWS[r]&&(isAdmin()||!ADMIN_R.has(r))?r:'home'};
let cur='',post=null;
function render(keep){
 if(!S)return;const r=route(),m=$('#main'),st=m.scrollTop;if(r!==cur)keep=false;cur=r;post=null;
 $('#ttl').textContent=r==='add-question'&&F&&F.id?'પ્રશ્ન સુધારો':VIEWS[r][1];
 m.innerHTML=`<div class="wrap">${VIEWS[r][0]()}</div>`;
 document.querySelectorAll('[data-act=nav]').forEach(b=>b.classList.toggle('on',b.dataset.r===r));
 if(post)post();icons();m.scrollTop=keep?st:0}
const rr=()=>render(true);
function go(r){if(location.hash.slice(1)===r)render();else location.hash=r}
window.addEventListener('hashchange',()=>render());

/* ui bits */
let tt;function toast(m,ms){const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),ms||3200)}
function modal(h){const o=$('#ov');o.innerHTML=h;o.classList.add('on');icons()}
function closeM(){const o=$('#ov');o.classList.remove('on');o.innerHTML='';VP=null}
const dlg=(title,body,foot,cls='')=>`<div class="dlg ${cls}" role="dialog" aria-modal="true"><div class="dh"><h3>${title}</h3><button class="ib" data-act="close" aria-label="બંધ કરો">${ic('x')}</button></div><div class="db">${body}</div>${foot?`<div class="df">${foot}</div>`:''}</div>`;
let CF=null;function confirmBox(msg,fn,yes='કાઢી નાખો'){CF=fn;modal(dlg('ખાતરી કરો',`<p style="margin:0">${msg}</p>`,`<button class="btn" data-act="close">રદ કરો</button><button class="btn p" data-act="cfYes">${yes}</button>`,'sm'))}
const seg=(act,val,list,extra='')=>`<div class="seg">${list.map(([v,l])=>`<button class="${String(v)===String(val)?'on':''}" data-act="${act}" data-v="${v}" ${extra}>${l}</button>`).join('')}</div>`;
const sw=(on,act,label,extra='')=>`<button class="swb ${on?'on':''}" data-act="${act}" ${extra} role="switch" aria-checked="${!!on}"><span class="kn"></span><span>${label}</span></button>`;
const opts=(list,val,all)=>(all?`<option value="">${all}</option>`:'')+list.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(val)?'selected':''}>${esc(l)}</option>`).join('');
const diffChip=d=>`<span class="chip d-${d}">${DIFF[d]||d}</span>`;
function applySettings(){document.documentElement.style.setProperty('--pf',`'${S.school.font}',serif`)}

/* ================= auth screens ================= */
function authScreen(kind,msg){
 const a=$('#auth');a.hidden=false;$('#app').hidden=true;
 const head=`<div class="logo">પ્ર</div><h1>પ્રશ્નપત્ર જનરેટર</h1>`;
 let h='';
 if(kind==='loading')h=`<div class="authc">${head}<p>લોડ થઈ રહ્યું છે…</p></div>`;
 else if(kind==='error'||kind==='noapi')h=`<div class="authc">${head}<div class="err">${esc(msg||ERR.no_api)}</div><button class="btn p" data-act="retry">ફરી પ્રયાસ કરો</button></div>`;
 else if(kind==='login')h=`<form class="authc" data-form="login">${head}<p>${esc(msg?'':'તમારા વપરાશકર્તા નામ અને પાસવર્ડથી પ્રવેશ કરો.')}</p>${msg?`<div class="err">${esc(msg)}</div>`:''}
  <label class="f">વપરાશકર્તા નામ<input type="text" name="u" autocomplete="username" autocapitalize="off" spellcheck="false" required></label>
  <label class="f">પાસવર્ડ<input type="password" name="p" autocomplete="current-password" required style="width:100%;min-height:44px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);font-size:16px"></label>
  <button class="btn p" type="submit">${ic('log-in')}પ્રવેશ કરો</button><p class="small">પાસવર્ડ ભૂલી ગયા હો તો શાળાના સંચાલકને પાસવર્ડ બદલવા કહો.</p></form>`;
 else if(kind==='setup')h=`<form class="authc w" data-form="setup">${head}<p>પ્રથમ વખતની ગોઠવણ — શાળાની માહિતી અને સંચાલક (Admin) ખાતું બનાવો.</p>${msg?`<div class="err">${esc(msg)}</div>`:''}
  <label class="f">શાળાનું નામ<input type="text" name="sn" required placeholder="દા.ત. શ્રી ... માધ્યમિક શાળા"></label><label class="f">સરનામું<input type="text" name="sa" placeholder="ગામ, તાલુકો, જિલ્લો"></label>
  <div class="grid g2" style="gap:10px"><label class="f">સંચાલકનું નામ<input type="text" name="an" required placeholder="દા.ત. આચાર્યશ્રી"></label><label class="f">વપરાશકર્તા નામ (અંગ્રેજીમાં)<input type="text" name="au" required autocapitalize="off" placeholder="admin" pattern="[a-zA-Z0-9._\\-]{3,30}"></label></div>
  <div class="grid g2" style="gap:10px"><label class="f">પાસવર્ડ (6+ અક્ષર)<input type="password" name="ap" required minlength="6" autocomplete="new-password" style="width:100%;min-height:44px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);font-size:16px"></label><label class="f">પાસવર્ડ ફરીથી<input type="password" name="ap2" required minlength="6" autocomplete="new-password" style="width:100%;min-height:44px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);font-size:16px"></label></div>
  <p class="small">ધોરણ 10 ના વિષયો, પ્રકરણો અને નમૂનાની પેટર્ન આપમેળે ઉમેરાશે. પછીથી બધું બદલી શકાશે.</p><button class="btn p" type="submit">${ic('check')}ગોઠવણ પૂર્ણ કરો</button></form>`;
 a.innerHTML=h;icons();const f=a.querySelector('input');if(f)f.focus()}
async function boot(){
 authScreen('loading');if(!API)return authScreen('noapi');
 try{if(TOKEN){try{await loadAll();return startApp()}catch(e){if(e.code!=='auth')throw e;TOKEN='';ls.del('qpg-token')}}
  const i=await call('init');authScreen(i.setup?'login':'setup')}
 catch(e){authScreen('error',emsg(e))}}
async function loadAll(){
 const b=await call('bootstrap'),c=b.config||{},d=defaultSeed();
 ME=b.me;
 S={school:Object.assign(defSchool(),c.school||{}),stds:c.stds||d.stds,sections:c.sections||d.sections,qtypes:c.qtypes||d.qtypes,exams:c.exams||d.exams,
  subjects:b.subjects||[],chapters:{},patterns:b.patterns||[],questions:b.questions||[],papers:(b.papers||[]).sort((x,y)=>String(y.updated||y.created).localeCompare(String(x.updated||x.created))),users:b.users||[],allSubjects:b.allSubjects||[],backup:b.backup||null};
 S.subjects.forEach(s=>{s.chapters=s.chapters||[];S.chapters[s.id]=s.chapters});
 if(!S.subjects.find(s=>s.id===CS))CS=(S.subjects[0]||{}).id;if(!S.subjects.find(s=>s.id===PS.sub))PS.sub=(S.subjects[0]||{}).id;
 const as=activeStds();if(as.length&&!as.includes(SS))SS=as[0]}
function startApp(){$('#auth').hidden=true;$('#app').hidden=false;W=newW();F=null;applySettings();shell();cur='';render();synInd()}
function authLost(){TOKEN='';ls.del('qpg-token');SQ.length=0;S=null;closeM();authScreen('login',ERR.auth)}
document.addEventListener('submit',async e=>{
 const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();const v=n=>(f.elements[n]&&f.elements[n].value||'').trim(),btn=f.querySelector('[type=submit]');btn.disabled=true;
 try{
  if(f.dataset.form==='login'){const r=await call('login',{username:v('u').toLowerCase(),password:f.elements.p.value});TOKEN=r.token;ls.set('qpg-token',TOKEN);await loadAll();startApp()}
  else{if(f.elements.ap.value!==f.elements.ap2.value){btn.disabled=false;return authScreen('setup','બંને પાસવર્ડ એકસરખા નથી.')}
   const seed=defaultSeed();seed.school=Object.assign(defSchool(),{name:v('sn'),addr:v('sa')});
   const r=await call('setupAdmin',{admin:{name:v('an'),username:v('au').toLowerCase(),password:f.elements.ap.value},seed});TOKEN=r.token;ls.set('qpg-token',TOKEN);await loadAll();startApp();toast('ગોઠવણ પૂર્ણ. હવે શિક્ષકો ઉમેરો અને પ્રશ્નો દાખલ કરો.')}
 }catch(err){btn.disabled=false;authScreen(f.dataset.form,emsg(err))}});

/* ================= dashboard ================= */
let W=null,F=null,VP=null,PK=null,WQ=null;
let BF={q:'',sub:'',ch:'',sec:'',type:'',marks:'',diff:'',view:'list'};
let SS=10,CS=null,PS={sub:null,pid:null},ST='info',PF={q:'',sub:''},CO=null;
function vHome(){
 const sb=S.subjects,chn=sb.reduce((a,s)=>a+chs(s.id).length,0),mx=Math.max(1,...sb.map(s=>qOf(s.id).length));
 const st=[['layers','કુલ ધોરણો',S.stds.filter(x=>x.on).length,'સક્રિય · ધોરણ 1 થી 12 ઉમેરી શકાય'],['book-open',isAdmin()?'કુલ વિષયો':'મારા વિષયો',sb.length,isAdmin()?'બધાં ધોરણ':'મને સોંપેલા'],['list-ordered','કુલ પ્રકરણો',chn,'વિષયો મળીને'],['library','પ્રશ્ન બેંકમાં કુલ પ્રશ્નો',S.questions.length,'બધા પ્રકારના'],['files','તૈયાર કરેલ પ્રશ્નપત્રો',S.papers.length,'સાચવેલાં']];
 return `
 <div class="hero"><div class="t"><span class="pill">${ic('graduation-cap')}${esc(S.school.name||'ગુજરાતી માધ્યમ શાળા')}</span><h2>નમસ્તે, ${esc(ME.name)}</h2>
 <p>ધોરણ, વિષય અને પ્રકરણ પસંદ કરો — પ્રશ્ન બેંકમાંથી પેટર્ન મુજબ પ્રશ્નો આપમેળે ગોઠવાશે. પછી સુધારો, અને A4 / બે નકલ / આગળ-પાછળ પ્રિન્ટ, PDF કે Word માં મેળવો.</p>
 <div class="row"><button class="btn a" data-act="newPaper">${ic('file-plus-2')}પ્રશ્નપત્ર બનાવો</button><button class="btn ghost" data-act="nav" data-r="add-question">${ic('square-plus')}પ્રશ્ન ઉમેરો</button></div></div>
 <div class="pic" aria-hidden="true"><div class="mini2"></div><div class="mini"><div class="c">${esc(S.school.name||'શાળાનું નામ')}</div><div style="text-align:center">એકમ કસોટી</div><div class="l"></div><div class="s">વિભાગ – A</div>${'<div class="q"><b>૧.</b><div class="l"></div><b>[૧]</b></div>'.repeat(4)}<div class="s">વિભાગ – B</div>${'<div class="q"><b>૫.</b><div class="l"></div><b>[૨]</b></div>'.repeat(3)}</div></div></div>
 ${!S.subjects.length?`<div class="note">${ic('triangle-alert')}<span>${isAdmin()?'હજુ કોઈ વિષય નથી. "વિષય વ્યવસ્થાપન" માંથી વિષય ઉમેરો.':'તમને હજુ કોઈ વિષય સોંપાયો નથી. શાળાના સંચાલકને વિષય સોંપવા કહો.'}</span></div>`:''}
 ${isAdmin()&&!S.questions.length&&S.subjects.some(s=>s.id==='sci')?`<div class="note i">${ic('info')}<span>પ્રશ્ન બેંક ખાલી છે. ઍપ અજમાવવા વિજ્ઞાન અને ગણિતના નમૂનાના પ્રશ્નો ઉમેરી શકો છો (પછીથી કાઢી શકાય).</span><span class="sp"></span><button class="btn s" data-act="addSamples">નમૂનાના પ્રશ્નો ઉમેરો</button></div>`:''}
 <div class="stats">${st.map(([i,l,v,s])=>`<div class="stat">${ic(i)}<b>${v}</b><span>${l}</span><small>${s}</small></div>`).join('')}</div>
 <div class="grid g2">
  <div class="card"><div class="row between"><h2>વિષય મુજબ પ્રશ્નો</h2><button class="btn s g" data-act="nav" data-r="bank">પ્રશ્ન બેંક ${ic('chevron-right')}</button></div>
  <div class="bars">${sb.map(s=>{const n=qOf(s.id).length;return `<div class="br"><span>${esc(s.name)}${activeStds().length>1?` <small class="muted">(ધો. ${s.std})</small>`:''}</span><div class="bar"><i style="width:${n/mx*100}%"></i></div><b>${n}</b></div>`}).join('')||'<p class="muted">કોઈ વિષય નથી.</p>'}</div></div>
  <div class="card"><div class="row between"><h2>તાજેતરનાં પ્રશ્નપત્રો</h2><button class="btn s g" data-act="nav" data-r="papers">બધાં જુઓ ${ic('chevron-right')}</button></div>
  ${S.papers.length?S.papers.slice(0,4).map(p=>`<div class="rp">${ic('file-text')}<div><b>${esc(p.title)}</b><small>${esc(subj(p.sub).name)} · ${fdate(p.date)} · ${patTotal(p.pat)} ગુણ${p.byName?' · '+esc(p.byName):''}</small></div><button class="btn s" data-act="viewPaper" data-id="${p.id}">${ic('eye')}જુઓ</button></div>`).join(''):`<div class="empty">હજુ કોઈ પ્રશ્નપત્ર સાચવ્યું નથી.</div>`}</div>
 </div>
 <div class="qa">${[['library','પ્રશ્ન બેંક','bank'],['square-plus','નવો પ્રશ્ન ઉમેરો','add-question'],['printer','પ્રશ્નસંગ્રહ પ્રિન્ટ','collection'],...(isAdmin()?[['settings','શાળા સેટિંગ્સ','school']]:[['files','પ્રશ્નપત્રો','papers']])].map(([i,l,r])=>`<button class="qab" data-act="nav" data-r="${r}">${ic(i)}<b>${l}</b></button>`).join('')}</div>`}

/* ================= wizard ================= */
const WSTEPS=['ધોરણ','વિષય','પરીક્ષાનો પ્રકાર','પ્રકરણો','પેટર્ન','પ્રશ્નો ગોઠવો','પૂર્વાવલોકન'];
const okStep=k=>k===1?!!W.std:k===2?!!W.sub:k===3?!!W.exam:k===4?W.chs.length>0:k===5?!!getPat():true;
const WMSG={2:'પહેલાં વિષય પસંદ કરો.',3:'પરીક્ષાનો પ્રકાર પસંદ કરો.',4:'ઓછામાં ઓછું એક પ્રકરણ પસંદ કરો.',5:'પ્રશ્નપત્રની પેટર્ન પસંદ કરો.'};
function maxStep(){let k=1;while(k<7&&okStep(k))k++;return k}
function vCreate(){
 if(!S.subjects.length)return `<div class="card empty">${ic('book-open')}<p>${isAdmin()?'પહેલાં વિષય ઉમેરો.':'તમને હજુ કોઈ વિષય સોંપાયો નથી.'}</p></div>`;
 const s=W.step,mx=maxStep();
 const bar=`<div class="steps">${WSTEPS.map((n,i)=>`<button class="stp ${i+1===s?'on':''} ${i+1<s?'done':''}" data-act="toStep" data-s="${i+1}" ${i+1>mx?'disabled':''}><b>${i+1<s?ic('check'):i+1}</b><span>${n}</span></button>`).join('')}</div>`;
 const body=[0,st1,st2,st3,st4,st5,st6,st7][s]();
 const nextL=s===6?'પૂર્વાવલોકન જુઓ':s===7?(W.editing?'ફેરફાર સાચવો':'પ્રશ્નપત્ર સાચવો'):'આગળ';
 return `${W.editing?`<div class="note i">${ic('pencil')}<span>સાચવેલું પ્રશ્નપત્ર સુધારી રહ્યા છો : <b>${esc(W.title)}</b></span><span class="sp"></span><button class="btn s" data-act="newPaper">નવું શરૂ કરો</button></div>`:''}${bar}${body}
 <div class="wbar"><button class="btn" data-act="wBack" ${s===1?'disabled':''}>${ic('chevron-left')}પાછળ</button><span class="muted small hide-m">પગલું ${s} / 7 · ${WSTEPS[s-1]}</span><button class="btn ${s===7?'a':'p'}" data-act="wNext">${s===7?ic('save'):''}${nextL}${s<7?ic('chevron-right'):''}</button></div>`}
const wh=(t,sub)=>`<div><h2 class="wh">${t}</h2><p class="wsub">${sub}</p></div>`;
function st1(){return wh('ધોરણ પસંદ કરો','સક્રિય ધોરણો નીચે દેખાય છે.')+`<div class="og">${S.stds.map(x=>{const n=subsOf(x.n).length,on=x.on&&n;return `<button class="opt ${W.std===x.n?'on':''}" data-act="wStd" data-n="${x.n}" ${on?'':'disabled'}><b>ધોરણ ${x.n}</b><small>${on?`${n} વિષયો`:x.on?'કોઈ વિષય નથી':'હજુ ઉમેર્યું નથી'}</small></button>`}).join('')}</div>`}
function st2(){const L=subsOf(W.std);return wh('વિષય પસંદ કરો',`ધોરણ ${W.std} માટે ઉપલબ્ધ વિષયો`)+(L.length?`<div class="og">${L.map(x=>`<button class="opt ${W.sub===x.id?'on':''}" data-act="wSub" data-id="${x.id}"><b>${esc(x.name)}</b><small>${chs(x.id).length} પ્રકરણો · ${qOf(x.id).length} પ્રશ્નો</small><div class="chips">${pats(x.id).length?`<span class="chip okc">${pats(x.id).length} પેટર્ન તૈયાર</span>`:'<span class="chip wn">પેટર્ન બાકી</span>'}</div></button>`).join('')}</div>`:'<p class="muted">આ ધોરણમાં કોઈ વિષય નથી.</p>')}
function st3(){const kl={unit:'શાળા સ્તરની ટૂંકી કસોટી',sem:'શાળા સ્તરની સત્રાંત પરીક્ષા',board:'બોર્ડ પેટર્ન મુજબની પરીક્ષા'};
 return wh('પરીક્ષાનો પ્રકાર પસંદ કરો','પ્રકાર મુજબ યોગ્ય પેટર્ન આપમેળે સૂચવાશે.')+`<div class="og">${S.exams.map(e=>`<button class="opt ${W.exam===e.name?'on':''}" data-act="wExam" data-v="${esc(e.name)}"><b>${esc(e.name)}</b><small>${kl[e.kind]||''}</small></button>`).join('')}</div>
 <div class="card grid g2"><label class="f">પરીક્ષાનું નામ (પ્રશ્નપત્રમાં છપાશે)<input type="text" value="${esc(W.title)}" data-in="w" data-k="title" placeholder="દા.ત. એકમ કસોટી – 3"></label><label class="f">પરીક્ષાની તારીખ<input type="date" value="${W.date}" data-ch="w" data-k="date"></label></div>`}
function st4(){const L=chs(W.sub);
 return wh('પ્રકરણો પસંદ કરો',`${esc(subj(W.sub).name)} · ${L.length} પ્રકરણો`)+`<div class="row between">${seg('wChMode',W.chMode,[['single','એક પ્રકરણ'],['multi','એકથી વધુ પ્રકરણ'],['all','સંપૂર્ણ અભ્યાસક્રમ']])}<div class="row"><span class="chip pr">${W.chs.length} પસંદ કર્યાં</span>${W.chMode!=='single'?`<button class="btn s" data-act="wChAll">બધાં</button><button class="btn s g" data-act="wChNone">એકેય નહીં</button>`:''}</div></div>
 <div class="chl">${L.map((c,i)=>{const on=W.chs.includes(c.id),n=S.questions.filter(q=>q.ch===c.id).length;return `<button class="chk ${on?'on':''}" data-act="wCh" data-id="${c.id}"><span class="box">${on?ic('check'):''}</span><span class="n">${i+1}. ${esc(c.name)}</span><small>${n} પ્રશ્ન</small></button>`}).join('')||'<p class="muted">આ વિષયમાં પ્રકરણ નથી.</p>'}</div>`}
function st5(){const L=pats(W.sub),cp=W.pid;
 const card=p=>`<button class="opt ${cp===p.id?'on':''}" data-act="wPat" data-id="${p.id}"><b>${esc(p.name)}</b><small>${TAG[p.tag]||''}</small><div class="chips"><span class="chip">${patTotal(p)} ગુણ</span><span class="chip">${esc(p.time)}</span><span class="chip">${p.secs.length} વિભાગ</span><span class="chip">${p.secs.reduce((a,s)=>a+s.count,0)} પ્રશ્ન</span></div></button>`;
 const B=L.filter(p=>p.tag==='board'),Sc=L.filter(p=>p.tag!=='board');
 let cus='';
 if(W.pid==='custom'&&W.custom){const c=W.custom;cus=`<div class="card"><div class="row between"><h2 style="margin:0">કસ્ટમ પેટર્ન ગોઠવો</h2><span class="mk">કુલ ${patTotal(c)} ગુણ</span></div>
  <div class="scrollx"><table><thead><tr><th>વિભાગ</th><th>પ્રશ્નદીઠ ગુણ</th><th>કુલ પ્રશ્નો</th><th>ઉત્તર આપવાના</th><th>ગુણ</th><th></th></tr></thead><tbody>${c.secs.map((s,i)=>`<tr><td><b>${esc(s.sec)}</b></td><td><input type="number" min="1" max="10" value="${s.marks}" data-ch="cus" data-si="${i}" data-k="marks" style="width:90px"></td><td><input type="number" min="0" max="60" value="${s.count}" data-ch="cus" data-si="${i}" data-k="count" style="width:90px"></td><td><input type="number" min="0" max="60" value="${s.attempt}" data-ch="cus" data-si="${i}" data-k="attempt" style="width:90px"></td><td>${secMarks(s)}</td><td><button class="ib d" data-act="cusDel" data-si="${i}" aria-label="કાઢો">${ic('trash-2')}</button></td></tr>`).join('')}</tbody></table></div>
  <div class="row" style="margin-top:10px"><button class="btn s" data-act="cusAdd">${ic('plus')}વિભાગ ઉમેરો</button><label class="f" style="flex:1;min-width:180px">સમય<input type="text" value="${esc(c.time)}" data-in="cusT"></label></div></div>`}
 return wh('પ્રશ્નપત્રની પેટર્ન પસંદ કરો',`${esc(subj(W.sub).name)} માટે ગોઠવેલી પેટર્ન.`)+`
 <h2 class="h2" style="margin-bottom:6px">સત્તાવાર GSEB પેટર્ન</h2>${B.length?`<div class="og">${B.map(card).join('')}</div>`:`<div class="note">${ic('triangle-alert')}<span>આ વિષય માટે બોર્ડ પેટર્ન હજુ ગોઠવાઈ નથી.</span><span class="sp"></span>${isAdmin()?`<button class="btn s" data-act="goPatterns" data-sub="${W.sub}">પેટર્ન ઉમેરો</button>`:''}</div>`}
 <h2 class="h2" style="margin:12px 0 6px">શાળા પરીક્ષા પેટર્ન</h2>${Sc.length?`<div class="og">${Sc.map(card).join('')}</div>`:`<p class="muted">આ વિષય માટે શાળા પેટર્ન ઉમેરી નથી.</p>`}
 <h2 class="h2" style="margin:12px 0 6px">કસ્ટમ પેટર્ન</h2><div class="og"><button class="opt ${cp==='custom'?'on':''}" data-act="wCustom"><b>મારી પોતાની પેટર્ન</b><small>વિભાગ, પ્રશ્નો અને ગુણ જાતે નક્કી કરો</small></button></div>${cus}`}
function slotRow(s,si,i,num,alt){
 const id=alt?s.alt:s.q,q=qq(id),txt=alt?s.at:s.t,a=`data-si="${si}" data-i="${i}" data-alt="${alt?1:0}"`,L=W.slots[si].length;
 return `<div class="slot ${q?'':'empty'} ${alt?'alt':''}"><span class="sn">${alt?'અથવા':num}</span>
 <div class="st"><div class="stx">${q?esc(txt??q.text):'પસંદ કરેલાં પ્રકરણોમાં આ વિભાગ માટે યોગ્ય પ્રશ્ન મળ્યો નથી.'}</div>${q?`<div class="chips"><span class="chip">${chName(q.ch,true)}</span><span class="chip">${esc(tname(q.type))}</span>${diffChip(q.diff)}${txt?'<span class="chip pr">લખાણ સુધાર્યું</span>':''}${XQ[q.id]&&!S.questions.find(x=>x.id===q.id)?'<span class="chip">ફક્ત આ પ્રશ્નપત્રમાં</span>':''}${+q.marks!==+W.pat.secs[si].marks?`<span class="chip wn">ગુણ પેટર્ન મુજબ ${W.pat.secs[si].marks}</span>`:''}</div>`:''}</div>
 <div class="sa"><button class="ib" data-act="swap" ${a} title="બીજો પ્રશ્ન મૂકો" aria-label="બદલો">${ic('refresh-cw')}</button><button class="ib" data-act="pickQ" ${a} title="બેંકમાંથી જાતે પસંદ કરો" aria-label="પસંદ કરો">${ic('list-checks')}</button><button class="ib" data-act="writeQ" ${a} title="પોતાનો નવો પ્રશ્ન લખો" aria-label="નવો લખો">${ic('pen-line')}</button>${alt?'':`<button class="ib" data-act="mv" data-d="-1" ${a} ${i===0?'disabled':''} title="ઉપર ખસેડો" aria-label="ઉપર">${ic('arrow-up')}</button><button class="ib" data-act="mv" data-d="1" ${a} ${i===L-1?'disabled':''} title="નીચે ખસેડો" aria-label="નીચે">${ic('arrow-down')}</button>`}${q?`<button class="ib d" data-act="clr" ${a} title="ખાલી કરો" aria-label="ખાલી કરો">${ic('x')}</button>`:''}</div></div>`}
function st6(){
 const p=W.pat,ms=missing(W);let n=0;
 return wh('પ્રશ્નો ગોઠવો','પેટર્ન મુજબ પ્રશ્નો આપમેળે પસંદ થયા છે. કોઈ પણ પ્રશ્ન બદલો, જાતે પસંદ કરો, ક્રમ બદલો અથવા પોતાનો પ્રશ્ન ઉમેરો.')+`
 <div class="card"><div class="row between"><div class="row"><span class="f" style="display:inline">મુશ્કેલી સ્તર</span>${seg('wMix',W.mix,[['bal','સંતુલિત'],['e','સરળ'],['m','મધ્યમ'],['h','અઘરું']])}</div>
 ${sw(W.avoid,'wAvoid','અગાઉનાં પ્રશ્નપત્રોના પ્રશ્નો ટાળો')}<button class="btn" data-act="regen">${ic('shuffle')}ફરીથી આપમેળે પસંદ કરો</button></div>
 <div class="row" style="margin-top:12px"><span class="chip pr">${esc(p.name)}</span><span class="chip">કુલ ${patTotal(p)} ગુણ</span><span class="chip">${esc(p.time)}</span>${ms?`<span class="chip bd">${ms} સ્થાન ખાલી</span>`:'<span class="chip okc">બધા પ્રશ્નો ગોઠવાયા</span>'}</div>
 ${ms?`<div class="note" style="margin-top:12px">${ic('triangle-alert')}<span>પસંદ કરેલાં પ્રકરણોમાં પ્રશ્ન બેંકમાં પૂરતા પ્રશ્નો નથી. ખાલી સ્થાને પોતાનો પ્રશ્ન લખો, બીજાં પ્રકરણો ઉમેરો અથવા પ્રશ્ન બેંકમાં પ્રશ્નો ઉમેરો.</span></div>`:''}</div>
 ${p.secs.map((sec,si)=>`<div class="card secc"><div class="row sech"><h2>વિભાગ ${esc(sec.sec)}</h2><span class="chip">${sec.count} પ્રશ્ન × ${sec.marks} ગુણ</span><span class="chip">${sec.attempt<sec.count?`${sec.count} માંથી ${sec.attempt} ના ઉત્તર`:'બધા ફરજિયાત'}</span>${sec.internal?'<span class="chip pr">આંતરિક વિકલ્પ (અથવા)</span>':''}<span class="sp"></span><span class="mk">${secMarks(sec)} ગુણ</span></div>
 <p class="small muted" style="margin:0 0 4px">${esc(inst(sec))}</p>
 ${W.slots[si].map((s,i)=>{n++;return slotRow(s,si,i,n,false)+(sec.internal?slotRow(s,si,i,n,true):'')}).join('')||'<p class="muted">આ વિભાગમાં પ્રશ્નો નથી.</p>'}</div>`).join('')}`}
const paperOfW=()=>({title:W.title,std:W.std,sub:W.sub,date:W.date,pat:W.pat,slots:W.slots,ans:W.ans,fs:W.fs});
function st7(){
 post=()=>showPages($('#pages'),paperDoc(paperOfW(),true));
 return `<div class="prev"><div class="pside"><div class="card fstack"><h2 style="margin:0">પ્રશ્નપત્રની વિગતો</h2>
  <label class="f">પરીક્ષાનું નામ<input type="text" value="${esc(W.title)}" data-ch="w" data-k="title"></label>
  <div class="grid g2" style="gap:10px"><label class="f">તારીખ<input type="date" value="${W.date}" data-ch="w" data-k="date"></label><label class="f">સમય<input type="text" value="${esc(W.pat.time)}" data-ch="wt"></label></div>
  <div class="tot"><span class="muted">કુલ ગુણ</span><b>${patTotal(W.pat)}</b><span class="muted small">· ${W.pat.secs.reduce((a,s)=>a+s.count,0)} પ્રશ્નો</span></div>
  <div class="f">અક્ષરનું કદ</div>${seg('wFs',W.fs,[['s','નાનું'],['m','સામાન્ય'],['l','મોટું']])}
  ${sw(W.ans,'wAns','ઉત્તર સાથે (શિક્ષક નકલ)')}
  <div class="note i">${ic('info')}<span>પ્રશ્નના લખાણ પર ક્લિક કરીને સીધો ફેરફાર કરી શકો છો. ફેરફાર ફક્ત આ પ્રશ્નપત્રમાં થશે.</span></div>
  <button class="btn" data-act="exportW">${ic('printer')}પ્રિન્ટ / PDF / Word</button>
  <button class="btn a" data-act="savePaper">${ic('save')}${W.editing?'ફેરફાર સાચવો':'પ્રશ્નપત્ર સાચવો'}</button></div></div>
  <div id="pages" class="pages"></div></div>`}

/* ================= question bank ================= */
function bankFiltered(){const t=BF.q.trim().toLowerCase();return S.questions.filter(q=>(!BF.sub||q.sub===BF.sub)&&(!BF.ch||q.ch===BF.ch)&&(!BF.sec||q.sec===BF.sec)&&(!BF.type||q.type===BF.type)&&(!BF.marks||+q.marks===+BF.marks)&&(!BF.diff||q.diff===BF.diff)&&(!t||String(q.text).toLowerCase().includes(t)))}
function qCard(q){
 return `<div class="qi"><div><div class="chips"><span class="chip pr">${esc(subj(q.sub).name)}</span><span class="chip">${esc(chName(q.ch))}</span><span class="chip">વિભાગ ${esc(q.sec)}</span><span class="chip">${esc(tname(q.type))}</span>${diffChip(q.diff)}${q.img?`<span class="chip">${ic('image')}આકૃતિ</span>`:''}</div>
 <div class="tx">${esc(q.text)}</div>${q.type==='mcq'&&q.opts?`<div class="qo">${q.opts.map((o,i)=>`<span class="${i===q.ok?'y':''}">(${'ABCD'[i]}) ${esc(o)}</span>`).join('')}</div>`:''}${q.type==='match'&&q.pa?`<div class="qans">${q.pa.map(esc).join(', ')} ↔ ${(q.pb||[]).map(esc).join(', ')}</div>`:''}
 ${q.ans&&q.type!=='mcq'?`<div class="qans">ઉત્તર : ${esc(q.ans)}</div>`:''}${q.by?`<div class="qans small">ઉમેરનાર : ${esc(q.by)}</div>`:''}</div>
 <div class="qr"><span class="mk">${q.marks} ગુણ</span><div class="act"><button class="ib" data-act="editQ" data-id="${q.id}" title="સુધારો" aria-label="સુધારો">${ic('pencil')}</button><button class="ib" data-act="dupQ" data-id="${q.id}" title="નકલ" aria-label="નકલ">${ic('copy')}</button><button class="ib d" data-act="delQ" data-id="${q.id}" title="કાઢી નાખો" aria-label="કાઢી નાખો">${ic('trash-2')}</button></div></div></div>`}
const BANK_PAGE=60;let bankN=BANK_PAGE;
function bankList(){
 const L=bankFiltered(),el=$('#blist');if(!el)return;
 let h=`<div class="row between"><span class="muted">${L.length} પ્રશ્નો મળ્યા${BF.sub?` · ${esc(subj(BF.sub).name)}`:''}</span>${L.length?`<button class="btn s" data-act="bankToColl">${ic('printer')}આ પ્રશ્નો પ્રિન્ટ કરો</button>`:''}</div>`;
 if(!L.length)h+=`<div class="card empty">${ic('search-x')}<p>આ શરતો મુજબ કોઈ પ્રશ્ન મળ્યો નથી.</p><button class="btn" data-act="bfReset">ફિલ્ટર દૂર કરો</button></div>`;
 else if(BF.view==='list')h+=`<div class="ql">${L.slice(0,bankN).map(qCard).join('')}</div>${L.length>bankN?`<button class="btn" data-act="bankMore" style="justify-self:center;margin-top:10px">વધુ ${Math.min(BANK_PAGE,L.length-bankN)} બતાવો (કુલ ${L.length})</button>`:''}`;
 else{const g={};L.forEach(q=>(g[q.ch]=g[q.ch]||[]).push(q));
  h+=Object.keys(g).sort((a,b)=>{const A=chIdx(a),B=chIdx(b);return A[0]===B[0]?A[1]-B[1]:String(A[0]).localeCompare(String(B[0]))}).map((k,ix)=>`<details class="chg" ${ix<1?'open':''}><summary>${ic('chevron-right')}<span class="sp">${esc(subj(g[k][0].sub).name)} · ${esc(chName(k))}</span><span class="chip">${g[k].length} પ્રશ્નો</span></summary><div class="ql">${g[k].map(qCard).join('')}</div></details>`).join('')}
 el.innerHTML=h;icons()}
function vBank(){
 post=bankList;const cl=BF.sub?chs(BF.sub).map((c,i)=>[c.id,`${i+1}. ${c.name}`]):[];
 return `<div class="row"><div class="searchb">${ic('search')}<input type="search" placeholder="પ્રશ્નનું લખાણ શોધો…" value="${esc(BF.q)}" data-in="bfq" aria-label="શોધો"></div>
 ${seg('bfView',BF.view,[['list','યાદી'],['ch','પ્રકરણ મુજબ']])}<button class="btn p" data-act="nav" data-r="add-question">${ic('plus')}નવો પ્રશ્ન</button></div>
 <div class="card filters">
  <label class="f">વિષય<select data-ch="bf" data-k="sub">${opts(S.subjects.map(s=>[s.id,s.name+(activeStds().length>1?` (ધો. ${s.std})`:'')]),BF.sub,'બધા વિષય')}</select></label>
  <label class="f">પ્રકરણ<select data-ch="bf" data-k="ch" ${BF.sub?'':'disabled'}>${opts(cl,BF.ch,BF.sub?'બધાં પ્રકરણ':'પહેલાં વિષય')}</select></label>
  <label class="f">વિભાગ<select data-ch="bf" data-k="sec">${opts(S.sections.map(s=>[s.id,s.name]),BF.sec,'બધા વિભાગ')}</select></label>
  <label class="f">પ્રશ્નનો પ્રકાર<select data-ch="bf" data-k="type">${opts(S.qtypes.map(t=>[t.id,t.name]),BF.type,'બધા પ્રકાર')}</select></label>
  <label class="f">ગુણ<select data-ch="bf" data-k="marks">${opts([1,2,3,4,5].map(m=>[m,m+' ગુણ']),BF.marks,'બધા ગુણ')}</select></label>
  <label class="f">મુશ્કેલી<select data-ch="bf" data-k="diff">${opts(Object.entries(DIFF),BF.diff,'બધાં સ્તર')}</select></label>
  <label class="f">&nbsp;<button class="btn" data-act="bfReset">ફિલ્ટર દૂર કરો</button></label>
 </div><div id="blist"></div>`}

/* ================= add / edit question ================= */
function blankQ(base){const s=(base&&base.sub)||BF.sub||(S.subjects[0]||{}).id;return {id:null,std:subj(s).std,sub:s,ch:(base&&base.ch)||(chs(s)[0]||{}).id,sec:(base&&base.sec)||'A',type:(base&&base.type)||'mcq',marks:(base&&base.marks)||1,diff:'m',text:'',ans:'',medium:'ગુજરાતી',img:null,iw:0,ih:0,opts:['','','',''],ok:0,pa:['',''],pb:['','','']}}
function fprev(){const el=$('#fprev');if(!el)return;const q=clone(F);if(q.type==='mcq')q.opts=(q.opts||[]).map((o,i)=>o||`વિકલ્પ ${i+1}`);el.innerHTML=itemHTML({t:'q',no:gd(1)+'.',q,txt:F.text||'પ્રશ્નનું લખાણ અહીં દેખાશે…',marks:`[${gd(F.marks)}]`,ans:true,edit:''})}
function vAdd(){
 if(!S.subjects.length)return `<div class="card empty"><p>${isAdmin()?'પહેલાં વિષય ઉમેરો.':'તમને હજુ કોઈ વિષય સોંપાયો નથી.'}</p></div>`;
 if(!F)F=blankQ();post=()=>{fprev();if(imgId(F.img)&&!(imgId(F.img) in IMG))ensureImgs([F.img]).then(()=>{if(cur==='add-question')rr()})};const f=F;
 let ta='';
 if(f.type==='mcq')ta=`<div class="f">વિકલ્પો <span class="small">(સાચા જવાબ પર ગોળ દબાવો)</span></div>${f.opts.map((o,i)=>`<div class="mcqr"><button class="rad ${f.ok===i?'on':''}" data-act="fOk" data-i="${i}" aria-label="સાચો જવાબ ${'ABCD'[i]}"></button><b>(${'ABCD'[i]})</b><input type="text" value="${esc(o)}" data-in="fOpt" data-i="${i}" placeholder="વિકલ્પ ${'ABCD'[i]}"></div>`).join('')}`;
 else if(f.type==='tf')ta=`<div class="f">સાચો જવાબ</div>${seg('fTf',f.ans,[['ખરું','ખરું'],['ખોટું','ખોટું']])}`;
 else if(f.type==='match')ta=`<div class="grid g2"><div class="fstack"><div class="f">વિભાગ – અ</div>${f.pa.map((o,i)=>`<input type="text" value="${esc(o)}" data-in="fPa" data-i="${i}" placeholder="(${i+1})">`).join('')}<button class="btn s" data-act="fAddA">${ic('plus')}હરોળ</button></div><div class="fstack"><div class="f">વિભાગ – બ</div>${f.pb.map((o,i)=>`<input type="text" value="${esc(o)}" data-in="fPb" data-i="${i}" placeholder="(${'ABCDEF'[i]})">`).join('')}<button class="btn s" data-act="fAddB">${ic('plus')}હરોળ</button></div></div>`;
 else if(f.type==='fill')ta=`<div class="note i">${ic('info')}<span>ખાલી જગ્યા માટે લખાણમાં ________ (અંડરસ્કોર) લખો.</span></div>`;
 const stdL=[...new Set(S.subjects.map(s=>+s.std))].sort((a,b)=>a-b);
 return `<div class="form"><div class="fstack">
  <div class="card fstack"><div class="f">પ્રશ્નનો પ્રકાર</div><div class="row">${S.qtypes.map(t=>`<button class="tg ${f.type===t.id?'on':''}" data-act="fType" data-v="${t.id}">${esc(t.name)}</button>`).join('')}</div>
  <label class="f">પ્રશ્નનું લખાણ<textarea data-in="f" data-k="text" placeholder="અહીં પ્રશ્ન લખો…">${esc(f.text)}</textarea></label>${ta}
  ${f.type!=='mcq'&&f.type!=='tf'?`<label class="f">પ્રશ્નનો જવાબ (વૈકલ્પિક)<textarea data-in="f" data-k="ans" style="min-height:70px" placeholder="શિક્ષક નકલ / ઉત્તરવહી માટે">${esc(f.ans)}</textarea></label>`:''}
  <div class="f">ચિત્ર અથવા આકૃતિ (વૈકલ્પિક)</div><label class="upl">${f.img&&imgSrc(f.img)?`<img src="${esc(imgSrc(f.img))}" alt="પસંદ કરેલી આકૃતિ">`:ic('image-plus')}<span>${f.img?'બીજી આકૃતિ પસંદ કરવા દબાવો':'આકૃતિ ઉમેરવા અહીં દબાવો — ફોનમાં કેમેરાથી ફોટો પણ લઈ શકાય'}</span><input type="file" accept="image/*" data-ch="fImg"></label>${f.img?`<button class="btn s d" data-act="fImgX">${ic('trash-2')}આકૃતિ દૂર કરો</button>`:''}</div>
 </div><div class="fstack">
  <div class="card fstack"><h2 style="margin:0">વર્ગીકરણ</h2>
   <label class="f">ધોરણ<select data-ch="f" data-k="std">${opts(stdL.map(n=>[n,'ધોરણ '+n]),f.std)}</select></label>
   <label class="f">વિષય<select data-ch="f" data-k="sub">${opts(subsOf(f.std).map(s=>[s.id,s.name]),f.sub)}</select></label>
   <label class="f">પ્રકરણ<select data-ch="f" data-k="ch">${opts(chs(f.sub).map((c,i)=>[c.id,`${i+1}. ${c.name}`]),f.ch)}</select></label>
   <div class="grid g2" style="gap:10px"><label class="f">પ્રશ્નનો વિભાગ<select data-ch="f" data-k="sec">${opts(S.sections.map(s=>[s.id,s.name]),f.sec)}</select></label><label class="f">પ્રશ્નના ગુણ<input type="number" min="1" max="20" value="${f.marks}" data-ch="f" data-k="marks"></label></div>
   <label class="f">પ્રશ્નનું માધ્યમ<select data-ch="f" data-k="medium">${opts([['ગુજરાતી','ગુજરાતી'],['અંગ્રેજી','અંગ્રેજી']],f.medium)}</select></label>
   <div class="f">મુશ્કેલી સ્તર</div>${seg('fDiff',f.diff,Object.entries(DIFF))}</div>
  <div class="card"><h2>પ્રશ્નપત્રમાં આ રીતે દેખાશે</h2><div class="fprev ppr fs-m" id="fprev"></div></div>
 </div></div>
 <div class="wbar"><button class="btn" data-act="fCancel">રદ કરો</button><div class="row">${f.id?'':`<button class="btn" data-act="fSave" data-more="1">સાચવો અને નવો ઉમેરો</button>`}<button class="btn p" data-act="fSave">${ic('save')}${f.id?'ફેરફાર સાચવો':'પ્રશ્ન સાચવો'}</button></div></div>`}

/* ================= question collection print ================= */
function vColl(){
 if(!S.subjects.length)return `<div class="card empty"><p>કોઈ વિષય નથી.</p></div>`;
 if(!CO||!S.subjects.find(s=>s.id===CO.sub)){const s=S.subjects[0].id;CO={sub:s,chs:chs(s).map(c=>c.id),secs:[],types:[],diff:'',ans:false,group:'ch',title:'પ્રશ્નસંગ્રહ',fs:S.school.fs}}
 const L=collList(CO);
 post=()=>showPages($('#cpages'),collDoc(CO));
 return `<div class="coll"><div class="pside"><div class="card fstack"><h2 style="margin:0">કયા પ્રશ્નો છાપવા છે?</h2>
  <label class="f">શીર્ષક<input type="text" value="${esc(CO.title)}" data-ch="co" data-k="title"></label>
  <label class="f">વિષય<select data-ch="co" data-k="sub">${opts(S.subjects.map(s=>[s.id,s.name+(activeStds().length>1?` (ધો. ${s.std})`:'')]),CO.sub)}</select></label>
  <div class="row between"><span class="f">પ્રકરણો (${CO.chs.length}/${chs(CO.sub).length})</span><span class="row"><button class="btn s" data-act="coChAll">બધાં</button><button class="btn s g" data-act="coChNone">એકેય નહીં</button></span></div>
  <div class="row" style="gap:6px">${chs(CO.sub).map((c,i)=>`<button class="tg ${CO.chs.includes(c.id)?'on':''}" data-act="coCh" data-v="${c.id}" title="${esc(c.name)}">${i+1}</button>`).join('')}</div>
  <div class="f">વિભાગ <span class="small">(કોઈ પસંદ ન કરો તો બધા)</span></div><div class="row" style="gap:6px">${S.sections.map(s=>`<button class="tg ${CO.secs.includes(s.id)?'on':''}" data-act="coSec" data-v="${s.id}">${esc(s.name)}</button>`).join('')}</div>
  <div class="f">પ્રશ્નનો પ્રકાર <span class="small">(કોઈ પસંદ ન કરો તો બધા)</span></div><div class="row" style="gap:6px">${S.qtypes.map(t=>`<button class="tg ${CO.types.includes(t.id)?'on':''}" data-act="coType" data-v="${t.id}">${esc(t.name)}</button>`).join('')}</div>
  <label class="f">મુશ્કેલી<select data-ch="co" data-k="diff">${opts(Object.entries(DIFF),CO.diff,'બધાં સ્તર')}</select></label>
  <div class="f">ગોઠવણ</div>${seg('coGrp',CO.group,[['ch','પ્રકરણ મુજબ'],['sec','વિભાગ મુજબ']])}
  <div class="f">અક્ષરનું કદ</div>${seg('coFs',CO.fs,[['s','નાનું'],['m','સામાન્ય'],['l','મોટું']])}
  ${sw(CO.ans,'coAns','ઉત્તર સાથે છાપો')}
  <div class="tot"><b>${L.length}</b><span class="muted">પ્રશ્નો પસંદ થયા</span></div>
  <button class="btn p" data-act="exportColl" ${L.length?'':'disabled'}>${ic('printer')}પ્રિન્ટ / PDF / Word</button></div></div>
  <div id="cpages" class="pages"></div></div>`}

/* ================= subjects ================= */
function vSubjects(){
 const st=S.stds[SS-1],L=subsOf(SS);
 const list=S.stds.map(s=>`<button class="stdrow ${s.n===SS?'on':''}" data-act="selStd" data-n="${s.n}"><span><b>ધોરણ ${s.n}</b><br><small>${s.on?subsOf(s.n).length+' વિષયો':'હજુ ઉમેર્યું નથી'}</small></span>${s.on?'<span class="dt"></span>':''}</button>`).join('');
 const right=!st.on?`<div class="empty">${ic('graduation-cap')}<h2 class="h2" style="margin:10px 0 4px;color:var(--ink)">ધોરણ ${SS} હજુ સક્રિય નથી</h2><p>આ ધોરણ ઉમેર્યા પછી તેના વિષયો, પ્રકરણો અને પેટર્ન અલગથી ગોઠવી શકાશે.</p><button class="btn p" data-act="actStd">${ic('plus')}ધોરણ ${SS} ઉમેરો</button></div>`
 :`<div class="row between" style="margin-bottom:10px"><h2 style="margin:0">ધોરણ ${SS} ના વિષયો</h2><button class="btn p" data-act="subEdit">${ic('plus')}નવો વિષય</button></div>
 ${L.length?`<table class="stack"><thead><tr><th>વિષયનું નામ</th><th>વિષય કોડ</th><th>કુલ ગુણ</th><th>પરીક્ષાનો સમય</th><th>પ્રકરણો</th><th>પ્રશ્નો</th><th>પેટર્ન</th><th></th></tr></thead><tbody>${L.map(s=>`<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.code||'—')}</td><td>${s.marks}</td><td>${esc(s.time)}</td><td>${chs(s.id).length}</td><td>${qOf(s.id).length}</td><td>${pats(s.id).length?`<span class="chip okc">${pats(s.id).length} તૈયાર</span>`:'<span class="chip wn">બાકી</span>'}</td><td class="act"><button class="ib" data-act="subEdit" data-id="${s.id}" title="સુધારો" aria-label="સુધારો">${ic('pencil')}</button><button class="btn s" data-act="goCh" data-sub="${s.id}">પ્રકરણો</button><button class="btn s" data-act="goPatterns" data-sub="${s.id}">પેટર્ન</button><button class="ib d" data-act="subDel" data-id="${s.id}" title="કાઢી નાખો" aria-label="કાઢી નાખો">${ic('trash-2')}</button></td></tr>`).join('')}</tbody></table>`:`<div class="empty">હજુ કોઈ વિષય ઉમેર્યો નથી.</div>`}`;
 return `<div class="split"><div class="card"><h2>ધોરણો</h2><div class="stdl">${list}</div></div><div class="card">${right}</div></div>`}
let SUBT=[];
function subModal(id){const s=id?S.subjects.find(x=>x.id===id):{name:'',code:'',marks:80,time:'3 કલાક',types:['mcq','fill','tf','one','short','long']};SUBT=[...(s.types||[])];
 modal(dlg(id?'વિષય સુધારો':`ધોરણ ${SS} માં નવો વિષય`,`<label class="f">વિષયનું નામ<input type="text" id="sm-n" value="${esc(s.name)}" placeholder="દા.ત. કમ્પ્યુટર"></label>
 <div class="grid g3" style="gap:10px"><label class="f">વિષય કોડ (વૈકલ્પિક)<input type="text" id="sm-c" value="${esc(s.code)}"></label><label class="f">કુલ ગુણ<input type="number" id="sm-m" value="${s.marks}"></label><label class="f">પરીક્ષાનો સમય<input type="text" id="sm-t" value="${esc(s.time)}"></label></div>
 <div class="f">આ વિષયમાં વપરાતા પ્રશ્નોના પ્રકાર</div><div class="row" id="sm-types">${subTypes()}</div>`,
 `<button class="btn" data-act="close">રદ કરો</button><button class="btn p" data-act="subSave" data-id="${id||''}">${ic('save')}સાચવો</button>`))}
const subTypes=()=>S.qtypes.map(t=>`<button class="tg ${SUBT.includes(t.id)?'on':''}" data-act="subT" data-v="${t.id}">${esc(t.name)}</button>`).join('');

/* ================= chapters ================= */
function vChapters(){
 if(!S.subjects.length)return `<div class="card empty"><p>પહેલાં વિષય ઉમેરો.</p></div>`;
 if(!S.subjects.find(s=>s.id===CS))CS=S.subjects[0].id;
 const L=chs(CS);
 return `<div class="tabs">${S.subjects.map(s=>`<button class="tg ${s.id===CS?'on':''}" data-act="chSub" data-v="${s.id}">${esc(s.name)}${activeStds().length>1?` · ધો. ${s.std}`:''} · ${chs(s.id).length}</button>`).join('')}</div>
 <div class="card"><div class="row between" style="margin-bottom:8px"><h2 style="margin:0">${esc(subj(CS).name)} — ${L.length} પ્રકરણો</h2><span class="chip">ધોરણ ${subj(CS).std}</span></div>
 <div>${L.map((c,i)=>{const n=S.questions.filter(q=>q.ch===c.id).length;return `<div class="chr"><span class="badge">${i+1}</span><b style="font-weight:500">${esc(c.name)}</b><span class="chip ${n?'pr':''}">${n} પ્રશ્નો</span><div class="act"><button class="ib" data-act="chMv" data-i="${i}" data-d="-1" ${i===0?'disabled':''} aria-label="ઉપર">${ic('arrow-up')}</button><button class="ib" data-act="chMv" data-i="${i}" data-d="1" ${i===L.length-1?'disabled':''} aria-label="નીચે">${ic('arrow-down')}</button><button class="ib" data-act="chEdit" data-i="${i}" aria-label="સુધારો">${ic('pencil')}</button><button class="ib d" data-act="chDel" data-i="${i}" aria-label="કાઢી નાખો">${ic('trash-2')}</button></div></div>`}).join('')||'<div class="empty">હજુ કોઈ પ્રકરણ નથી.</div>'}</div>
 <div class="row" style="margin-top:14px"><input type="text" id="newch" placeholder="નવા પ્રકરણનું નામ લખો" style="flex:1;min-width:200px"><button class="btn p" data-act="chAdd">${ic('plus')}પ્રકરણ ઉમેરો</button></div></div>
 <p class="sample">પ્રકરણનો ક્રમ બદલવાથી પ્રશ્નો તેમના પ્રકરણ સાથે જ રહે છે.</p>`}

/* ================= sections, types, exams ================= */
function vSections(){
 return `<div class="grid g3">
 <div class="card fstack"><h2 style="margin:0">પ્રશ્નપત્રના વિભાગો</h2>${S.sections.map((s,i)=>`<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span class="badge">${esc(s.id)}</span><div class="fstack" style="flex:1;gap:6px"><input type="text" value="${esc(s.name)}" data-in="secN" data-i="${i}" data-k="name" aria-label="વિભાગનું નામ"><input type="text" value="${esc(s.desc)}" data-in="secN" data-i="${i}" data-k="desc" aria-label="વર્ણન"></div></div>`).join('')}
  <button class="btn" data-act="secAdd">${ic('plus')}વિભાગ ઉમેરો</button></div>
 <div class="card fstack"><h2 style="margin:0">પ્રશ્નોના પ્રકારો (શ્રેણીઓ)</h2>${S.qtypes.map((t,i)=>{const n=S.questions.filter(q=>q.type===t.id).length;return `<div class="row" style="flex-wrap:nowrap"><input type="text" value="${esc(t.name)}" data-in="qtN" data-i="${i}" aria-label="પ્રકારનું નામ"><span class="chip">${n}</span><button class="ib d" data-act="qtDel" data-i="${i}" ${n?'disabled title="આ પ્રકારના પ્રશ્નો છે"':''} aria-label="કાઢી નાખો">${ic('trash-2')}</button></div>`}).join('')}
  <div class="row" style="flex-wrap:nowrap"><input type="text" id="newqt" placeholder="નવો પ્રકાર"><button class="btn p" data-act="qtAdd" aria-label="ઉમેરો">${ic('plus')}</button></div></div>
 <div class="card fstack"><h2 style="margin:0">પરીક્ષાના પ્રકારો</h2>${S.exams.map((e,i)=>`<div class="fstack" style="gap:6px;padding-bottom:10px;border-bottom:1px solid var(--line)"><div class="row" style="flex-wrap:nowrap"><input type="text" value="${esc(e.name)}" data-in="exN" data-i="${i}" aria-label="પરીક્ષાનું નામ"><button class="ib d" data-act="exDel" data-i="${i}" aria-label="કાઢી નાખો">${ic('trash-2')}</button></div><select data-ch="exK" data-i="${i}" aria-label="સૂચિત પેટર્ન">${opts([['unit','સૂચિત : શાળા – એકમ'],['sem','સૂચિત : શાળા – સત્રાંત'],['board','સૂચિત : GSEB બોર્ડ']],e.kind)}</select></div>`).join('')}
  <div class="row" style="flex-wrap:nowrap"><input type="text" id="newex" placeholder="નવો પરીક્ષા પ્રકાર"><button class="btn p" data-act="exAdd" aria-label="ઉમેરો">${ic('plus')}</button></div></div>
 </div>`}

/* ================= patterns ================= */
const curPat=()=>S.patterns.find(x=>x.id===PS.pid);
function vPatterns(){
 if(!S.subjects.length)return `<div class="card empty"><p>પહેલાં વિષય ઉમેરો.</p></div>`;
 if(!S.subjects.find(s=>s.id===PS.sub))PS.sub=S.subjects[0].id;
 const L=pats(PS.sub);if(!L.find(p=>p.id===PS.pid))PS.pid=L[0]?L[0].id:null;const p=curPat();
 let h=`<div class="tabs">${S.subjects.map(s=>`<button class="tg ${s.id===PS.sub?'on':''}" data-act="psSub" data-v="${s.id}">${esc(s.name)}${activeStds().length>1?` · ધો. ${s.std}`:''} · ${pats(s.id).length}</button>`).join('')}</div>
 <div class="og">${L.map(x=>`<button class="opt ${x.id===PS.pid?'on':''}" data-act="psSel" data-id="${x.id}"><b>${esc(x.name)}</b><small>${TAG[x.tag]||''} · ${patTotal(x)} ગુણ · ${esc(x.time)}</small></button>`).join('')}<button class="opt" data-act="psNew" style="place-content:center;justify-items:center;border-style:dashed">${ic('plus')}<b>નવી પેટર્ન</b></button></div>`;
 const other=S.patterns.find(x=>x.tag==='board'&&x.sub!==PS.sub);
 if(!p)return h+`<div class="card empty">${ic('table-properties')}<h2 class="h2" style="margin:10px 0 4px;color:var(--ink)">${esc(subj(PS.sub).name)} માટે હજુ પેટર્ન ગોઠવાઈ નથી</h2><p>દરેક વિષયની પેટર્ન અલગ રીતે ગોઠવી શકાય છે.</p><div class="row" style="justify-content:center"><button class="btn p" data-act="psNew">${ic('plus')}નવી પેટર્ન બનાવો</button>${other?`<button class="btn" data-act="psCopy" data-id="${other.id}">${esc(subj(other.sub).name)} ની બોર્ડ પેટર્નની નકલ કરો</button>`:''}</div></div>`;
 const tot=patTotal(p),okT=tot===+p.marks;let n=0;
 h+=`${p.tag==='board'?`<div class="note">${ic('triangle-alert')}<span>બોર્ડ પેટર્ન ગુજરાત માધ્યમિક અને ઉચ્ચતર માધ્યમિક શિક્ષણ બોર્ડના વર્તમાન સત્તાવાર બ્લૂપ્રિન્ટ મુજબ રાખો. બોર્ડ ફેરફાર કરે ત્યારે અહીંથી જ અપડેટ કરો.</span></div>`:''}
 <div class="card"><div class="grid g3">
  <label class="f">પેટર્નનું નામ<input type="text" value="${esc(p.name)}" data-in="pm" data-k="name"></label>
  <label class="f">પેટર્નનો પ્રકાર<select data-ch="pm" data-k="tag">${opts([['board',TAG.board],['sem',TAG.sem],['unit',TAG.unit]],p.tag)}</select></label>
  <label class="f">વિષયના કુલ ગુણ<input type="number" value="${p.marks}" data-ch="pm" data-k="marks"></label>
  <label class="f">પરીક્ષાનો સમય<input type="text" value="${esc(p.time)}" data-in="pm" data-k="time"></label>
  <label class="f">છેલ્લે અપડેટ (મહિનો)<input type="month" value="${esc(p.upd)}" data-ch="pm" data-k="upd"></label>
  <label class="f">સંદર્ભ / પરિપત્ર નોંધ<input type="text" value="${esc(p.ref)}" data-in="pm" data-k="ref"></label></div></div>
 <div class="card"><h2>ગુણ ચકાસણી</h2><div class="sbar">${p.secs.map(s=>`<i style="flex:${Math.max(secMarks(s),1)}">${esc(s.sec)} · ${secMarks(s)}</i>`).join('')}</div>
  <div class="row" style="margin-top:12px"><span>વિભાગોનો સરવાળો : <b>${tot}</b> ગુણ</span><span class="muted">/ જાહેર કુલ ગુણ : <b>${p.marks}</b></span>${okT?`<span class="chip okc">${ic('circle-check')}બરાબર મેળ ખાય છે</span>`:`<span class="chip bd">${ic('triangle-alert')}${Math.abs(tot-p.marks)} ગુણનો તફાવત</span>`}<span class="sp"></span><span class="muted small">${p.secs.reduce((a,s)=>a+s.count,0)} પ્રશ્નો · ${p.secs.length} વિભાગ</span></div></div>
 ${p.secs.map((s,si)=>{const from=n+1;n+=s.count;return `<div class="card psec"><div class="row"><span class="badge">${esc(s.sec)}</span><b style="font:700 18px var(--h)">વિભાગ ${esc(s.sec)}</b><span class="chip">પ્રશ્ન ${from} – ${n}</span><span class="chip ${s.attempt<s.count?'wn':'okc'}">${s.attempt<s.count?`વૈકલ્પિક : ${s.count} માંથી ${s.attempt}`:'બધા ફરજિયાત'}</span><span class="mk">${secMarks(s)} ગુણ</span><span class="sp"></span>
  <button class="ib" data-act="psMv" data-si="${si}" data-d="-1" ${si===0?'disabled':''} aria-label="ઉપર">${ic('arrow-up')}</button><button class="ib" data-act="psMv" data-si="${si}" data-d="1" ${si===p.secs.length-1?'disabled':''} aria-label="નીચે">${ic('arrow-down')}</button><button class="ib d" data-act="psDel" data-si="${si}" aria-label="વિભાગ કાઢો">${ic('trash-2')}</button></div>
  <div class="pgrid"><label class="f">વિભાગ<select data-ch="psec" data-si="${si}" data-k="sec">${opts(S.sections.map(x=>[x.id,x.name]),s.sec)}</select></label>
  <label class="f">પ્રશ્નદીઠ ગુણ<input type="number" min="1" max="20" value="${s.marks}" data-ch="psec" data-si="${si}" data-k="marks"></label>
  <label class="f">કુલ પ્રશ્નો<input type="number" min="0" max="80" value="${s.count}" data-ch="psec" data-si="${si}" data-k="count"></label>
  <label class="f">ઉત્તર આપવાના પ્રશ્નો<input type="number" min="0" max="80" value="${s.attempt}" data-ch="psec" data-si="${si}" data-k="attempt" ${s.internal?'disabled':''}></label></div>
  <div class="f">આ વિભાગમાં પૂછાતા પ્રશ્નોના પ્રકાર</div><div class="row">${S.qtypes.map(t=>`<button class="tg ${s.types.includes(t.id)?'on':''}" data-act="psType" data-si="${si}" data-v="${t.id}">${esc(t.name)}</button>`).join('')}</div>
  <div class="row" style="gap:22px">${sw(s.internal,'psTog','આંતરિક વિકલ્પ (અથવા)',`data-si="${si}" data-k="internal"`)}${sw(s.subq,'psTog','પેટા પ્રશ્નો (અ), (બ)',`data-si="${si}" data-k="subq"`)}</div>
  <label class="f">વિભાગની સૂચના <span class="small">(ખાલી રાખશો તો આપમેળે બનશે)</span><textarea data-in="psec" data-si="${si}" data-k="inst" style="min-height:64px" placeholder="${esc(autoInst(s))}">${esc(s.inst)}</textarea></label></div>`}).join('')}
 <button class="btn" data-act="psAdd">${ic('plus')}વિભાગ ઉમેરો</button>
 <div class="card"><label class="f">સામાન્ય સૂચનાઓ (દરેક લીટીમાં એક સૂચના · ખાલી રાખશો તો શાળા સેટિંગ્સની સૂચનાઓ વપરાશે)<textarea data-in="pgi">${esc((p.gi||[]).join('\n'))}</textarea></label></div>
 <div class="wbar"><div class="row"><button class="btn d" data-act="psDelP">${ic('trash-2')}પેટર્ન કાઢી નાખો</button><button class="btn" data-act="psDup">${ic('copy')}નકલ બનાવો</button></div><span class="small muted">ફેરફાર આપમેળે સચવાય છે</span></div>`;
 return h}

/* ================= saved papers ================= */
function vPapers(){
 const t=PF.q.trim(),L=S.papers.filter(p=>(!PF.sub||p.sub===PF.sub)&&(!t||String(p.title).includes(t)));
 return `<div class="row"><div class="searchb">${ic('search')}<input type="search" placeholder="પ્રશ્નપત્ર શોધો…" value="${esc(PF.q)}" data-ch="pfq" aria-label="શોધો"></div><select data-ch="pfs" style="width:auto;min-width:180px" aria-label="વિષય">${opts(S.subjects.map(s=>[s.id,s.name]),PF.sub,'બધા વિષય')}</select><button class="btn p" data-act="newPaper">${ic('plus')}નવું પ્રશ્નપત્ર</button></div>
 ${L.length?`<div class="pgridc">${L.map(p=>{const qn=p.pat.secs.reduce((a,s)=>a+s.count,0),mine=isAdmin()||p.by===ME.username;return `<div class="card pcard"><div class="chips"><span class="chip pr">${esc(subj(p.sub).name)}</span><span class="chip">ધોરણ ${p.std}</span><span class="chip">${esc(p.exam||'')}</span></div>
 <h3>${esc(p.title)}</h3><div class="small muted">${(p.chs||[]).length===chs(p.sub).length?'સંપૂર્ણ અભ્યાસક્રમ':(p.chs||[]).map(c=>chName(c,true)).join(', ')} · ${esc(p.pat.name)}${p.byName?' · '+esc(p.byName):''}</div>
 <div class="pmeta"><div><b>${patTotal(p.pat)}</b><small>કુલ ગુણ</small></div><div><b>${qn}</b><small>પ્રશ્નો</small></div><div><b>${fdate(p.date)}</b><small>તારીખ</small></div></div>
 <div class="row"><button class="btn s p" data-act="viewPaper" data-id="${p.id}">${ic('eye')}જુઓ</button><button class="btn s" data-act="exportP" data-id="${p.id}">${ic('printer')}પ્રિન્ટ / PDF / Word</button><button class="ib" data-act="editPaper" data-id="${p.id}" title="સુધારો" aria-label="સુધારો">${ic('pencil')}</button><button class="ib" data-act="dupPaper" data-id="${p.id}" title="નકલ" aria-label="નકલ">${ic('copy')}</button>${mine?`<button class="ib d" data-act="delPaper" data-id="${p.id}" title="કાઢી નાખો" aria-label="કાઢી નાખો">${ic('trash-2')}</button>`:''}</div></div>`}).join('')}</div>`:`<div class="card empty">${ic('files')}<p>કોઈ પ્રશ્નપત્ર મળ્યું નથી.</p><button class="btn p" data-act="newPaper">પ્રશ્નપત્ર બનાવો</button></div>`}`}
function viewModal(){const p=VP;
 modal(dlg(esc(p.title),`<div id="mpages" class="pages"></div>`,`${sw(p.ans,'vAns','ઉત્તર સાથે')}<span class="sp"></span><button class="btn" data-act="editPaper" data-id="${p.id}">${ic('pencil')}સુધારો</button><button class="btn p" data-act="exportP" data-id="${p.id}">${ic('printer')}પ્રિન્ટ / PDF / Word</button>`,'wide'));
 requestAnimationFrame(()=>showPages($('#mpages'),paperDoc(p,false)))}

/* ================= school settings (admin) ================= */
function vSchool(){
 const sc=S.school,tabs=[['info','શાળાની માહિતી'],['paper','પ્રશ્નપત્ર સેટિંગ્સ'],['users','વપરાશકર્તાઓ'],['data','બેકઅપ અને ડેટા']];
 let b='';
 if(ST==='info')b=`<div class="form"><div class="card fstack"><label class="f">શાળાનું નામ<input type="text" value="${esc(sc.name)}" data-in="sc" data-k="name"></label><label class="f">સરનામું<input type="text" value="${esc(sc.addr)}" data-in="sc" data-k="addr"></label>
  <div class="grid g2" style="gap:10px"><label class="f">ફોન નંબર<input type="tel" value="${esc(sc.phone)}" data-in="sc" data-k="phone"></label><label class="f">શાળા ઇન્ડેક્સ નંબર<input type="text" value="${esc(sc.idx)}" data-in="sc" data-k="idx"></label></div>
  <div class="f">શાળાનો લોગો</div><label class="upl">${sc.logo?`<img src="${esc(sc.logo)}" alt="શાળાનો લોગો">`:ic('image-plus')}<span>${sc.logo?'બીજો લોગો પસંદ કરો':'લોગો અપલોડ કરો (PNG / JPG)'}</span><input type="file" accept="image/*" data-ch="logo"></label>${sc.logo?`<button class="btn s d" data-act="logoX">${ic('trash-2')}લોગો દૂર કરો</button>`:''}</div>
  <div class="card"><h2>પ્રશ્નપત્રનું મથાળું</h2><div class="fprev ppr fs-s">${itemHTML({t:'head',title:'એકમ કસોટી',r1:['ધોરણ : ૧૦','વિષય : વિજ્ઞાન','કુલ ગુણ : ૨૫'],r2:null,stu:sc.stu,roll:sc.roll})}</div></div></div>`;
 if(ST==='paper')b=`<div class="grid g2"><div class="card fstack"><h2 style="margin:0">સ્ક્રીન, પ્રિન્ટ અને PDF નો ગુજરાતી ફૉન્ટ</h2>${[['Noto Serif Gujarati','નોટો સેરિફ ગુજરાતી – પરંપરાગત છાપકામ જેવો'],['Noto Sans Gujarati','નોટો સાન્સ ગુજરાતી – સાદો અને સ્પષ્ટ'],['Anek Gujarati','અનેક ગુજરાતી – આધુનિક']].map(([f,l])=>`<button class="opt ${sc.font===f?'on':''}" data-act="scFont" data-v="${f}"><span class="smp" style="font-family:'${f}';font-size:21px">પ્રશ્નપત્ર – વિજ્ઞાન ૧૨૩</span><small>${l}</small></button>`).join('')}
   <label class="f">Word ફાઇલનો ફૉન્ટ<select data-ch="scw">${opts([['Shruti','Shruti (Windows માં હોય છે)'],['Nirmala UI','Nirmala UI (Windows 8 પછી)'],['Noto Serif Gujarati','Noto Serif Gujarati (ઇન્સ્ટોલ કરેલ હોય તો)'],['Noto Sans Gujarati','Noto Sans Gujarati (ઇન્સ્ટોલ કરેલ હોય તો)']],sc.wordFont||'Shruti')}</select></label></div>
  <div class="card fstack"><h2 style="margin:0">પ્રશ્નપત્રની મૂળભૂત સેટિંગ્સ</h2><div class="f">કાગળ</div><div class="row"><span class="chip pr">A4</span><span class="chip">ઊભું, બે નકલ (A5) અને આગળ-પાછળ — પ્રિન્ટ વખતે પસંદ કરો</span></div>
   <div class="f">અક્ષરનું કદ</div>${seg('scFs',sc.fs,[['s','નાનું'],['m','સામાન્ય'],['l','મોટું']])}
   <div class="f">પ્રશ્નક્રમ અને ગુણના અંકો</div>${seg('scDig',sc.digits,[['gu','ગુજરાતી ૧૨૩'],['en','અંગ્રેજી 123']])}
   ${sw(sc.stu,'scTog','વિદ્યાર્થીના નામની જગ્યા','data-k="stu"')}${sw(sc.roll,'scTog','રોલ નંબરની જગ્યા','data-k="roll"')}
   <label class="f">સામાન્ય સૂચનાઓ (દરેક લીટીમાં એક)<textarea data-in="scInst">${esc(sc.inst.join('\n'))}</textarea></label></div></div>`;
 if(ST==='users'){const nm=id=>{const s=S.allSubjects.find(x=>x.id===id)||S.subjects.find(x=>x.id===id);return s?s.name:id};
  b=`<div class="card"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">વપરાશકર્તાઓ (${S.users.filter(u=>u.active).length} સક્રિય)</h2><button class="btn p" data-act="userEdit">${ic('user-plus')}શિક્ષક ઉમેરો</button></div>
  <table class="stack ulist"><thead><tr><th>નામ</th><th>વપરાશકર્તા નામ</th><th>ભૂમિકા</th><th>વિષયો</th><th>સ્થિતિ</th><th></th></tr></thead><tbody>${S.users.map(u=>`<tr><td><b>${esc(u.name)}</b>${u.id===ME.id?' <span class="chip">તમે</span>':''}</td><td>${esc(u.username)}</td><td>${u.role==='admin'?'<span class="chip pr">સંચાલક</span>':'<span class="chip">શિક્ષક</span>'}</td><td>${u.role==='admin'?'બધા':(u.subjects||[]).map(nm).map(esc).join(', ')||'<span class="chip wn">કોઈ નહીં</span>'}</td><td>${u.active?'<span class="chip okc">સક્રિય</span>':'<span class="chip bd">બંધ</span>'}</td><td class="act"><button class="btn s" data-act="userEdit" data-id="${u.id}">${ic('pencil')}સુધારો</button></td></tr>`).join('')}</tbody></table>
  <p class="sample">સંચાલક બધું કરી શકે છે. શિક્ષક ફક્ત સોંપેલા વિષયોમાં પ્રશ્નો ઉમેરી, પ્રશ્નપત્ર બનાવી અને છાપી શકે છે. પાસવર્ડ ભૂલી જાય તો અહીંથી નવો પાસવર્ડ આપો.</p></div>`}
 if(ST==='data'){const bk=S.backup||{};
  b=`<div class="grid g2"><div class="card fstack"><h2 style="margin:0">Google Drive બેકઅપ</h2>
   ${sw(bk.auto,'bkAuto','દરરોજ રાત્રે આપોઆપ બેકઅપ (છેલ્લા 30 સચવાય)')}
   <div class="small muted">છેલ્લો બેકઅપ : <b>${bk.last?esc(new Date(bk.last).toLocaleString('gu-IN')):'હજુ નથી'}</b>${bk.folder?` · <a href="${esc(bk.folder)}" target="_blank" rel="noopener">Drive ફોલ્ડર ખોલો</a>`:''}</div>
   <div class="row"><button class="btn p" data-act="bkNow">${ic('database-backup')}હમણાં બેકઅપ લો</button><button class="btn" data-act="bkList">${ic('history')}બેકઅપ યાદી / પુનઃસ્થાપન</button></div>
   <div id="bklist"></div></div>
  <div class="card fstack"><h2 style="margin:0">બેકઅપ ફાઇલ</h2><p class="small muted" style="margin:0">બધો ડેટા (પ્રશ્નો, પેટર્ન, પ્રશ્નપત્રો, વપરાશકર્તાઓ, સેટિંગ્સ) એક ફાઇલમાં — કમ્પ્યુટર કે પેન-ડ્રાઇવમાં સાચવી રાખો. આકૃતિઓ Drive માં જ રહે છે.</p>
   <div class="row"><button class="btn" data-act="bkDl">${ic('download')}બેકઅપ ફાઇલ ડાઉનલોડ</button><label class="btn">${ic('upload')}ફાઇલમાંથી પુનઃસ્થાપિત કરો<input type="file" accept=".json,application/json" data-ch="bkFile" hidden></label></div>
   <div class="note">${ic('triangle-alert')}<span>પુનઃસ્થાપન કરતાં પહેલાં હાલના ડેટાનો બેકઅપ આપોઆપ લેવાય છે.</span></div></div>
  <div class="card fstack"><h2 style="margin:0">ફોનમાં ઍપ તરીકે ઇન્સ્ટોલ કરો</h2><p class="small muted" style="margin:0">Android ફોનમાં Chrome માં આ ઍપ ખોલો → ઉપર જમણી બાજુ ⋮ મેનુ → "Add to Home screen / ઍપ ઇન્સ્ટોલ કરો". હોમ સ્ક્રીન પર ઍપ આઇકન બનશે.</p></div>
  ${S.subjects.some(s=>s.id==='sci')?`<div class="card fstack"><h2 style="margin:0">નમૂનાના પ્રશ્નો</h2><p class="small muted" style="margin:0">ઍપ અજમાવવા વિજ્ઞાન અને ગણિતના 35 નમૂનાના પ્રશ્નો ઉમેરો. પછીથી પ્રશ્ન બેંકમાંથી કાઢી શકાય.</p><button class="btn" data-act="addSamples">નમૂનાના પ્રશ્નો ઉમેરો</button></div>`:''}</div>`}
 return `<div class="tabs">${tabs.map(([v,l])=>`<button class="tg ${ST===v?'on':''}" data-act="scTab" data-v="${v}">${l}</button>`).join('')}</div>${b}`}
let UE=null;
function userModal(id){
 const u=id?clone(S.users.find(x=>x.id===id)):{id:null,name:'',username:'',role:'teacher',subjects:[],active:true};UE=u;
 const all=S.allSubjects.length?S.allSubjects:S.subjects;
 modal(dlg(id?'વપરાશકર્તા સુધારો':'નવો શિક્ષક ઉમેરો',`<div class="grid g2" style="gap:10px"><label class="f">નામ<input type="text" id="ue-n" value="${esc(u.name)}" placeholder="દા.ત. શ્રી પટેલ સાહેબ"></label><label class="f">વપરાશકર્તા નામ (અંગ્રેજી)<input type="text" id="ue-u" value="${esc(u.username)}" autocapitalize="off" spellcheck="false" placeholder="patel"></label></div>
 <label class="f">${id?'નવો પાસવર્ડ (બદલવો હોય તો જ)':'પાસવર્ડ (6+ અક્ષર)'}<input type="text" id="ue-p" autocomplete="off" placeholder="${id?'ખાલી રાખો તો પાસવર્ડ બદલાશે નહીં':''}"></label>
 <div class="f">ભૂમિકા</div><div id="ue-role">${seg('ueRole',u.role,[['teacher','શિક્ષક'],['admin','સંચાલક (બધું)']])}</div>
 <div class="f">સોંપેલા વિષયો <span class="small">(શિક્ષક માટે)</span></div><div class="row" id="ue-subs">${all.map(s=>`<button class="tg ${u.subjects.includes(s.id)?'on':''}" data-act="ueSub" data-v="${s.id}">${esc(s.name)} · ધો. ${s.std}</button>`).join('')}</div>
 <div id="ue-act">${sw(u.active,'ueAct','ખાતું સક્રિય')}</div><div class="err" id="ue-err" hidden></div>`,
 `<button class="btn" data-act="close">રદ કરો</button><button class="btn p" data-act="userSave">${ic('save')}સાચવો</button>`))}

/* ================= actions ================= */
const A={
 nav:b=>{if(b.dataset.r==='add-question')F=null;closeM();go(b.dataset.r)},
 close:closeM,retry:()=>boot(),
 cfYes:()=>{const f=CF;CF=null;closeM();f&&f()},
 more:()=>modal(dlg('મેનુ',`<div class="mnav">${navItems().map(([g,items])=>items.map(([r,i,l])=>`<button class="nv ${cur===r?'on':''}" data-act="nav" data-r="${r}">${ic(i)}${l}</button>`).join('')).join('')}<button class="nv" data-act="userMenu">${ic('user')}મારું ખાતું</button></div>`,'','sm')),
 userMenu:()=>modal(dlg('મારું ખાતું',`<div class="row"><span class="av" style="width:48px;height:48px;font-size:20px">${esc(ME.name.charAt(0))}</span><div><b>${esc(ME.name)}</b><div class="small muted">${esc(ME.username)} · ${isAdmin()?'સંચાલક':'શિક્ષક'}</div></div></div>
  ${isAdmin()?'':`<div class="small muted">મારા વિષયો : ${S.subjects.map(s=>esc(s.name)).join(', ')||'કોઈ નહીં'}</div>`}
  <h3 class="h2" style="margin:8px 0 0">પાસવર્ડ બદલો</h3><label class="f">હાલનો પાસવર્ડ<input type="text" id="cp-o" autocomplete="off"></label><label class="f">નવો પાસવર્ડ (6+ અક્ષર)<input type="text" id="cp-n" autocomplete="off"></label><div class="err" id="cp-err" hidden></div>`,
  `<button class="btn d" data-act="logout">${ic('log-out')}લૉગ આઉટ</button><span class="sp"></span><button class="btn p" data-act="chPw">પાસવર્ડ બદલો</button>`,'sm')),
 chPw:async b=>{const e=$('#cp-err');b.disabled=true;try{await call('changePassword',{old:$('#cp-o').value,password:$('#cp-n').value});closeM();toast('પાસવર્ડ બદલાયો.')}catch(x){e.hidden=false;e.textContent=x.code==='bad_login'?'હાલનો પાસવર્ડ ખોટો છે.':emsg(x);b.disabled=false}},
 logout:async()=>{if(SQ.length)return toast('હજુ ફેરફાર સચવાઈ રહ્યા છે, થોડી વાર રાહ જુઓ.');try{await call('logout')}catch(e){}TOKEN='';ls.del('qpg-token');S=null;ME=null;closeM();location.hash='';authScreen('login')},
 stdMenu:()=>modal(dlg('ધોરણ',`<div class="stds">${S.stds.map(s=>`<button class="sd ${s.on?'on':''}" data-act="stdPick" data-n="${s.n}">${s.n}</button>`).join('')}</div><p class="small muted" style="margin:0">સક્રિય ધોરણો ભરેલા દેખાય છે.${isAdmin()?' નવું ધોરણ "વિષય વ્યવસ્થાપન" માંથી ઉમેરો.':''}</p>`,'','sm')),
 stdPick:b=>{const n=+b.dataset.n;closeM();if(isAdmin()){SS=n;go('subjects')}else{W=newW();W.std=n;go('create')}},
 newPaper:()=>{W=newW();XQ={};closeM();go('create')},
 addSamples:()=>confirmBox('વિજ્ઞાન અને ગણિતના 35 નમૂનાના પ્રશ્નો પ્રશ્ન બેંકમાં ઉમેરવા છે?',async()=>{const L=sampleQuestions();try{toast('ઉમેરાઈ રહ્યું છે…');await call('saveQuestions',{list:L});L.forEach(q=>{q.by=ME.username});S.questions.push(...L);rr();toast(`${L.length} નમૂનાના પ્રશ્નો ઉમેરાયા.`)}catch(e){toast(emsg(e))}},'ઉમેરો'),
 // wizard
 toStep:b=>{const s=+b.dataset.s;if(s>maxStep())return;if(s>=6)ensure();W.step=s;render()},
 wBack:()=>{if(W.step>1){W.step--;render()}},
 wNext:()=>{if(W.step===7)return A.savePaper();if(W.step<=5&&!okStep(W.step))return toast(WMSG[W.step]||'');if(W.step===5)ensure();W.step++;render()},
 wStd:b=>{const n=+b.dataset.n;if(W.std!==n){W.std=n;W.sub=null;W.chs=[];W.pid=null}rr()},
 wSub:b=>{if(W.sub!==b.dataset.id){W.sub=b.dataset.id;W.chs=[];W.pid=null;W.custom=null;W.slots=null;if(W.exam)A._pp()}rr()},
 _pp:()=>{const e=S.exams.find(x=>x.name===W.exam),L=pats(W.sub);const p=L.find(x=>x.tag===(e&&e.kind))||L.find(x=>x.tag==='board')||L[0];W.pid=p?p.id:null},
 wExam:b=>{const v=b.dataset.v;if(!W.title||W.title===W.lastExam)W.title=v;W.exam=v;W.lastExam=v;A._pp();rr()},
 wChMode:b=>{W.chMode=b.dataset.v;if(W.chMode==='all')W.chs=chs(W.sub).map(c=>c.id);if(W.chMode==='single')W.chs=W.chs.slice(0,1);rr()},
 wCh:b=>{const id=b.dataset.id;if(W.chMode==='single')W.chs=[id];else{if(W.chMode==='all')W.chMode='multi';W.chs=W.chs.includes(id)?W.chs.filter(x=>x!==id):[...W.chs,id]}if(W.chs.length===chs(W.sub).length&&W.chMode!=='single')W.chMode='all';rr()},
 wChAll:()=>{W.chs=chs(W.sub).map(c=>c.id);W.chMode='all';rr()},
 wChNone:()=>{W.chs=[];W.chMode='multi';rr()},
 wPat:b=>{W.pid=b.dataset.id;rr()},
 wCustom:()=>{if(!W.custom){const base=getPat()||pats(W.sub)[0];W.custom=base?Object.assign(clone(base),{id:'custom',name:'કસ્ટમ પેટર્ન',tag:'custom'}):{id:'custom',name:'કસ્ટમ પેટર્ન',tag:'custom',marks:20,time:'1 કલાક',gi:[],secs:[{sec:'A',marks:1,count:5,attempt:5,types:['mcq','fill','tf','one'],inst:'',internal:false,subq:false}]}}W.pid='custom';rr()},
 cusAdd:()=>{const L=W.custom.secs,last=L[L.length-1];L.push({sec:'ABCDEFGH'[L.length]||'E',marks:last?last.marks+1:1,count:2,attempt:2,types:['short','long','calc','point','fig'],inst:'',internal:false,subq:false});rr()},
 cusDel:b=>{W.custom.secs.splice(+b.dataset.si,1);rr()},
 wMix:b=>{W.mix=b.dataset.v;generate(W);rr();toast('મુશ્કેલી સ્તર મુજબ પ્રશ્નો ફરી પસંદ થયા.')},
 wAvoid:()=>{W.avoid=!W.avoid;rr()},
 regen:()=>{generate(W);rr();toast('પ્રશ્નો ફરીથી આપમેળે પસંદ થયા.')},
 swap:b=>{const si=+b.dataset.si,s=W.slots[si][+b.dataset.i],alt=b.dataset.alt==='1',u=usedIn(W),c=pool(W,W.pat.secs[si]).filter(q=>!u.has(q.id));if(!c.length)return toast('આ વિભાગ માટે બેંકમાં બીજો યોગ્ય પ્રશ્ન નથી.');const q=c[Math.floor(Math.random()*c.length)];if(alt){s.alt=q.id;s.at=null}else{s.q=q.id;s.t=null}rr();toast('પ્રશ્ન બદલાયો.')},
 mv:b=>{const L=W.slots[+b.dataset.si],i=+b.dataset.i,j=i+ +b.dataset.d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];rr()},
 clr:b=>{const s=W.slots[+b.dataset.si][+b.dataset.i];if(b.dataset.alt==='1'){s.alt=null;s.at=null}else{s.q=null;s.t=null}rr()},
 pickQ:b=>{PK={si:+b.dataset.si,i:+b.dataset.i,alt:b.dataset.alt==='1',all:false,ch:''};pickModal()},
 pkAll:()=>{PK.all=!PK.all;pickModal()},
 pkThis:b=>{const s=W.slots[PK.si][PK.i];if(PK.alt){s.alt=b.dataset.id;s.at=null}else{s.q=b.dataset.id;s.t=null}closeM();rr();toast('પ્રશ્ન પસંદ થયો.')},
 writeQ:b=>{WQ={si:+b.dataset.si,i:+b.dataset.i,alt:b.dataset.alt==='1'};const sec=W.pat.secs[WQ.si];
  modal(dlg(`નવો પ્રશ્ન લખો · વિભાગ ${esc(sec.sec)} · ${sec.marks} ગુણ`,`<label class="f">પ્રશ્નનું લખાણ<textarea id="wq-t" placeholder="અહીં પ્રશ્ન લખો…"></textarea></label>
  <div class="grid g3" style="gap:10px"><label class="f">પ્રકરણ<select id="wq-c">${opts(W.chs.map(c=>[c,chName(c,true)]),W.chs[0])}</select></label><label class="f">પ્રકાર<select id="wq-y">${opts(sec.types.map(t=>[t,tname(t)]),sec.types[0])}</select></label><label class="f">મુશ્કેલી<select id="wq-d">${opts(Object.entries(DIFF),'m')}</select></label></div>
  <label class="f">જવાબ (વૈકલ્પિક)<input type="text" id="wq-a"></label>${sw(true,'wqBank','આ પ્રશ્ન પ્રશ્ન બેંકમાં પણ સાચવો','id="wq-b"')}`,`<button class="btn" data-act="close">રદ કરો</button><button class="btn p" data-act="wqSave">${ic('plus')}ઉમેરો</button>`))},
 wqBank:b=>{b.classList.toggle('on');b.setAttribute('aria-checked',b.classList.contains('on'))},
 wqSave:()=>{const t=$('#wq-t').value.trim();if(!t)return toast('પ્રશ્નનું લખાણ લખો.');const sec=W.pat.secs[WQ.si];
  const q={id:uid('q'),std:W.std,sub:W.sub,ch:$('#wq-c').value,sec:sec.sec,type:$('#wq-y').value,marks:sec.marks,diff:$('#wq-d').value,text:t,ans:$('#wq-a').value.trim(),medium:'ગુજરાતી',img:null,opts:null,ok:null,pa:null,pb:null};
  const toBank=$('#wq-b').classList.contains('on');if(toBank){q.by=ME.username;S.questions.push(q);saveQ(q)}else XQ[q.id]=q;
  const s=W.slots[WQ.si][WQ.i];if(WQ.alt){s.alt=q.id;s.at=null}else{s.q=q.id;s.t=null}closeM();rr();toast(toBank?'પ્રશ્ન પ્રશ્નપત્રમાં અને પ્રશ્ન બેંકમાં ઉમેરાયો.':'પ્રશ્ન ફક્ત આ પ્રશ્નપત્રમાં ઉમેરાયો.')},
 wFs:b=>{W.fs=b.dataset.v;rr()},
 wAns:()=>{W.ans=!W.ans;rr()},
 exportW:()=>openExport(paperDoc(paperOfW(),false)),
 savePaper:()=>{
  const qs={};W.slots.flat().forEach(x=>[x.q,x.alt].forEach(id=>{const q=id&&qq(id);if(q)qs[id]=q}));
  const old=W.editing&&S.papers.find(p=>p.id===W.editing);
  const o={id:W.editing||uid('pp'),title:W.title||W.exam||'પ્રશ્નપત્ર',exam:W.exam,std:W.std,sub:W.sub,chs:[...W.chs],chMode:W.chMode,pid:W.pid,custom:W.custom?clone(W.custom):null,pat:clone(W.pat),slots:clone(W.slots),qs:clone(qs),date:W.date,fs:W.fs,ans:false,created:old?old.created:new Date().toISOString(),updated:new Date().toISOString(),by:old?old.by:ME.username,byName:old?old.byName:ME.name};
  const i=S.papers.findIndex(p=>p.id===o.id);if(i>-1)S.papers.splice(i,1);S.papers.unshift(o);
  sync('savePaper',()=>({p:o}),'pp-'+o.id);toast(W.editing?'ફેરફાર સાચવાયા.':'પ્રશ્નપત્ર સાચવાયું.');W=newW();XQ={};go('papers')},
 // export dialog
 exLay:b=>{EXO.layout=b.dataset.v;ls.set('qpg-exo',JSON.stringify(EXO));exportModal()},
 exDup:()=>{EXO.duplex=!EXO.duplex;ls.set('qpg-exo',JSON.stringify(EXO));exportModal()},
 exPrint:doPrint,exPdf:doPDF,exWord:doWord,
 // bank
 bfView:b=>{BF.view=b.dataset.v;rr()},
 bfReset:()=>{BF={q:'',sub:'',ch:'',sec:'',type:'',marks:'',diff:'',view:BF.view};bankN=BANK_PAGE;rr()},
 bankMore:()=>{bankN+=BANK_PAGE;bankList()},
 bankToColl:()=>{const sub=BF.sub||(bankFiltered()[0]||{}).sub;if(!sub)return;CO={sub,chs:BF.ch?[BF.ch]:chs(sub).map(c=>c.id),secs:BF.sec?[BF.sec]:[],types:BF.type?[BF.type]:[],diff:BF.diff,ans:false,group:'ch',title:'પ્રશ્નસંગ્રહ',fs:S.school.fs};go('collection')},
 editQ:b=>{F=clone(qq(b.dataset.id));if(!F.opts)F.opts=['','','',''];if(F.ok==null)F.ok=0;if(!F.pa){F.pa=['',''];F.pb=['','','']}go('add-question')},
 dupQ:b=>{const q=clone(qq(b.dataset.id));q.id=uid('q');q.by=ME.username;S.questions.splice(S.questions.findIndex(x=>x.id===b.dataset.id)+1,0,q);saveQ(q);bankList();toast('પ્રશ્નની નકલ બની.')},
 delQ:b=>confirmBox('આ પ્રશ્ન પ્રશ્ન બેંકમાંથી કાઢી નાખવો છે? સાચવેલાં પ્રશ્નપત્રો પર અસર નહીં થાય.',()=>{S.questions=S.questions.filter(x=>x.id!==b.dataset.id);sync('deleteQuestion',()=>({id:b.dataset.id}));bankList();toast('પ્રશ્ન કાઢી નાખ્યો.')}),
 // add question
 fType:b=>{F.type=b.dataset.v;if(F.type==='tf'&&!['ખરું','ખોટું'].includes(F.ans))F.ans='ખરું';rr()},
 fOk:b=>{F.ok=+b.dataset.i;rr()},fTf:b=>{F.ans=b.dataset.v;rr()},fDiff:b=>{F.diff=b.dataset.v;rr()},
 fAddA:()=>{if(F.pa.length<6)F.pa.push('');rr()},fAddB:()=>{if(F.pb.length<6)F.pb.push('');rr()},
 fImgX:()=>{F.img=null;F.iw=F.ih=0;rr()},
 fCancel:()=>{F=null;go('bank')},
 fSave:async b=>{if(!F.text.trim())return toast('પ્રશ્નનું લખાણ લખો.');if(F.type==='mcq'&&F.opts.filter(o=>String(o).trim()).length<2)return toast('ઓછામાં ઓછા બે વિકલ્પ લખો.');if(!F.ch)return toast('પ્રકરણ પસંદ કરો.');
  const q=clone(F);q.marks=+q.marks||1;q.std=+q.std;if(q.type!=='mcq'){q.opts=null;q.ok=null}if(q.type!=='match'){q.pa=null;q.pb=null}else{q.pa=q.pa.filter(x=>x.trim());q.pb=q.pb.filter(x=>x.trim())}
  if(q.img&&String(q.img).startsWith('data:')){b.disabled=true;try{toast('આકૃતિ અપલોડ થાય છે…',20000);const r=await call('uploadImage',{data:q.img,name:'q'});IMG[r.id]=q.img;q.img='drive:'+r.id}catch(e){b.disabled=false;return toast(emsg(e))}}
  const isNew=!q.id;if(isNew){q.id=uid('q');q.by=ME.username;S.questions.push(q)}else{const i=S.questions.findIndex(x=>x.id===q.id);if(i>-1)S.questions[i]=q;else S.questions.push(q)}
  saveQ(q);toast(isNew?'પ્રશ્ન પ્રશ્ન બેંકમાં ઉમેરાયો.':'પ્રશ્નમાં ફેરફાર સાચવાયો.');
  if(b.dataset.more){F=blankQ(q);rr();const t=document.querySelector('[data-k=text]');if(t)t.focus()}else{F=null;go('bank')}},
 // collection
 coCh:b=>{const v=b.dataset.v;CO.chs=CO.chs.includes(v)?CO.chs.filter(x=>x!==v):[...CO.chs,v];rr()},
 coChAll:()=>{CO.chs=chs(CO.sub).map(c=>c.id);rr()},coChNone:()=>{CO.chs=[];rr()},
 coSec:b=>{const v=b.dataset.v;CO.secs=CO.secs.includes(v)?CO.secs.filter(x=>x!==v):[...CO.secs,v];rr()},
 coType:b=>{const v=b.dataset.v;CO.types=CO.types.includes(v)?CO.types.filter(x=>x!==v):[...CO.types,v];rr()},
 coGrp:b=>{CO.group=b.dataset.v;rr()},coFs:b=>{CO.fs=b.dataset.v;rr()},coAns:()=>{CO.ans=!CO.ans;rr()},
 exportColl:()=>openExport(collDoc(CO)),
 // subjects
 selStd:b=>{SS=+b.dataset.n;rr()},
 actStd:()=>{S.stds[SS-1].on=true;saveCfg('stds');rr();toast(`ધોરણ ${SS} ઉમેરાયું. હવે તેના વિષયો ઉમેરો.`)},
 subEdit:b=>subModal(b.dataset.id),
 subT:b=>{const v=b.dataset.v;SUBT=SUBT.includes(v)?SUBT.filter(x=>x!==v):[...SUBT,v];$('#sm-types').innerHTML=subTypes()},
 subSave:b=>{const n=$('#sm-n').value.trim();if(!n)return toast('વિષયનું નામ લખો.');const d={name:n,code:$('#sm-c').value.trim(),marks:+$('#sm-m').value||80,time:$('#sm-t').value.trim()||'3 કલાક',types:SUBT};
  let s;if(b.dataset.id){s=S.subjects.find(x=>x.id===b.dataset.id);Object.assign(s,d)}else{s=Object.assign({id:uid('s'),std:SS,chapters:[]},d);S.subjects.push(s);S.chapters[s.id]=s.chapters;S.allSubjects.push({id:s.id,name:s.name,std:s.std})}
  saveSub(s);closeM();rr();toast('વિષય સાચવાયો.')},
 subDel:b=>{const s=subj(b.dataset.id);if(qOf(s.id).length)return toast(ERR.has_questions);confirmBox(`"${esc(s.name)}" વિષય અને તેની પેટર્ન કાઢી નાખવી છે?`,()=>{S.subjects=S.subjects.filter(x=>x.id!==s.id);S.patterns=S.patterns.filter(p=>p.sub!==s.id);S.allSubjects=S.allSubjects.filter(x=>x.id!==s.id);delete S.chapters[s.id];sync('deleteSubject',()=>({id:s.id}));rr()})},
 goCh:b=>{CS=b.dataset.sub;go('chapters')},
 goPatterns:b=>{PS.sub=b.dataset.sub;PS.pid=null;go('patterns')},
 // chapters
 chSub:b=>{CS=b.dataset.v;rr()},
 chAdd:()=>{const v=$('#newch').value.trim();if(!v)return toast('પ્રકરણનું નામ લખો.');chs(CS).push({id:uid(CS+'-'),name:v});saveSub(subj(CS));rr();toast('પ્રકરણ ઉમેરાયું.')},
 chMv:b=>{const L=chs(CS),i=+b.dataset.i,j=i+ +b.dataset.d;[L[i],L[j]]=[L[j],L[i]];saveSub(subj(CS));rr()},
 chEdit:b=>{const c=chs(CS)[+b.dataset.i];modal(dlg('પ્રકરણ સુધારો',`<label class="f">પ્રકરણનું નામ<input type="text" id="ce-n" value="${esc(c.name)}"></label>`,`<button class="btn" data-act="close">રદ કરો</button><button class="btn p" data-act="chSave" data-i="${b.dataset.i}">સાચવો</button>`,'sm'))},
 chSave:b=>{const v=$('#ce-n').value.trim();if(v){chs(CS)[+b.dataset.i].name=v;saveSub(subj(CS))}closeM();rr()},
 chDel:b=>{const i=+b.dataset.i,c=chs(CS)[i],n=S.questions.filter(q=>q.ch===c.id).length;if(n)return toast(`આ પ્રકરણમાં ${n} પ્રશ્નો છે. પહેલાં તે પ્રશ્નો બીજા પ્રકરણમાં ખસેડો.`);confirmBox(`"${esc(c.name)}" પ્રકરણ કાઢી નાખવું છે?`,()=>{chs(CS).splice(i,1);saveSub(subj(CS));rr()})},
 // sections/types/exams
 secAdd:()=>{const id='ABCDEFGHIJ'[S.sections.length]||'X';S.sections.push({id,name:'વિભાગ '+id,desc:''});saveCfg('sections');rr()},
 qtAdd:()=>{const v=$('#newqt').value.trim();if(!v)return;S.qtypes.push({id:uid('t'),name:v});saveCfg('qtypes');rr();toast('પ્રશ્ન પ્રકાર ઉમેરાયો.')},
 qtDel:b=>{S.qtypes.splice(+b.dataset.i,1);saveCfg('qtypes');rr()},
 exAdd:()=>{const v=$('#newex').value.trim();if(!v)return;S.exams.push({name:v,kind:'unit'});saveCfg('exams');rr();toast('પરીક્ષા પ્રકાર ઉમેરાયો.')},
 exDel:b=>{S.exams.splice(+b.dataset.i,1);saveCfg('exams');rr()},
 // patterns
 psSub:b=>{PS.sub=b.dataset.v;PS.pid=null;rr()},
 psSel:b=>{PS.pid=b.dataset.id;rr()},
 psNew:()=>{const p={id:uid('p'),sub:PS.sub,tag:'unit',name:'નવી પેટર્ન',marks:20,time:'1 કલાક',upd:today().slice(0,7),ref:'',gi:[],secs:[{sec:'A',marks:1,count:5,attempt:5,types:['mcq','fill','tf','one'],inst:'',internal:false,subq:false}]};S.patterns.push(p);PS.pid=p.id;savePat(p);rr();toast('નવી પેટર્ન બની. હવે વિભાગો ગોઠવો.')},
 psCopy:b=>{const src=S.patterns.find(p=>p.id===b.dataset.id);const p=Object.assign(clone(src),{id:uid('p'),sub:PS.sub});S.patterns.push(p);PS.pid=p.id;savePat(p);rr();toast('પેટર્નની નકલ બની — આ વિષય મુજબ સુધારો.')},
 psDup:()=>{const p=Object.assign(clone(curPat()),{id:uid('p')});p.name+=' (નકલ)';S.patterns.push(p);PS.pid=p.id;savePat(p);rr();toast('પેટર્નની નકલ બની.')},
 psDelP:()=>confirmBox('આ પેટર્ન કાઢી નાખવી છે? સાચવેલાં પ્રશ્નપત્રો પર અસર નહીં થાય.',()=>{const id=PS.pid;S.patterns=S.patterns.filter(x=>x.id!==id);PS.pid=null;sync('deletePattern',()=>({id}));rr()}),
 psAdd:()=>{const p=curPat(),L=p.secs,last=L[L.length-1];L.push({sec:(S.sections[L.length]||{id:'A'}).id,marks:last?last.marks+1:1,count:4,attempt:4,types:['short','long','point','fig','calc'],inst:'',internal:false,subq:false});savePat(p);rr()},
 psDel:b=>{const p=curPat();p.secs.splice(+b.dataset.si,1);savePat(p);rr()},
 psMv:b=>{const p=curPat(),L=p.secs,i=+b.dataset.si,j=i+ +b.dataset.d;[L[i],L[j]]=[L[j],L[i]];savePat(p);rr()},
 psType:b=>{const p=curPat(),s=p.secs[+b.dataset.si],v=b.dataset.v;s.types=s.types.includes(v)?s.types.filter(x=>x!==v):[...s.types,v];savePat(p);rr()},
 psTog:b=>{const p=curPat(),s=p.secs[+b.dataset.si],k=b.dataset.k;s[k]=!s[k];if(k==='internal'&&s.internal)s.attempt=s.count;savePat(p);rr()},
 // papers
 viewPaper:b=>{VP=S.papers.find(x=>x.id===b.dataset.id);if(VP)viewModal()},
 vAns:()=>{VP.ans=!VP.ans;viewModal()},
 exportP:b=>{const p=VP&&VP.id===b.dataset.id?VP:S.papers.find(x=>x.id===b.dataset.id);closeM();openExport(paperDoc(p,false))},
 editPaper:b=>{const p=S.papers.find(x=>x.id===b.dataset.id);closeM();XQ=clone(p.qs||{});W=Object.assign(newW(),clone(p),{step:6,editing:p.id,mix:'bal',avoid:true,ans:false});if(W.pid==='custom'&&!W.custom)W.pid=null;W.lastExam=p.exam;W.key=keyOf(W);go('create')},
 dupPaper:b=>{const p=clone(S.papers.find(x=>x.id===b.dataset.id));p.id=uid('pp');p.title+=' (નકલ)';p.created=p.updated=new Date().toISOString();p.by=ME.username;p.byName=ME.name;S.papers.unshift(p);sync('savePaper',()=>({p}),'pp-'+p.id);rr();toast('પ્રશ્નપત્રની નકલ બની.')},
 delPaper:b=>confirmBox('આ પ્રશ્નપત્ર કાયમ માટે કાઢી નાખવું છે?',()=>{const id=b.dataset.id;S.papers=S.papers.filter(x=>x.id!==id);sync('deletePaper',()=>({id}));rr();toast('પ્રશ્નપત્ર કાઢી નાખ્યું.')}),
 // school
 scTab:b=>{ST=b.dataset.v;rr()},
 scFont:b=>{S.school.font=b.dataset.v;applySettings();saveCfg('school');rr()},
 scFs:b=>{S.school.fs=b.dataset.v;saveCfg('school');rr()},
 scDig:b=>{S.school.digits=b.dataset.v;saveCfg('school');rr()},
 scTog:b=>{const k=b.dataset.k;S.school[k]=!S.school[k];saveCfg('school');rr()},
 logoX:()=>{S.school.logo=null;saveCfg('school');rr()},
 // users
 userEdit:b=>userModal(b.dataset.id),
 ueRole:b=>{UE.role=b.dataset.v;$('#ue-role').innerHTML=seg('ueRole',UE.role,[['teacher','શિક્ષક'],['admin','સંચાલક (બધું)']])},
 ueSub:b=>{const v=b.dataset.v;UE.subjects=UE.subjects.includes(v)?UE.subjects.filter(x=>x!==v):[...UE.subjects,v];b.classList.toggle('on')},
 ueAct:()=>{UE.active=!UE.active;$('#ue-act').innerHTML=sw(UE.active,'ueAct','ખાતું સક્રિય')},
 userSave:async b=>{const e=$('#ue-err');UE.name=$('#ue-n').value.trim();UE.username=$('#ue-u').value.trim().toLowerCase();const pw=$('#ue-p').value;b.disabled=true;
  try{const r=await call('saveUser',{u:UE,password:pw||undefined});const i=S.users.findIndex(x=>x.id===r.u.id);if(i>-1)S.users[i]=r.u;else S.users.push(r.u);closeM();rr();toast('વપરાશકર્તા સાચવાયા.'+(pw?' નવો પાસવર્ડ શિક્ષકને જણાવો.':''))}
  catch(x){e.hidden=false;e.textContent=emsg(x);b.disabled=false}},
 // backup
 bkAuto:async()=>{try{const r=await call('setAutoBackup',{on:!(S.backup&&S.backup.auto)});S.backup=r.backup;rr();toast(S.backup.auto?'દરરોજ આપોઆપ બેકઅપ ચાલુ.':'આપોઆપ બેકઅપ બંધ.')}catch(e){toast(emsg(e))}},
 bkNow:async b=>{b.disabled=true;toast('બેકઅપ લેવાઈ રહ્યો છે…',20000);try{const r=await call('backupNow');S.backup=r.backup;rr();toast('બેકઅપ Google Drive માં સચવાયો.')}catch(e){b.disabled=false;toast(emsg(e))}},
 bkList:async()=>{const el=$('#bklist');el.innerHTML='<p class="muted">લોડ થઈ રહ્યું છે…</p>';try{const r=await call('listBackups');el.innerHTML=r.list.length?r.list.map(x=>`<div class="bk"><div><b>${esc(new Date(x.at).toLocaleString('gu-IN'))}</b><div class="small muted">${esc(x.name)}</div></div><div class="row"><a class="btn s" href="${esc(x.url)}" target="_blank" rel="noopener">ખોલો</a><button class="btn s" data-act="bkRestore" data-id="${x.id}">પુનઃસ્થાપિત</button></div></div>`).join(''):'<p class="muted">હજુ કોઈ બેકઅપ નથી.</p>'}catch(e){el.innerHTML=`<div class="err">${esc(emsg(e))}</div>`}},
 bkRestore:b=>confirmBox('આ બેકઅપમાંથી બધો ડેટા પાછો લાવવો છે? હાલનો ડેટા બદલાઈ જશે (તે પહેલાં તેનો બેકઅપ આપોઆપ લેવાશે).',async()=>{toast('પુનઃસ્થાપન થાય છે…',30000);try{await call('restoreBackup',{id:b.dataset.id});await loadAll();startApp();go('home');toast('ડેટા પુનઃસ્થાપિત થયો.')}catch(e){toast(emsg(e))}},'પુનઃસ્થાપિત કરો'),
 bkDl:async b=>{b.disabled=true;toast('બેકઅપ ફાઇલ તૈયાર થાય છે…',20000);try{const r=await call('exportAll');saveBlob(new Blob([JSON.stringify(r.data)],{type:'application/json'}),`પ્રશ્નપત્ર-જનરેટર-બેકઅપ-${today()}.json`);toast('બેકઅપ ફાઇલ ડાઉનલોડ થઈ.')}catch(e){toast(emsg(e))}b.disabled=false}
};
function pickModal(){
 const sec=W.pat.secs[PK.si],u=usedIn(W);let L=pool(W,sec,PK.all);if(PK.ch)L=L.filter(q=>q.ch===PK.ch);
 modal(dlg(`પ્રશ્ન પસંદ કરો · વિભાગ ${esc(sec.sec)} · ${sec.marks} ગુણ`,`<div class="row"><select data-ch="pkCh" style="flex:1;min-width:180px" aria-label="પ્રકરણ">${opts(W.chs.map(c=>[c,chName(c)]),PK.ch,'પસંદ કરેલાં બધાં પ્રકરણ')}</select>${sw(PK.all,'pkAll','બધા ગુણ અને પ્રકારના પ્રશ્નો')}</div>
 <div>${L.length?L.map(q=>`<div class="pk"><div><div>${esc(q.text)}</div><div class="chips" style="margin-top:5px"><span class="chip">${chName(q.ch,true)}</span><span class="chip">${esc(tname(q.type))}</span>${diffChip(q.diff)}<span class="chip">${q.marks} ગુણ</span></div></div>${u.has(q.id)?'<span class="chip okc">પત્રમાં છે</span>':`<button class="btn s p" data-act="pkThis" data-id="${q.id}">પસંદ કરો</button>`}</div>`).join(''):'<div class="empty">આ શરતો મુજબ પ્રશ્ન નથી.</div>'}</div>`,`<button class="btn" data-act="close">બંધ કરો</button>`))}

/* inputs (typing) */
const curP=()=>curPat();
const I={
 w:t=>{W[t.dataset.k]=t.value},
 cusT:t=>{W.custom.time=t.value},
 bfq:t=>{BF.q=t.value;bankN=BANK_PAGE;bankList()},
 f:t=>{F[t.dataset.k]=t.value;fprev()},
 fOpt:t=>{F.opts[+t.dataset.i]=t.value;fprev()},
 fPa:t=>{F.pa[+t.dataset.i]=t.value;fprev()},fPb:t=>{F.pb[+t.dataset.i]=t.value;fprev()},
 secN:t=>{S.sections[+t.dataset.i][t.dataset.k]=t.value;saveCfg('sections')},
 qtN:t=>{S.qtypes[+t.dataset.i].name=t.value;saveCfg('qtypes')},
 exN:t=>{S.exams[+t.dataset.i].name=t.value;saveCfg('exams')},
 pm:t=>{const p=curP();p[t.dataset.k]=t.value;savePat(p)},
 pgi:t=>{const p=curP();p.gi=t.value.split('\n').map(x=>x.trim()).filter(Boolean);savePat(p)},
 psec:t=>{const p=curP();p.secs[+t.dataset.si][t.dataset.k]=t.value;savePat(p)},
 sc:t=>{S.school[t.dataset.k]=t.value;saveCfg('school');const ph=document.querySelector('.fprev .ph');if(ph){ph.querySelector('.pn').textContent=S.school.name;ph.querySelector('.pa').textContent=S.school.addr}},
 scInst:t=>{S.school.inst=t.value.split('\n').map(x=>x.trim()).filter(Boolean);saveCfg('school')}
};
const num=(v,min=0)=>Math.max(min,parseInt(v,10)||0);
/* inputs (change) */
const C={
 w:t=>{W[t.dataset.k]=t.value;if(W.step===7)rr()},
 wt:t=>{W.pat.time=t.value;rr()},
 cus:t=>{const s=W.custom.secs[+t.dataset.si],k=t.dataset.k;s[k]=num(t.value,k==='marks'?1:0);if(s.attempt>s.count)s.attempt=s.count;rr()},
 bf:t=>{const k=t.dataset.k;BF[k]=t.value;if(k==='sub')BF.ch='';bankN=BANK_PAGE;rr()},
 f:t=>{const k=t.dataset.k;F[k]=k==='marks'||k==='std'?num(t.value,1):t.value;if(k==='std'){F.sub=(subsOf(F.std)[0]||{}).id;F.ch=(chs(F.sub)[0]||{}).id}if(k==='sub')F.ch=(chs(F.sub)[0]||{}).id;if(k==='marks'){const s=S.sections[Math.min(F.marks,4)-1];if(s)F.sec=s.id}rr()},
 fImg:async t=>{const f=t.files&&t.files[0];if(!f)return;try{const r=await compressImg(f,1200);F.img=r.data;F.iw=r.w;F.ih=r.h;rr()}catch(e){toast('આ ફાઇલ વાંચી શકાઈ નહીં.')}},
 logo:async t=>{const f=t.files&&t.files[0];if(!f)return;try{const r=await compressImg(f,240,'image/png');S.school.logo=r.data.length>45000?(await compressImg(f,200)).data:r.data;saveCfg('school');rr()}catch(e){toast('આ ફાઇલ વાંચી શકાઈ નહીં.')}},
 scw:t=>{S.school.wordFont=t.value;saveCfg('school')},
 exK:t=>{S.exams[+t.dataset.i].kind=t.value;saveCfg('exams')},
 pm:t=>{const p=curP(),k=t.dataset.k;p[k]=k==='marks'?num(t.value,1):t.value;savePat(p);rr()},
 psec:t=>{const p=curP(),s=p.secs[+t.dataset.si],k=t.dataset.k;if(k==='sec')s.sec=t.value;else{s[k]=num(t.value,k==='marks'?1:0);if(s.internal)s.attempt=s.count;if(s.attempt>s.count)s.attempt=s.count}savePat(p);rr()},
 pfq:t=>{PF.q=t.value;rr()},pfs:t=>{PF.sub=t.value;rr()},
 pkCh:t=>{PK.ch=t.value;pickModal()},
 co:t=>{const k=t.dataset.k;CO[k]=t.value;if(k==='sub')CO.chs=chs(CO.sub).map(c=>c.id);rr()},
 bkFile:t=>{const f=t.files&&t.files[0];if(!f)return;const fr=new FileReader();fr.onload=()=>{let d;try{d=JSON.parse(fr.result)}catch(e){return toast(ERR.invalid_backup)}if(!d||d.app!=='qpg')return toast(ERR.invalid_backup);
  const n=(d.tables&&d.tables.questions||[]).length;confirmBox(`આ ફાઇલમાંથી બધો ડેટા પાછો લાવવો છે? (${n} પ્રશ્નો, તારીખ ${esc(String(d.at||'').slice(0,10))}) હાલનો ડેટા બદલાઈ જશે — તે પહેલાં તેનો બેકઅપ આપોઆપ લેવાશે.`,async()=>{toast('પુનઃસ્થાપન થાય છે…',30000);try{await call('importAll',{data:d});await loadAll();startApp();toast('ડેટા પુનઃસ્થાપિત થયો.')}catch(e){toast(emsg(e))}},'પુનઃસ્થાપિત કરો')};fr.readAsText(f);t.value=''}
};
function editPaperText(t){const [si,i,alt]=t.dataset.edit.split(':').map(Number),s=W&&W.slots&&W.slots[si]&&W.slots[si][i];if(!s)return;const q=qq(alt?s.alt:s.q);if(!q)return;const v=t.innerText.trim(),val=!v||v===q.text?null:v,old=alt?s.at:s.t;if(val===old)return;if(alt)s.at=val;else s.t=val;showPages($('#pages'),paperDoc(paperOfW(),true));toast('ફેરફાર આ પ્રશ્નપત્રમાં લાગુ થયો.')}

/* events */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const f=A[b.dataset.act];if(f){e.preventDefault();f(b,e)}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.in&&I[t.dataset.in])I[t.dataset.in](t)});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.ch&&C[t.dataset.ch])C[t.dataset.ch](t)});
document.addEventListener('focusout',e=>{const t=e.target.closest&&e.target.closest('[data-edit]');if(t)editPaperText(t)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#ov').classList.contains('on'))closeM();const t=e.target.closest&&e.target.closest('[data-edit]');if(t&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();t.blur()}});
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeM()});
window.addEventListener('afterprint',()=>{$('#printArea').innerHTML=''});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(S&&(cur==='create'&&W&&W.step===7||cur==='collection'))rr()});
boot();
}
