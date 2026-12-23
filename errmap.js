/*
 * « Carte de mes erreurs » (build 53): the fiche lines the learner misses most, over every subject, each with its miss rate
 * and a « Réviser » button that starts 10 questions on that line only.
 * The ranking and the question picker are pure: they load as a plain <script> (window.TEF_ERRMAP) and from Node
 * (module.exports), so later screens can reuse them. The screen itself sits in the « Mes erreurs » view.
 *
 * The course log (S.course.qlog, daily.js) holds one entry per question, keyed « topicId:index »: {t, d, ok, n} and, since
 * build 53, a = answers given and m = misses. An entry saved before build 53 has no a or m: it counts as one answer, a miss
 * when its last result was wrong. So old saved states load unchanged and the rates get truer with each answer.
 */
(function(root){
  const MIN=3,TOP=10,SERIES=10;
  /* Answers and misses of one log entry. */
  function counts(L){
    if(!L||typeof L!=='object')return {a:0,m:0};
    const a=Number.isInteger(L.a)&&L.a>0?L.a:1;
    const m=Number.isInteger(L.m)&&L.m>=0?Math.min(L.m,a):(L.ok?0:1);
    return {a,m};
  }
  /* The entry to save after one more answer (daily.js adds t, d, ok and n). */
  function bump(L,ok){const c=counts(L);return {a:c.a+1,m:c.m+(ok?0:1)}}
  const split=k=>{const p=String(k).lastIndexOf(':');return p<1?null:{tid:k.slice(0,p),i:Number(k.slice(p+1))}};
  /*
   * log: the course log. lineOf(tid,i) → {key, text, head?, kind?} for the fiche line behind a question, or null when
   * none matches. Usage lines (kind 'fu') are left out, as the rule matcher does. titleOf(tid) → the subject's name.
   * → [{tid, subject, key, text, head, n, miss, rate, qs:[indexes]}], most missed first. A line needs min answers and one miss.
   * Ties: more misses, then more answers, then the subject and the line, so the order never depends on the log's own order.
   */
  function rank(log,lineOf,opts){
    const o=opts||{},min=o.min||MIN,top=o.top||TOP,titleOf=o.titleOf||(t=>t),by=new Map();
    for(const k of Object.keys(log||{})){
      const q=split(k);if(!q||!Number.isInteger(q.i)||q.i<0)continue;
      const c=counts(log[k]);if(!c.a)continue;
      const l=lineOf(q.tid,q.i);if(!l||!l.key||l.kind==='fu')continue;
      const id=q.tid+'|'+l.key;let r=by.get(id);
      if(!r){r={tid:q.tid,subject:String(titleOf(q.tid)??q.tid),key:l.key,text:l.text||'',head:l.head||'',n:0,miss:0,qs:[]};by.set(id,r)}
      r.n+=c.a;r.miss+=c.m;r.qs.push(q.i);
    }
    const out=[...by.values()].filter(r=>r.n>=min&&r.miss>0);
    for(const r of out){r.rate=r.miss/r.n;r.qs.sort((a,b)=>a-b)}
    const cmp=(a,b)=>a<b?-1:a>b?1:0;
    out.sort((a,b)=>b.rate-a.rate||b.miss-a.miss||b.n-a.n||cmp(a.tid,b.tid)||cmp(a.key,b.key));
    return out.slice(0,top);
  }
  /* The questions of one line to ask now: those last answered wrong (latest first), then the ones never seen, then the
     right ones (oldest first). idx = the indexes of the subject's questions that match the line. */
  function pick(log,tid,idx,n){
    const L=i=>(log||{})[tid+':'+i],wrong=[],fresh=[],right=[];
    for(const i of [...new Set(idx||[])]){const e=L(i);if(!e)fresh.push(i);else if(!e.ok)wrong.push(i);else right.push(i)}
    wrong.sort((a,b)=>(L(b).t||0)-(L(a).t||0)||a-b);right.sort((a,b)=>(L(a).t||0)-(L(b).t||0)||a-b);
    return [...wrong,...fresh,...right].slice(0,n||SERIES);
  }
  const pct=r=>Math.round(100*r);
  const api={counts,bump,rank,pick,pct,MIN,TOP,SERIES};
  root.TEF_ERRMAP=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof document==='undefined')return;

  /* ---------- the screen (browser only) ---------- */
  const app=()=>root.TEF_APP,T=()=>root.TEF_TOPIC,$=s=>document.querySelector(s);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const card=id=>(app().D.grammar||[]).find(g=>g.id===id);
  const qlog=()=>app().S.course?.qlog||{};
  /* The fiche line behind each question, kept while the page is open (the matcher reads the whole fiche each time). */
  const seen=new Map();
  function fiche(tid){
    let heads=[],th={},cur='';
    for(const l of T().notebookLines(tid,'fiche')||[]){if(l.k==='fh')heads.push(l.t);else if(l.k==='fth')cur=l.t;else if(l.k==='ftr')th[l.key]=cur}
    return {heads,th};
  }
  function lineOf(tid,i){
    const k=tid+':'+i;if(seen.has(k))return seen.get(k);
    let out=null;
    if(card(tid)){
      const x=T().practiceItems(tid)[i],m=x&&!T().isFlagged(x)?T().ruleMatch(tid,x):null;
      if(m){const f=fiche(tid),head=(f.heads[m.sec]||'').replace(/\*/g,'');
        out=m.none?{key:'s'+m.sec,text:'Le genre des noms à apprendre avec leur article',head,sec:m.sec}
          :{key:m.key,text:m.text,head,sec:m.sec,th:f.th[m.key]||''}}
    }
    seen.set(k,out);return out;
  }
  const clean=t=>{const c=String(t||'').replace(/\*/g,'').replace(/\s*\|\s*/g,' · ');return c.length>130?c.slice(0,c.lastIndexOf(' ',128)).replace(/[\s,;:·(→]+$/,'')+'…':c};
  /* What the AI is asked to aim at, in the words topic.js uses for its own focus lines. */
  const focusOf=r=>{const l=lineOf(r.tid,r.qs[0])||{},t=String(r.text||'').replace(/\*/g,'');return l.th?`${r.head} — ${l.th.replace(/\*/g,'')} : ${t}`:`${r.head} — ${t}`};
  const matching=r=>T().practiceItems(r.tid).map((x,i)=>i).filter(i=>lineOf(r.tid,i)?.key===r.key);
  let rows=[];
  function render(){
    const el=$('#errMap');if(!el||!T()||!app())return;
    rows=rank(qlog(),lineOf,{titleOf:id=>card(id)?.title||id});
    const answered=Object.keys(qlog()).length;
    const body=rows.length
      ?`<ol class="em-list">${rows.map((r,k)=>`<li class="em-row"><div class="em-main"><div class="em-sub">${esc(r.subject)}${r.head?` · ${esc(r.head)}`:''}</div><div class="em-line" lang="fr">${esc(clean(r.text))}</div><div class="em-meter" role="img" aria-label="${pct(r.rate)} % d’erreurs"><i style="width:${Math.max(4,pct(r.rate))}%"></i></div><small class="muted">${r.miss} erreur${r.miss>1?'s':''} sur ${r.n} réponses</small></div><div class="em-side"><strong class="em-rate">${pct(r.rate)} %</strong><button type="button" class="btn small" data-em="${k}">Réviser</button></div></li>`).join('')}</ol><p class="muted em-note">Une ligne apparaît à partir de ${MIN} réponses, dont une erreur. « Réviser » lance ${SERIES} questions sur cette ligne seulement.</p>`
      :`<p class="em-empty">${answered?'Aucune ligne ne ressort pour l’instant : il faut au moins '+MIN+' réponses sur une même ligne de fiche, dont une erreur.':'Pas encore de réponses. La carte se remplit dès que tu fais des séries de questions dans « Grammaire » ou dans la leçon du jour.'}</p>`;
    el.innerHTML=`<div class="kicker">Tous sujets confondus</div><h2>Carte de mes erreurs</h2><p class="muted">Les ${TOP} lignes de tes fiches que tu rates le plus souvent.</p>${body}`;
    el.querySelectorAll('[data-em]').forEach(b=>b.onclick=()=>revise(rows[+b.dataset.em],b));
  }
  async function revise(r,btn){
    if(!r)return;
    const all=T().practiceItems(r.tid),items=i=>({tid:r.tid,i,x:all[i]});
    let list=pick(qlog(),r.tid,matching(r),SERIES).map(items).filter(o=>o.x);
    /* The bank is short: new AI questions aimed at this line, for a signed-in learner only. They pass the server's
       second check like every AI question; only those that match the line join the series. */
    if(list.length<SERIES&&root.TEF_CONNECTED?.ready&&T().aiForLine){
      const label=btn.textContent;btn.disabled=true;btn.textContent='Préparation… (≈30 s)';
      try{
        const added=await T().aiForLine(r.tid,focusOf(r)),have=new Set(list.map(o=>o.i));
        for(const o of added){if(list.length>=SERIES)break;if(!have.has(o.i)&&lineOf(o.tid,o.i)?.key===r.key){list.push(o);have.add(o.i)}}
      }catch(e){app().toast('Nouvelles questions impossibles pour l’instant : on prend celles de la banque.')}
      btn.disabled=false;btn.textContent=label;
    }
    if(!list.length)return app().toast('Pas de question disponible sur cette ligne.');
    T().session({key:'err-'+r.tid,title:`Carte de mes erreurs · ${r.subject}`,topicId:null,items:list,back:{label:'Carte de mes erreurs',fn:()=>app().show('errors')}});
  }
  api.render=render;api.revise=revise;
  /* New AI questions change the indexes nobody has answered yet, never those in the log; flags can change a match. */
  root.addEventListener('tef:aibank',()=>seen.clear());
})(typeof window!=='undefined'?window:globalThis);
