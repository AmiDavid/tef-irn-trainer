/*
 * « Jour J » (build 53): once the learner has set the exam date (S.examDate), the last 14 days change shape.
 *   - taper, 14 to 2 days before: one examen blanc every 3 days (13, 10, 7 and 4 days before), the smallest question
 *     size, review of weak points first, and no new subject in the last 7 days;
 *   - eve, 1 day before: a 15-minute warm-up only (flashcards and a short review), nothing new;
 *   - exam day: one calm card, no tasks;
 *   - after the date: the countdown stops and the app asks for a new date, or to clear it.
 * With no date nothing changes. plan() and label() are pure and also load from Node (tests/jourj.test.cjs);
 * the small sheet behind the countdown line needs a page. Nothing here writes to the course record: an unfinished
 * subject stays where it is and comes back when the date moves. No network call.
 * The advice is the app's own: general study sense, never presented as coming from the exam's organisers.
 */
(function(root){
  const DAY=864e5,TAPER=14,NO_NEW=7,MOCK_AT=[13,10,7,4],MOCK_GAP=3,SMALL=10,WARMUP_MIN=15;
  const isDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s));
  const diff=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DAY);
  const shift=(day,n)=>new Date(Date.parse(day)+n*DAY).toISOString().slice(0,10);
  /* A finished mock is saved with a full timestamp: bring it back to the learner's calendar day. */
  const localDayOf=v=>{if(isDay(v))return v;const d=new Date(v);if(isNaN(d))return '';return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
  const isMock=m=>m&&(m.type==='full'||m.type==='mini');

  /* today and examDate are YYYY-MM-DD; mocks is S.mocks ({date, type}), newest first or not. */
  function plan(today,examDate,mocks){
    const base={type:'none',daysLeft:null,examDate:'',newTopic:true,size:null,reviewFirst:false,mock:null,mockDays:[],warmup:0};
    if(!isDay(today)||!isDay(examDate))return base;
    const left=diff(today,examDate),p={...base,examDate,daysLeft:left};
    if(left<0)return {...p,type:'passed'};
    if(left===0)return {...p,type:'exam',newTopic:false};
    if(left===1)return {...p,type:'eve',newTopic:false,size:SMALL,warmup:WARMUP_MIN};
    if(left>TAPER)return {...p,type:'normal'};
    p.type='taper';p.newTopic=left>NO_NEW;p.size=SMALL;p.reviewFirst=true;
    p.mockDays=MOCK_AT.map(n=>shift(examDate,-n));
    const days=(mocks||[]).filter(isMock).map(m=>({day:localDayOf(m.date),type:m.type})).filter(m=>m.day&&m.day<=today);
    const doneToday=days.some(m=>m.day===today);
    /* The mock day this one answers: today, or the latest one missed (a missed mock moves to the next day, but never
       into the last 3 days, which stay light). */
    const due=MOCK_AT.filter(n=>n>=left).pop(),dueDay=due===undefined?null:shift(examDate,-due);
    const owed=dueDay!==null&&(due===left||(left>=MOCK_GAP+1&&!days.some(m=>m.day>=dueDay&&m.day<today)));
    if(owed){
      const lastFull=days.filter(m=>m.type==='full'&&m.day<today).map(m=>m.day).sort().pop();
      p.mock={kind:lastFull&&diff(lastFull,today)<MOCK_GAP?'mini':'full',done:doneToday};
    }
    return p;
  }
  /* The countdown line on the home screen. A passed date is never shown as coming. */
  function label(p){
    if(!p||p.type==='none'||p.type==='passed')return 'Objectif : B2 au TEF IRN';
    if(p.type==='exam')return 'Jour J : c’est aujourd’hui';
    if(p.type==='eve')return 'Examen demain : échauffement léger';
    return `Examen dans ${p.daysLeft} jours : objectif B2`;
  }
  const api={plan,label,isDay,TAPER,NO_NEW,MOCK_AT,SMALL,WARMUP_MIN};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.TEF_JOURJ=api;
  if(typeof document==='undefined')return;

  /* ---------- page ---------- */
  const app=()=>root.TEF_APP,S=()=>app().S;
  const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const todayIso=()=>root.TEF_DAILY?root.TEF_DAILY._localDay():localDayOf(new Date().toISOString());
  const fr=iso=>new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  const now=()=>plan(todayIso(),S().examDate,S().mocks);
  function refresh(){app().save();app().today();root.TEF_DAILY?.render();const i=document.querySelector('#examDate');if(i)i.value=S().examDate||''}
  function setDate(v){
    if(v&&!isDay(v)){app().toast('Cette date n’est pas valide.');return false}
    S().examDate=v||'';
    if(S().jourJ)delete S().jourJ.askedOn;
    refresh();app().toast(v?'Date d’examen enregistrée.':'Date d’examen effacée.');return true;
  }
  /* The one place a mock starts from the routine: a later gate (exam pass) goes here. */
  function startMock(kind){app().close();app().show('mock');root.TEF_EXAM?.startMock(kind==='mini'?'mini':'full')}
  /* The sheet behind the countdown line: what the routine is, the mock days, and the date itself. */
  function open(){
    const p=now(),t=todayIso();
    const intro={none:'Indique ta date d’examen : les 14 derniers jours s’adapteront tout seuls.',
      normal:`Encore ${p.daysLeft} jours. La routine « Jour J » commence 14 jours avant l’examen ; d’ici là, rien ne change.`,
      taper:`Encore ${p.daysLeft} jours : la routine « Jour J » est en cours.`,
      eve:'C’est demain. Ce soir, seulement un échauffement de 15 minutes.',
      exam:'C’est aujourd’hui. Pas d’exercices : fais confiance à ton travail.',
      passed:`Ta date d’examen (${fr(p.examDate)}) est passée. Choisis une nouvelle date, ou efface-la.`}[p.type];
    const mockDays=p.type==='taper'||p.type==='normal'?MOCK_AT.map(n=>new Date(Date.parse(p.examDate)-n*DAY).toISOString().slice(0,10)):[];
    app().modal('Jour J',`<div class="jj-sheet">
      <p>${esc(intro)}</p>
      <ul class="jj-rules">
        <li><strong>14 jours avant</strong> : 10 questions par jour, la révision des points faibles d’abord, un examen blanc tous les 3 jours.</li>
        <li><strong>7 jours avant</strong> : plus de nouveau sujet. Un sujet commencé peut être terminé.</li>
        <li><strong>La veille</strong> : 15 minutes d’échauffement, rien de nouveau.</li>
        <li><strong>Le jour J</strong> : aucune tâche.</li>
      </ul>
      ${mockDays.length?`<p class="muted">Examens blancs prévus : ${mockDays.map(d=>`<span class="chip ${d<t?'jj-past':''}">${esc(fr(d))}</span>`).join(' ')}</p>`:''}
      <div class="jj-date"><div class="field"><label for="jjDate">Date de l’examen</label><input type="date" id="jjDate" value="${esc(isDay(S().examDate)?S().examDate:'')}" min="${esc(t)}"></div>
      <div class="button-row"><button class="btn" id="jjSave">Enregistrer</button>${S().examDate?'<button class="btn ghost" id="jjClear">Effacer la date</button>':''}</div></div>
      <p class="muted jj-note">Conseils d’organisation de Pasko, pas une consigne des organisateurs de l’examen.</p>
    </div>`);
    const q=s=>document.querySelector(s);
    q('#jjSave').onclick=()=>{const v=q('#jjDate').value;if(!v){app().toast('Choisis une date.');return}if(setDate(v))app().close()};
    if(q('#jjClear'))q('#jjClear').onclick=()=>{setDate('');app().close()};
  }
  /* The gentle prompt with no date is shown until the learner answers « Plus tard ». */
  const askLater=()=>{S().jourJ=S().jourJ||{};S().jourJ.noPrompt=true;refresh()};
  const wantsPrompt=()=>!S().examDate&&!(S().jourJ&&S().jourJ.noPrompt);
  function bind(){
    const cd=document.querySelector('#examCountdown');if(!cd||cd.dataset.jj)return;
    cd.dataset.jj='1';cd.setAttribute('role','button');cd.setAttribute('tabindex','0');cd.classList.add('jj-open');
    cd.addEventListener('click',open);cd.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}});
  }
  Object.assign(api,{now,open,setDate,startMock,askLater,wantsPrompt,bind,fr});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})(typeof window!=='undefined'?window:globalThis);
