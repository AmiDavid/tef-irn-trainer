/* TEF B2 Coach — « Leçon du jour »: one grammar topic per day, in learning order.
   Steps: 1 read the lesson · 2 copy it into the notebook · 3 basic questions · 4 review of earlier topics (from day 2).
   An unfinished day carries over to the next day; review questions are picked by spacing (yesterday, ~3, ~7, ~14, ~28
   lessons ago) and by weakness, preferring questions answered wrong or never seen. « Encore 10 questions » adds more.
   Build 55: with an exam date, the last 14 days follow jourj.js (smallest size, review first, a mock every 3 days, no new
   subject in the last 7 days, a warm-up on the eve, nothing on the day). */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=()=>window.TEF_APP,S=()=>app().S,D=()=>app().D;
const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* Daily amounts: questions on the new topic (b) and review questions (r). */
const SIZES={10:{b:10,r:8,c:10},15:{b:15,r:12,c:15},25:{b:25,r:20,c:20}}; // b: basic questions, r: review, c: contrôle
const MORE=10;

/* Local calendar day (Paris time on his phone), overridable in tests. */
const localDay=()=>{if(window.__TEF_TODAY__)return window.__TEF_TODAY__;const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const dayDiff=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const frDate=iso=>new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const path=()=>D().grammar.slice().sort((a,b)=>(a.order??999)-(b.order??999)).map(g=>g.id);
const card=id=>D().grammar.find(g=>g.id===id);
const items=id=>window.TEF_TOPIC?TEF_TOPIC.practiceItems(id):[];
const lvl=(id,i)=>window.TEF_TOPIC?TEF_TOPIC.levelOf(id,i):1;

function C(){
  const s=S();s.course=s.course||{};const c=s.course;
  c.done=c.done||{};c.seq=c.seq||[];c.qlog=c.qlog||{};c.lastReview=c.lastReview||{};c.ctrl=c.ctrl||{};c.parked=c.parked||{};
  if(!SIZES[c.size])c.size=15;
  return c;
}
/* « Jour J » (build 55): today's shape from the exam date; with no date, or far from it, nothing changes. */
const JJ=()=>window.TEF_JOURJ,jj=()=>JJ()?JJ().plan(localDay(),S().examDate,S().mocks):{type:'none',newTopic:true};
/* The learner's own size is kept; the taper only reads the smallest one while it lasts. */
const size=()=>SIZES[jj().size]||SIZES[C().size];
const save=()=>app().save();

/* ---------- the day ---------- */
/* Build 46: a subject left before it was finished keeps its steps (read, copy, basic questions, contrôle) in c.parked and
   gets them back when it becomes the subject of the day again. */
function newDay(topicId,date){
  const c=C(),p=topicId&&c.parked[topicId];
  c.day={date,topicId,n:c.seq.length+1,read:false,copy:false,practice:null,ctrl:null,review:null,complete:false};
  if(p){Object.assign(c.day,{read:!!p.read,copy:!!p.copy,practice:p.practice||null,ctrl:p.ctrl||null,resumed:true});delete c.parked[topicId]}
  return c.day;
}
function park(d){
  if(!d||d.complete||!d.topicId||!(d.read||d.copy||d.practice||d.ctrl))return;
  C().parked[d.topicId]={read:!!d.read,copy:!!d.copy,practice:d.practice||null,ctrl:d.ctrl||null,date:d.date};
}
function ensureDay(){
  const c=C(),t=localDay();let d=c.day;
  if(d&&d.date===t&&d.light&&jj().newTopic)d=c.day=null; // the exam date moved: today gets its subject back
  if(d&&d.date===t&&(d.topicId===null||card(d.topicId)))return d;
  if(d&&!d.complete&&d.topicId&&card(d.topicId)){
    // Unfinished lesson: carry it over, keep the steps already done, pick fresh review questions.
    d.date=t;d.carried=true;if(!d.review)d.reviewKeys=null;save();return d;
  }
  const next=path().find(id=>!c.done[id]);
  // Last 7 days before the exam: no new subject. The day is review only; the path goes on after the date.
  if(next&&!jj().newTopic){c.day={date:t,topicId:null,complete:false,light:true};save();return c.day}
  d=next?newDay(next,t):(c.day={date:t,topicId:null,complete:true,finishedCourse:true});
  save();return d;
}
const earlier=d=>C().seq.filter(id=>id!==d.topicId);
const hasReview=d=>earlier(d).length>0;
function isComplete(d){return !!(d.read&&d.copy&&d.practice&&d.ctrl&&(d.review||!hasReview(d)))}
function checkComplete(){
  const c=C(),d=c.day;
  if(!d||d.complete||!d.topicId||!isComplete(d))return;
  d.complete=true;
  c.done[d.topicId]={date:d.date,practice:d.practice,ctrl:d.ctrl||null,review:d.review||null};
  if(!c.seq.includes(d.topicId))c.seq.push(d.topicId);
  S().done.lesson=true;
  save();app().toast('Leçon du jour terminée. Bravo !');
}
function mark(step){
  const d=ensureDay();if(!d.topicId)return;
  if(step==='read')d.read=true;
  if(step==='copy'){d.copy=true;d.read=true}
  save();checkComplete();render();
}
const stepDone=step=>{const d=C().day;return !!(d&&d.date===localDay()&&d[step])};
const isTodayTopic=id=>{const d=ensureDay();return !!d.topicId&&d.topicId===id&&!d.complete};

/* ---------- picking questions ---------- */
/* Spaced repetition (build 41): each right answer in a row puts the question to rest for longer (4, 10, 25, 60, then 120 days);
   a wrong answer resets it, and it comes back first. L.n = right answers in a row (older entries without n count as 1). */
const REST=[4,10,25,60,120];
const streakOf=L=>!L||!L.ok?0:(L.n||1);
const restDays=L=>{const n=streakOf(L);return n?REST[Math.min(n,REST.length)-1]:0};
/* Days until a question is back: > 0 while it rests. */
const restLeft=L=>L&&L.ok&&L.d?restDays(L)-dayDiff(L.d,localDay()):0;
function logAnswer(tid,i,ok){if(typeof i!=='number')return;const k=tid+':'+i,L=C().qlog[k];C().qlog[k]={t:Date.now(),d:localDay(),ok:ok?1:0,n:ok?streakOf(L)+1:0,...(window.TEF_ERRMAP?.bump(L,ok)||{})}} // a, m: answers and misses, for the error map (errmap.js, build 53)
const resting=(tid,i)=>restLeft(C().qlog[tid+':'+i])>0;
const seenCount=id=>Object.keys(C().qlog).filter(k=>k.startsWith(id+':')).length;
/* How far the learner is through a topic's bank: questions seen, and those whose last answer was wrong (they come back first). */
function coverage(id){const log=C().qlog,n=items(id).length;let seen=0,wrong=0,rest=0;for(let i=0;i<n;i++){const L=log[id+':'+i];if(L){seen++;if(!L.ok)wrong++;else if(restLeft(L)>0)rest++}}return {n,seen,wrong,rest}}
const coverageText=id=>{const v=coverage(id);return `${v.seen}/${v.n} vues${v.wrong?` · ${v.wrong} à revoir`:''}${v.rest?` · ${v.rest} au repos`:''}`};
/* Candidates of one topic, best first: answered wrong, then never seen, then right answers whose rest is over (longest ago
   first). Questions answered today come after those, and resting questions last, the one closest to coming back first
   (only used when nothing else is left). */
function ranked(id,avoid){
  const log=C().qlog,today=localDay();
  return items(id).map((x,i)=>{const L=log[id+':'+i],left=restLeft(L);return {i,key:id+':'+i,lv:lvl(id,i),bad:!!x.flagged||!!window.TEF_TOPIC?.isFlagged?.(x),today:!!(L&&L.d===today),rest:left>0?1:0,left:Math.max(0,left),pr:!L?1:L.ok?2:0,t:L?L.t:0,r:Math.random()}})
    .filter(o=>!o.bad&&(!avoid||!avoid.has(o.key)))
    .sort((a,b)=>(a.rest-b.rest)||(a.left-b.left)||(a.today-b.today)||(a.pr-b.pr)||(a.t-b.t)||(a.r-b.r));
}
/* Build 42: within a set, at most about a fifth of the questions may share one short answer (« de », « d’ »…); the others wait
   further down the list and only fill up when nothing else is left. */
const capOf=n=>Math.max(2,Math.ceil(n*.2));
const varied=(id,list,n)=>window.TEF_TOPIC?.diversify?TEF_TOPIC.diversify(list,capOf(n),o=>items(id)[o.i]):list;
/* n questions on one topic, presented from easy to hard (used by topic series and « Encore »). */
function pickFrom(id,n,opt){
  const r=varied(id,ranked(id),n),fresh=r.filter(o=>!o.today&&!o.rest);
  return ((opt&&opt.fresh)?fresh:r).slice(0,n).sort((a,b)=>a.lv-b.lv||a.r-b.r).map(o=>o.i);
}
/* Everything already done today: go round again, today's mistakes first, then the questions answered longest ago. Easy → hard. */
function pickAgain(id,n,avoid){
  return ranked(id).filter(o=>!(avoid&&avoid.has(o.i))).slice(0,n).sort((a,b)=>a.lv-b.lv||a.r-b.r).map(o=>o.i);
}
/* The day's basic set: mostly level 1, then level 2; level 3 only to fill up. Easy → hard. */
function pickBasic(id,n){
  const all=varied(id,ranked(id),n),take=[],used=new Set();
  const grab=(pred,k)=>{for(const o of all){if(take.length>=n||k<=0)break;if(!used.has(o.key)&&pred(o)){take.push(o);used.add(o.key);k--}}};
  const n1=Math.round(n*.6);
  grab(o=>o.lv===1,n1);grab(o=>o.lv===2,n-take.length);grab(o=>o.lv<=2,n-take.length);grab(()=>true,n-take.length);
  return take.sort((a,b)=>a.lv-b.lv||a.r-b.r).map(o=>o.i);
}
/* ---------- the contrôle (build 33) ----------
   End-of-subject test: n questions of every level, past mistakes first (up to 40 %), a quarter automatic drills when the
   topic has some, shuffled; no fiche during the test. 80 % validates the subject (and ticks « Questions de base »). */
const PASS=.8;
function pickControl(id,n){
  const all=shuffle(ranked(id)),mist=all.filter(o=>o.pr===0).slice(0,Math.ceil(n*.4)),used=new Set(mist.map(o=>o.key));
  const gen=window.TEF_GEN?.has(id)?Math.round(n/4):0,take=[...mist];
  const byLv=[1,2,3].map(l=>all.filter(o=>o.lv===l&&!used.has(o.key)));
  for(let k=0;take.length<n-gen&&byLv.some(a=>a.length);k++){const a=byLv[[1,0,2][k%3]];if(a.length)take.push(a.shift())}
  let list=asItems(id,take.map(o=>o.i));
  if(list.length<n)list=[...list,...(window.TEF_GEN?.make(id,n-list.length)||[])];
  return shuffle(list).slice(0,n);
}
function control(id,fromToday){
  if(!card(id))return false;
  const d=ensureDay(),today=!!fromToday&&d.topicId===id,n=size().c,list=pickControl(id,n);
  if(!list.length){app().toast('Pas encore assez de questions pour un contrôle sur ce sujet.');return false}
  window.TEF_TOPIC.session({key:today?'daily-ctrl':'ctrl-'+id,title:'Contrôle · '+card(id).title,items:list,test:true,topicId:id,
    back:today?{label:'Leçon du jour',fn:toToday}:{label:card(id).title,fn:()=>window.TEF_TOPIC.open(id)},
    endPrimary:today?{label:'Retour à la leçon du jour',fn:toToday}:null,
    more:{label:'Refaire un contrôle',fn:()=>control(id,today)},
    onEnd:({ok,total})=>{
      const c=C(),pass=total>0&&ok/total>=PASS,res={ok,total,date:localDay()},k=c.ctrl[id]||{tries:0};
      k.tries=(k.tries||0)+1;k.last=res;if(!k.best||ok/total>k.best.ok/k.best.total)k.best=res;if(pass&&!k.passed)k.passed=localDay();
      c.ctrl[id]=k;
      const day=c.day;
      if(today&&day&&day.date===localDay()&&day.topicId===id){
        if(pass){day.ctrl={ok,total};if(!day.practice)day.practice={ok,total,via:'ctrl'}}else day.ctrlTry={ok,total};
      }
      save();checkComplete();
      const need=Math.ceil(total*PASS);
      return {pass,msg:pass?`✓ Sujet validé (il fallait ${need}/${total}).${today?' Tu peux passer au suivant.':''}`
        :`Il faut ${need}/${total} pour valider. Revois les règles ci-dessous dans ta fiche, puis refais le contrôle${today?' (aujourd’hui ou demain)':''}.`};
    }});
  return true;
}
function pickItems(id,q,avoid){
  const r=varied(id,ranked(id,avoid).filter(o=>!o.today),q),take=r.filter(o=>!o.rest).slice(0,q);
  if(take.length<q){window.TEF_TOPIC?.topUp?.(id);take.push(...r.filter(o=>o.rest).slice(0,q-take.length))} // short: new AI questions on the way; meanwhile the soonest back
  return take.map(o=>o.key);
}
function pickReview(d,total){
  total=total||size().r;
  const L=earlier(d);if(!L.length)return [];
  const c=C(),today=localDay();
  const acc=id=>{const s=S().gstats[id];return s&&s.n>=4?s.ok/s.n:null};
  const scored=L.map((id,ix)=>{
    const age=L.length-ix; // 1 = the most recent lesson
    let s=age===1?6:age<=3?4:(age>=6&&age<=8)?4:(age>=13&&age<=15)?3:(age>=27&&age<=29)?3:1;
    const a=acc(id);if(a!==null){if(a<.6)s+=4;else if(a<.8)s+=2}
    const k=c.ctrl[id];if(k&&!k.passed)s+=4;
    const last=c.lastReview[id]||c.done[id]?.date;if(last)s+=Math.min(30,Math.max(0,dayDiff(last,today)))/10;
    return {id,s};
  }).sort((a,b)=>b.s-a.s);
  const quota=[4,3,3,2,2,2,1,1,1,1,1,1],alloc=new Map();let sum=0;
  scored.forEach((t,k)=>{if(sum>=total)return;const q=Math.min(Math.round((quota[k]??1)*total/12)||1,total-sum);alloc.set(t.id,q);sum+=q});
  for(let guard=0;sum<total&&guard<30;guard++){ // few earlier topics: give each a bit more
    let added=false;
    for(const t of scored){if(sum>=total)break;const cur=alloc.get(t.id)||0;if(cur<Math.min(scored.length<=2?total:Math.max(6,Math.ceil(total/2)),items(t.id).length)){alloc.set(t.id,cur+1);sum++;added=true}}
    if(!added)break;
  }
  const avoid=new Set(),keys=[];
  for(const [id,q] of alloc){const k=pickItems(id,q,avoid);k.forEach(x=>avoid.add(x));keys.push(...k)}
  return shuffle(keys);
}
function reviewKeys(d){
  if(!hasReview(d))return [];
  if(!d.reviewKeys||!d.reviewKeys.length){d.reviewKeys=pickReview(d);save()}
  return d.reviewKeys;
}

/* ---------- sessions ---------- */
function toToday(){history.replaceState(null,'',location.pathname+location.search);app().show('today')}
const asItems=(tid,idx)=>idx.map(i=>({tid,i,x:items(tid)[i]})).filter(o=>o.x);
const fromKeys=keys=>keys.map(k=>{const [tid,i]=k.split(':');return {tid,i:+i,x:items(tid)[+i]}}).filter(o=>o.x);
function start(kind){
  const d=ensureDay();
  let list,title,more;
  if(kind==='daily-basic'||kind==='daily-more'){
    if(!d.topicId)return false;
    const n=kind==='daily-basic'?size().b:MORE;
    list=asItems(d.topicId,kind==='daily-basic'?pickBasic(d.topicId,n):pickFrom(d.topicId,n,{fresh:true}));
    if(list.length<n)list=[...list,...(window.TEF_GEN?.make(d.topicId,n-list.length)||[])]; // bank used up today: automatic drills
    title=(kind==='daily-basic'?'Questions de base · ':'Encore des questions · ')+card(d.topicId).title;
    more={label:`Encore ${MORE} questions`,fn:()=>start('daily-more')};
  }else if(kind==='daily-review'||kind==='daily-review-more'){
    const keys=kind==='daily-review'&&!d.finishedCourse?reviewKeys(d):pickReview(d.finishedCourse?{topicId:null}:d,kind==='daily-review'?size().r:MORE);
    list=fromKeys(keys);
    title=kind==='daily-review'?'Révision des sujets précédents':'Encore de la révision';
    more={label:`Encore ${MORE} questions de révision`,fn:()=>start('daily-review-more')};
  }else if(kind==='daily-ctrl'){
    return d.topicId?control(d.topicId,true):false;
  }else return false;
  if(!list.length){app().toast('Plus de nouvelles questions pour aujourd’hui : reviens demain !');return false}
  const counts=kind==='daily-basic'||kind==='daily-review';
  window.TEF_TOPIC.session({key:kind,title,items:list,mixed:kind.startsWith('daily-review'),subtitle:true,
    back:{label:'Leçon du jour',fn:toToday},
    endPrimary:{label:'Retour à la leçon du jour',fn:toToday},more,extraMore:kind.startsWith('daily-review')?null:window.TEF_TOPIC.moreFor(d.topicId),
    onEnd:counts?({ok,total,by})=>{
      const day=C().day;if(!day||day.date!==localDay())return;
      if(kind==='daily-basic'&&!day.practice)day.practice={ok,total};
      if(kind==='daily-review'&&!day.review){day.review={ok,total,topics:Object.keys(by)};Object.keys(by).forEach(t=>C().lastReview[t]=localDay());if(day.light){C().light=C().light||{};C().light[localDay()]=1}}
      save();checkComplete();
    }:null});
  return true;
}
const resume=kind=>/^daily-(basic|more|review|review-more|ctrl)$/.test(kind)?start(kind):/^ctrl-g\d+$/.test(kind)?control(kind.slice(5)):false;

/* ---------- navigation helpers ---------- */
function advance(id){
  const c=C(),d=ensureDay();
  const next=id||path().find(x=>!c.done[x]&&x!==d.topicId);
  if(!next)return;
  park(d);newDay(next,localDay());save();render();
}
function setSize(n){
  const c=C(),d=c.day;if(!SIZES[n])return;
  c.size=n;if(d&&!d.review)d.reviewKeys=null;save();render();
}
function streak(){
  const dates=new Set([...Object.values(C().done).map(v=>v.date),...Object.keys(C().light||{})]); // a light day before the exam keeps the streak
  let n=0,t=localDay();
  if(!dates.has(t))t=new Date(Date.parse(t)-864e5).toISOString().slice(0,10);
  while(dates.has(t)){n++;t=new Date(Date.parse(t)-864e5).toISOString().slice(0,10)}
  return n;
}

/* ---------- card on the Today screen ---------- */
function render(){
  const root=$('#lessonDay');if(!root||!window.TEF_TOPIC)return;
  const J=jj();
  root.classList.toggle('jj-quiet',J.type==='exam'||J.type==='eve'); // styles.css hides the extra tasks below the card
  if(J.type==='exam'||J.type==='eve'){renderJourJ(root,J);return} // no lesson record is touched on these two days
  const c=C(),d=ensureDay(),P=path(),total=P.length,doneN=c.seq.length,st=streak(),sz=size();
  const taper=J.type==='taper';
  const mapHTML=`<details class="course-map"><summary>Mon parcours : ${doneN}/${total} sujets</summary><ol class="course-list">${P.map(id=>{const g=card(id),dn=c.done[id],cur=d.topicId===id&&!d.complete;return `<li class="${dn?'is-done':cur?'is-today':''}"><span class="cl-title">${esc(g.title)}</span><span class="cl-meta">${dn?`✓ ${esc(frDate(dn.date))} · ${coverageText(id)}`:cur?`aujourd’hui · ${coverageText(id)}`:`<button class="link-btn" data-choose="${id}">Faire ce sujet</button>`}</span></li>`}).join('')}</ol></details>`;
  const upd=window.TEF_TOPIC?.notebookUpdates?.()||[];
  const updHTML=upd.length?`<div class="ld-updates"><strong>📌 À ajouter dans ton cahier</strong><span>Ces leçons, que tu as déjà recopiées, ont été complétées :</span><div class="ld-upd-list">${upd.map(u=>`<button class="chip-btn" data-upd="${u.id}">${esc(u.title)} · ${u.n}</button>`).join('')}</div></div>`:'';
  const sizeHTML=taper?`<div class="ld-size"><span class="muted">Dernière ligne droite : 10 questions par jour + ${sz.r} de révision. Ton réglage (${c.size}) revient après l’examen.</span></div>`:`<div class="ld-size"><span>Questions par jour</span><div class="seg" role="group" aria-label="Questions par jour">${Object.keys(SIZES).map(k=>`<button class="seg-btn ${+k===c.size?'active':''}" data-size="${k}" aria-pressed="${+k===c.size}">${k}</button>`).join('')}</div><span class="muted">+ ${sz.r} de révision</span></div>`;
  const jjHTML=jjBanner(J),mockStep=J.mock?{k:'mock',t:J.mock.kind==='mini'?'Mini-examen':'Examen blanc',s:J.mock.done?'Fait aujourd’hui. Regarde tes résultats dans « Examens ».':J.mock.kind==='mini'?'Ton dernier examen blanc complet a moins de 3 jours : aujourd’hui, le mini-examen (environ 15 minutes).':'Un examen blanc tous les 3 jours avant le jour J, en conditions réelles. Prévois le temps nécessaire.',done:J.mock.done,go:()=>JJ().startMock(J.mock.kind),cta:'Commencer',again:'Refaire'}:null;
  if(d.light&&!d.finishedCourse){renderLight(root,J,d,{mapHTML,updHTML,sizeHTML,jjHTML,mockStep,st});return}
  if(d.finishedCourse){
    root.innerHTML=`${jjHTML}<div class="ld-head"><div class="plaque"><span class="plaque-top">Parcours terminé</span><span class="plaque-name">Les ${total} sujets</span></div></div>${updHTML}<p>Tu as fait tous les sujets de grammaire. Continue chaque jour avec une révision mélangée.</p><div class="button-row"><button class="btn" id="ldReview">Révision du jour</button></div>${sizeHTML}${mapHTML}`;
    $('#ldReview').onclick=()=>start('daily-review');bindCommon(root);return;
  }
  const g=card(d.topicId),idx=P.indexOf(d.topicId)+1,rev=hasReview(d),bank=items(d.topicId).length;
  const revTopics=rev?[...new Set(reviewKeys(d).map(k=>k.split(':')[0]))].map(t=>card(t).title):[];
  const steps=[
    {k:'read',t:'Lire la leçon',s:'La règle, le tableau, les exemples et les astuces.',done:d.read,go:()=>TEF_TOPIC.open(d.topicId,'today'),cta:'Lire',again:'Revoir'},
    {k:'copy',t:'Recopier dans mon cahier',s:'La fiche d’une page qui résume tout le sujet, à recopier à la main (ou la version complète, au choix).',done:d.copy,go:()=>TEF_TOPIC.copy(d.topicId,'today'),cta:'Ouvrir la version cahier',again:'Revoir'},
    {k:'practice',t:'Questions de base',s:d.practice?`Score : ${d.practice.ok}/${d.practice.total} · ${bank} exercices sur ce sujet en tout.`:`${Math.min(sz.b,bank)} questions sur ce sujet, des plus simples aux plus difficiles, corrigées tout de suite.`,done:!!d.practice,go:()=>start(d.practice?'daily-more':'daily-basic'),cta:'Commencer',again:`Encore ${MORE}`},
  ];
  steps.push({k:'ctrl',t:'Contrôle',s:d.ctrl?`Réussi : ${d.ctrl.ok}/${d.ctrl.total} ✓ Sujet validé.`:d.ctrlTry?`Dernier essai : ${d.ctrlTry.ok}/${d.ctrlTry.total}. Il faut 80 % : revois les règles indiquées, puis réessaie.`:`${sz.c} questions sur tout le sujet, sans la fiche. 80 % pour valider le sujet et passer au suivant.`,done:!!d.ctrl,go:()=>start('daily-ctrl'),cta:'Commencer',again:'Refaire'});
  const revStep=rev?{k:'review',t:'Révision',s:d.review?`Score : ${d.review.ok}/${d.review.total}`:`${reviewKeys(d).length} questions sur : ${revTopics.join(', ')}.`,done:!!d.review,go:()=>start(d.review?'daily-review-more':'daily-review'),cta:'Commencer',again:`Encore ${MORE}`}:null;
  if(revStep)taper?steps.unshift(revStep):steps.push(revStep); // taper: weak points first
  if(mockStep)steps.push(mockStep);
  const curIdx=steps.findIndex(s=>!s.done);
  const next=P.find(id=>!c.done[id]&&id!==d.topicId);
  root.innerHTML=`${jjHTML}
    <div class="ld-head">
      <div class="plaque" title="${esc(g.title)}"><span class="plaque-top">Jour ${d.n} · sujet ${idx}/${total}</span><span class="plaque-name">${esc(g.title)}</span></div>
      <div class="ld-meta">${st?`<span class="chip">🔥 ${st} jour${st>1?'s':''} d’affilée</span>`:''}<span class="chip">${doneN}/${total} sujets faits</span></div>
    </div>
    <p class="ld-short">${esc(g.short)}</p>
    ${updHTML}
    ${d.carried&&!d.complete?'<p class="ld-carry">On reprend la leçon d’hier : termine les étapes qui restent avant de passer au sujet suivant.</p>':''}
    ${d.complete?`<div class="ld-done"><strong>✓ Leçon du jour terminée</strong><span>${d.practice?`Questions de base ${d.practice.ok}/${d.practice.total}`:''}${d.review?` · Révision ${d.review.ok}/${d.review.total}`:''}</span>${next&&J.newTopic?`<span>Demain : <b>${esc(card(next).title)}</b></span>`:next?'<span>Plus de nouveau sujet avant l’examen : place à la révision.</span>':'<span>C’était le dernier sujet du parcours.</span>'}</div>`:''}
    <ol class="ld-steps">${steps.map((s,i)=>`<li class="ld-step ${s.done?'done':''} ${i===curIdx?'current':''}"><span class="ld-num" aria-hidden="true">${s.done?'✓':i+1}</span><div class="ld-text"><strong>${s.t}</strong><span>${esc(s.s)}</span></div><button class="btn ${i===curIdx?'':'ghost'} small" data-step="${s.k}">${s.done?s.again:s.cta}</button></li>`).join('')}</ol>
    ${d.complete?`<div class="button-row">${next&&J.newTopic?`<button class="btn ghost small" id="ldAdvance">Prendre de l’avance : ${esc(card(next).title)}</button>`:''}</div>`:''}
    ${sizeHTML}
    ${(window.TEF_TOPIC?.studied?.()||[]).length>1?'<div class="ld-mix"><button class="btn ghost small" id="ldMix">🎲 Mélange : 25 questions sur tout ce que j’ai étudié</button></div>':''}
    ${mapHTML}`;
  $$('[data-step]',root).forEach(b=>b.onclick=()=>steps.find(s=>s.k===b.dataset.step).go());
  $('#ldMix')&&($('#ldMix').onclick=()=>window.TEF_TOPIC.mix());
  $('#ldAdvance')&&($('#ldAdvance').onclick=()=>{advance();TEF_TOPIC.open(C().day.topicId,'today')});
  bindCommon(root);
}
/* ---------- « Jour J » (build 55) ---------- */
/* A line above the lesson: the taper, a passed date, or (once) the invitation to set a date. */
function jjBanner(J){
  if(J.type==='taper')return `<div class="jj-banner"><strong>🎯 Jour J dans ${J.daysLeft} jours</strong><span>${J.newTopic?'Révision d’abord, 10 questions par jour, un examen blanc tous les 3 jours.':'Plus de nouveau sujet : révision des points faibles, et un examen blanc tous les 3 jours.'}</span><button class="link-btn" data-jj="open">Voir la routine</button></div>`;
  if(J.type==='passed')return `<div class="jj-banner jj-passed"><strong>Ta date d’examen est passée</strong><span>${esc(JJ().fr(J.examDate))}. Tu repasses l’examen ? Choisis une nouvelle date, ou efface-la.</span><div class="button-row"><button class="btn small" data-jj="open">Nouvelle date</button><button class="btn ghost small" data-jj="clear">Effacer la date</button></div></div>`;
  if(J.type==='none'&&JJ()&&JJ().wantsPrompt())return `<div class="jj-banner jj-ask"><span>📅 Tu connais ta date d’examen ? Indique-la : les 14 derniers jours s’adapteront.</span><div class="button-row"><button class="btn ghost small" data-jj="open">Indiquer la date</button><button class="link-btn" data-jj="later">Plus tard</button></div></div>`;
  return '';
}
const stepsHTML=(steps,cur)=>`<ol class="ld-steps">${steps.map((s,i)=>`<li class="ld-step ${s.done?'done':''} ${i===cur?'current':''}"><span class="ld-num" aria-hidden="true">${s.done?'✓':i+1}</span><div class="ld-text"><strong>${s.t}</strong><span>${esc(s.s)}</span></div><button class="btn ${i===cur?'':'ghost'} small" data-step="${s.k}">${s.done?s.again:s.cta}</button></li>`).join('')}</ol>`;
const bindSteps=(root,steps)=>$$('[data-step]',root).forEach(b=>b.onclick=()=>steps.find(s=>s.k===b.dataset.step).go());
/* Last 7 days, no subject in progress: review of weak points, then the mock when it is a mock day. */
function renderLight(root,J,d,h){
  const rev=hasReview(d),steps=[];
  if(rev)steps.push({k:'review',t:'Révision des points faibles',s:d.review?`Score : ${d.review.ok}/${d.review.total}`:`${reviewKeys(d).length} questions sur les sujets où tu perds le plus de points.`,done:!!d.review,go:()=>start(d.review?'daily-review-more':'daily-review'),cta:'Commencer',again:`Encore ${MORE}`});
  if(h.mockStep)steps.push(h.mockStep);
  steps.push({k:'cards',t:'Cartes du jour',s:'Cinq minutes de vocabulaire, en répétition espacée.',done:!!S().done.cards,go:()=>app().show('flashcards'),cta:'Ouvrir',again:'Revoir'});
  const cur=steps.findIndex(s=>!s.done);
  root.innerHTML=`${h.jjHTML}<div class="ld-head"><div class="plaque"><span class="plaque-top">J − ${J.daysLeft}</span><span class="plaque-name">Révision</span></div><div class="ld-meta">${h.st?`<span class="chip">🔥 ${h.st} jour${h.st>1?'s':''} d’affilée</span>`:''}<span class="chip">${C().seq.length}/${path().length} sujets faits</span></div></div>
    <p class="ld-short">Pas de nouveau sujet cette semaine : on consolide ce que tu sais déjà. Le parcours reprend après l’examen.</p>${h.updHTML}
    ${stepsHTML(steps,cur)}${h.sizeHTML}${h.mapHTML}`;
  bindSteps(root,steps);bindCommon(root);
}
/* The eve (15-minute warm-up) and the day itself (no tasks). The day's lesson record is left as it is. */
function renderJourJ(root,J){
  if(J.type==='exam'){
    root.innerHTML=`<div class="jj-calm"><div class="plaque"><span class="plaque-top">Jour J</span><span class="plaque-name">C’est aujourd’hui</span></div>
      <p>Pas d’exercices aujourd’hui. Tu as fait le travail : lis chaque consigne jusqu’au bout, prends ton temps, et avance question par question.</p>
      <p class="jj-wish">Bonne chance !</p><button class="link-btn" data-jj="open">Changer la date</button></div>`;
    bindCommon(root);return;
  }
  const w=S().jourJ&&S().jourJ.warm===localDay()?S().jourJ:{},canRev=C().seq.length>0;
  const steps=[{k:'cards',t:'Cartes du jour',s:'Environ 5 minutes de vocabulaire que tu connais déjà.',done:!!w.cards,go:()=>{warm('cards');app().show('flashcards')},cta:'Ouvrir',again:'Revoir'}];
  if(canRev)steps.push({k:'review',t:'Révision courte',s:`${MORE} questions sur des sujets déjà faits. Rien de nouveau.`,done:!!w.review,go:()=>{warm('review');start('daily-review-more')},cta:'Commencer',again:'Refaire'});
  const cur=steps.findIndex(s=>!s.done);
  root.innerHTML=`<div class="ld-head"><div class="plaque"><span class="plaque-top">Veille de l’examen</span><span class="plaque-name">Échauffement · ${J.warmup} min</span></div></div>
    <p class="ld-short">C’est demain. Ce soir, on ne découvre plus rien : un quart d’heure pour se mettre en confiance, puis on s’arrête.</p>
    ${stepsHTML(steps,cur)}
    <div class="jj-banner"><strong>Ensuite</strong><span>Prépare tes affaires, vérifie le trajet et l’heure, et dors bien.</span><button class="link-btn" data-jj="open">Voir la routine</button></div>`;
  bindSteps(root,steps);bindCommon(root);
}
function warm(k){const s=S();s.jourJ=s.jourJ||{};if(s.jourJ.warm!==localDay()){s.jourJ.warm=localDay();delete s.jourJ.cards;delete s.jourJ.review}s.jourJ[k]=1;save()}
function bindCommon(root){
  $$('[data-jj]',root).forEach(b=>b.onclick=()=>{const a=b.dataset.jj;if(a==='open')JJ().open();if(a==='clear')JJ().setDate('');if(a==='later')JJ().askLater()});
  $$('[data-choose]',root).forEach(b=>b.onclick=()=>{advance(b.dataset.choose);window.scrollTo(0,0)});
  $$('[data-size]',root).forEach(b=>b.onclick=()=>setSize(+b.dataset.size));
  $$('[data-upd]',root).forEach(b=>b.onclick=()=>TEF_TOPIC.copy(b.dataset.upd));
}

function init(){render()}
window.TEF_DAILY={init,render,mark,start,resume,control,pickControl,pickAgain,order:id=>ranked(id).map(o=>o.i),resting,restLeft:(tid,i)=>Math.max(0,restLeft(C().qlog[tid+':'+i])),isTodayTopic,stepDone,logAnswer,ensureDay,pickFrom,seenCount,coverage,setSize,
  pickReview:()=>pickReview(ensureDay()),_localDay:localDay};
})();
