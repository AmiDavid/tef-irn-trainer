/* Pasko — one page per grammar topic (lesson + notes + summary), a notebook page to copy by hand,
   and a practice runner with typed answers checked automatically.
   Routes: #g/<id> lesson · #c/<id> notebook copy · #gp/<id> topic practice · #gs/<key> session started by the daily plan. */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=()=>window.TEF_APP,S=()=>app().S,D=()=>app().D;
const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const card=id=>D().grammar.find(g=>g.id===id);
const plus=id=>(D().grammarPlus||{})[id]||{};
/* English layer (content/english/*.js): plain-English explanations aligned with rule[], tables, tips[] and summary[]. */
const enOf=id=>(D().grammarEn||{})[id]||null;
/* « Quand et comment l’employer ? » (build 44, content/usage.js): what the subject is for, read before the rules. */
const useOf=id=>{const u=(D().grammarUse||{})[id];return u?.fr?.length?u:null};
const USE_H='Quand et comment l’employer ?';
const useText=t=>esc(t).replace(/\*([^*]+)\*/g,'<b>$1</b>');
/* In the English text, *…* marks French words: they are shown upright and bright so they stand out from the explanation. */
const enText=t=>esc(t).replace(/\*([^*]+)\*/g,'<i class="fr" lang="fr">$1</i>');
const enNote=(t,cls)=>t?`<span class="en-note${cls?' '+cls:''}" lang="en"><b class="en-tag">EN</b> ${enText(t)}</span>`:'';
const daily=()=>window.TEF_DAILY;
const TYPE_LABEL={mcq:'Choix multiple',fill:'Complète',fix:'Corrige l’erreur',transform:'Transforme',order:'Remets dans l’ordre'};

/* ---------- answer checking ---------- */
function norm(s){
  return String(s||'').replace(/[  ]/g,' ').replace(/[’'`ʼ]/g,'’').replace(/[“”«»"]/g,'"')
    .replace(/\s+/g,' ').trim().replace(/\s*([.!?…]+)\s*$/,'').replace(/\s+([,;:?!])/g,'$1').toLocaleLowerCase('fr');
}
const strip=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');
/* Commas never decide a grammar answer (« À l’époque, il… » = « À l’époque il… »), so they are ignored. */
const nocomma=s=>s.replace(/,/g,' ').replace(/\s+/g,' ').trim();
function check(given,answers){
  const g=nocomma(norm(given));if(!g)return {verdict:'empty'};
  const list=(answers||[]).map(a=>nocomma(norm(a)));
  if(list.includes(g))return {verdict:'ok'};
  if(list.some(a=>strip(a)===strip(g)))return {verdict:'accents'};
  return {verdict:'wrong'};
}
/* Word-level diff of the learner's answer against the closest expected answer. */
function diff(given,answer){
  const tok=s=>String(s||'').replace(/\s*([:;!?])/g,' $1').trim().split(/\s+/),a=tok(given),b=tok(answer);
  const n=a.length,m=b.length,L=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  const same=(u,v)=>nocomma(norm(u))===nocomma(norm(v));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=same(a[i],b[j])?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const out=[];let i=0,j=0;
  while(i<n&&j<m){if(same(a[i],b[j])){out.push(esc(b[j]));i++;j++}else if(L[i+1][j]>=L[i][j+1]){out.push(`<del>${esc(a[i])}</del>`);i++}else{out.push(`<ins>${esc(b[j])}</ins>`);j++}}
  while(i<n)out.push(`<del>${esc(a[i++])}</del>`);while(j<m)out.push(`<ins>${esc(b[j++])}</ins>`);
  return out.join(' ');
}
function closest(given,answers){
  const g=norm(given);let best=answers[0],score=-1;
  for(const a of answers){const t=new Set(norm(a).split(' '));const s=g.split(' ').filter(w=>t.has(w)).length;if(s>score){score=s;best=a}}
  return best;
}

/* ---------- routing ---------- */
let origin='grammar'; // where « retour » goes: the grammar list or today's lesson plan
function go(hash){if(location.hash!==hash)location.hash=hash;else route()}
function route(){
  const h=location.hash;
  let m=h.match(/^#(g|gp|c)\/(g\d+)$/);
  if(m&&card(m[2])){if(m[1]==='g')renderLesson(m[2]);else if(m[1]==='c')renderCopy(m[2]);else renderPractice(m[2]);return true}
  m=h.match(/^#gs\/([\w-]+)$/);
  if(m){
    if(P&&P.key===m[1]){app().show('gpractice');renderExercise();return true}
    if(daily()?.resume(m[1]))return true;
    if(m[1]==='mix'){mix();return true}
  }
  if(/^#(g|gp|c|gs)\//.test(h))history.replaceState(null,'',location.pathname+location.search);
  return false;
}
function leave(){history.replaceState(null,'',location.pathname+location.search)}
function backHome(){leave();app().show(origin==='today'?'today':'grammar')}
const backLabel=()=>origin==='today'?'Leçon du jour':'Grammaire';

/* ---------- lesson page ---------- */
const STATUS_LABEL={weak:'à renforcer',learning:'en cours',untested:'à tester',reliable:'fiable',mastered:'maîtrisé'};
function status(g){const st=S().gstats[g.id];if(!st||st.n<3)return g.status;const a=st.ok/st.n;return a>=.85&&st.n>=4?'reliable':a>=.6?'learning':'weak'}
const examplesOf=id=>{const p=plus(id),g=card(id);return p.examples?.length?p.examples:g.examples.map(fr=>({fr}))};
function renderLesson(id){
  const g=card(id),p=plus(id),st=S().gstats[id],best=(S().gbest||{})[id],stt=status(g);
  const root=$('#gtopicBody');
  const count=practiceItems(id).length,seen=daily()?.seenCount(id)||0;
  const today=daily()?.isTodayTopic(id);
  if(today)origin='today';
  const E=enOf(id),U=useOf(id),hasEn=!!E||!!U?.en,enOn=hasEn&&S().ruleEn!==false;
  const enToggle=hasEn?`<button class="en-toggle" data-en aria-pressed="${enOn}" title="Explications en anglais sous chaque ligne">🇬🇧 English</button>`:'';
  root.innerHTML=`
    <button class="back-link" data-back>‹ ${backLabel()}</button>
    ${today?`<div class="today-banner"><strong>Leçon du jour · étape 1</strong><span>Lis toute la leçon. Ensuite, recopie-la dans ton cahier avec la version cahier.</span></div>`:''}
    <div class="topic-hero">
      <div class="kicker">${esc(g.section||'Grammaire')}</div>
      <h1>${esc(g.title)}</h1>
      <p>${esc(g.short)}</p>
      <div class="topic-meta"><span class="status ${stt}">${STATUS_LABEL[stt]||stt}${st?` · ${st.ok}/${st.n} justes`:''}</span>${best?`<span class="chip">Meilleur score : ${best.score}/${best.total}</span>`:''}</div>
      <div class="button-row"><button class="btn" data-practice>S’entraîner : ${Math.min(SERIES,count)} questions</button><button class="btn secondary" data-copy>📓 Version cahier</button><button class="btn secondary" data-ctrl title="Contrôle de fin de sujet : 80 % pour valider">🎯 Contrôle</button></div>
      ${(k=>k?.last?`<p class="ctrl-line ${k.passed?'ok':''}">${k.passed?`✓ Sujet validé au contrôle (${k.best.ok}/${k.best.total})`:`Contrôle : ${k.last.ok}/${k.last.total}, il faut 80 % pour valider`}</p>`:'')(S().course?.ctrl?.[id])}
      ${(n=>n?`<button class="nb-update-mini" data-copy>📌 ${n} ${n>1?'ajouts':'ajout'} à recopier dans ton cahier</button>`:'')(updatesOf(id).length)}
      <p class="bank-line">${count} exercices sur ce sujet${seen?` · ${seen} déjà faits`:''}. Chaque série prend d’abord ceux que tu n’as pas encore faits ou que tu as ratés. Une question réussie se repose 4 jours, puis 10, 25, 60 et 120 jours si tu la réussis encore.</p>
      <div class="button-row more-row">${window.TEF_GEN?.has(id)?'<button class="btn ghost small" id="genBtn">♾️ Exercices illimités</button>':''}<button class="btn ghost small" id="aiBtn">✨ 10 nouvelles questions (IA)</button><button class="btn ghost small" id="aiBulk" title="Fabrique 50 questions en arrière-plan, gardées pour plus tard">✨ Préparer 50 questions</button></div><p class="muted ai-stock" data-tid="${id}"${aiReady()||practiceItems(id).some(x=>x.ai)?'':' hidden'}>${stockText(id)}</p>
    </div>
    ${U?`<section class="card topic-sec use-sec"><div class="sec-head"><h2>${USE_H}</h2>${enToggle}</div><ul class="use-list">${U.fr.map((t,i)=>`<li>${useText(t)}${enNote(U.en?.[i])}</li>`).join('')}</ul></section>`:''}
    ${p.intro?`<section class="card topic-sec"><h2>Pourquoi c’est utile au TEF</h2><p>${esc(p.intro)}</p></section>`:''}
    <section class="card topic-sec"><div class="sec-head"><h2>La règle</h2>${enToggle}</div>
      ${p.rule?.length?`<ol class="rule-list">${p.rule.map((r,i)=>`<li>${esc(r)}${enNote(E?.rule?.[i])}</li>`).join('')}</ol>`:''}
      <details class="rule-more"${p.rule?.length?'':' open'}><summary>Explication complète</summary><p>${esc(g.details)}</p></details>
      ${tablesOf(p).map((t,k)=>tableHTML(t,'topic-table',null,E?.tables?.[k])).join('')}
    </section>
    ${p.tips?.length?`<section class="card topic-sec"><h2>Astuces</h2><ul class="tip-list">${p.tips.map((t,i)=>`<li>${esc(t)}${enNote(E?.tips?.[i])}</li>`).join('')}</ul></section>`:''}
    <section class="card topic-sec"><h2>Exemples</h2><div class="ex-list">${examplesOf(id).map((e,i)=>`<div class="ex"><button class="say" data-say="${i}" title="Écouter" aria-label="Écouter">🔊</button><div><div class="ex-fr">${esc(e.fr)}</div>${e.en?`<div class="ex-en">${esc(e.en)}</div>`:''}${e.note?`<div class="ex-note">${esc(e.note)}</div>`:''}</div></div>`).join('')}</div></section>
    ${g.mistakes?.length?`<section class="card topic-sec"><h2>Erreurs fréquentes</h2><div class="mistakes">${g.mistakes.map(m=>`<div class="mistake"><span class="wrong">✕ ${esc(m.wrong)}</span><span class="right">✓ ${esc(m.right)}</span><small>${esc(m.why)}</small></div>`).join('')}</div></section>`:''}
    ${myErrors(id)}
    <section class="card topic-sec"><h2>Mes notes</h2><p class="muted">Ton espace libre : exemples de ton cours, questions pour ton professeur, phrases à retenir. Enregistré automatiquement.</p><textarea class="writing-area notes-area" id="topicNotes" placeholder="Écris ici…"></textarea><small class="muted" id="notesSaved"></small></section>
    ${p.summary?.length?`<section class="card topic-sec summary-sec"><h2>À retenir</h2><ul>${p.summary.map((s,i)=>`<li>${esc(s)}${enNote(E?.summary?.[i])}</li>`).join('')}</ul></section>`:''}
    <div class="topic-cta">${today?`<button class="btn" id="readDone">J’ai lu la leçon → Recopier dans mon cahier</button>`:`<button class="btn" data-practice>S’entraîner : ${Math.min(SERIES,count)} questions</button><button class="btn secondary" data-copy>📓 Version cahier</button>`}<button class="btn ghost" data-back>Retour : ${backLabel()}</button></div>`;
  app().show('gtopic');window.scrollTo(0,0);
  root.classList.toggle('en-off',!enOn);
  const enBtns=$$('[data-en]',root);
  enBtns.forEach(b=>b.onclick=()=>{const on=root.classList.contains('en-off');root.classList.toggle('en-off',!on);enBtns.forEach(x=>x.setAttribute('aria-pressed',String(on)));S().ruleEn=on;app().save()});
  $$('[data-back]',root).forEach(b=>b.onclick=backHome);
  $$('[data-practice]',root).forEach(b=>b.onclick=()=>go('#gp/'+id));
  $$('[data-copy]',root).forEach(b=>b.onclick=()=>go('#c/'+id));
  $$('[data-ctrl]',root).forEach(b=>b.onclick=()=>daily()?.control(id,daily()?.isTodayTopic(id)));
  $('#genBtn')&&($('#genBtn').onclick=()=>unlimited(id));
  $('#aiBtn').onclick=e=>generateAI(id,e.currentTarget);
  $('#aiBulk').onclick=()=>{if(!aiReady())return app().toast('Connecte-toi (☁️ Sync) pour les questions IA.');if(!queueAI(id,5))app().toast('Déjà beaucoup de questions en attente : laisse-les finir.')};
  topUp(id);
  $('#readDone')&&($('#readDone').onclick=()=>{daily()?.mark('read');go('#c/'+id)});
  const exs=examplesOf(id);
  $$('[data-say]',root).forEach(b=>b.onclick=()=>window.TEF_EXAM?.speakItem({text:exs[+b.dataset.say].fr}));
  const ta=$('#topicNotes');S().gnotes=S().gnotes||{};ta.value=S().gnotes[id]||'';
  let t;ta.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{S().gnotes[id]=ta.value;app().save();$('#notesSaved').textContent='Enregistré ✓'},500)};
}
/* An ending such as « -ail » or « -ence » must never be split across two lines. */
const keepEndings=h=>h.replace(/(^|[\s(])(-[^\s,;()]+)/g,'$1<span class="nw">$2</span>');
const tablesOf=p=>[p.table,...(p.tables||[])].filter(t=>t?.head?.length);
const clsAttr=c=>c.trim()?` class="${c.trim()}"`:'';
/* Exceptions get their own « Mais » column (build 31): a last cell ending in « (mais …) » is shown as two cells,
   « la santé, la société » | « le côté, l’été m. ». Only tables that have exceptions get the column. Line keys (what the learner
   copied) keep the original text, so the new layout never asks to recopy a row. */
const MAIS=/\s*\(mais\s+([^()]+)\)\s*$/i;
function maisView(t){
  if(!t.rows.some(r=>MAIS.test(r[r.length-1]||'')))return t;
  return {...t,head:[...t.head,'Mais'],mais:true,rows:t.rows.map(r=>{const last=r[r.length-1]||'',x=last.match(MAIS);return x?[...r.slice(0,-1),last.replace(MAIS,''),x[1]]:[...r,'']})};
}
/* mk(kind,text) returns ' nb-new' for a line added since the learner copied the page (notebook only). */
function tableHTML(t,cls,mk,en){
  if(!t?.head?.length)return '';
  const m=mk||(()=>''),hc=m('thead',tableHead(t)),v=maisView(t),last=v.head.length-1;
  return `${t.title?`<h3 class="table-title${hc}">${esc(t.title)}</h3>`:''}${enNote(en,'en-table')}<div class="table-wrap"><table class="${cls}${v.mais?' has-mais':''}${v.head.length>=6?' wide':''}"><thead><tr${clsAttr(hc)}>${v.head.map((h,i)=>`<th${v.mais&&i===last?' class="mais-col"':''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${v.rows.map((r,ri)=>`<tr${clsAttr(m('row',t.rows[ri].join(' | ')))}>${r.map((c,i)=>`<td${v.mais&&i===last?' class="mais-col"':''}>${keepEndings(esc(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.note?`<p class="table-note">${esc(t.note)}</p>`:''}`;
}

/* lines:start — the notebook page as a list of lines, so the app can tell what was added after the learner copied it.
   (scripts that build content/notebook-baseline.js run this exact block) */
const lineText=t=>String(t??'').replace(/\s+/g,' ').trim();
function fnv(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return (h>>>0).toString(36)}
const lineKey=(k,t)=>k+':'+fnv(lineText(t));
const tableHead=t=>(t.title?t.title+' : ':'')+t.head.join(' | ');
function lessonLines(g,p){
  const out=[],add=(k,t)=>{if(lineText(t))out.push({k,t:lineText(t),key:lineKey(k,t)})};
  add('sub',g.short);
  (useOf(g.id)?.fr||[]).forEach(u=>add('use',u));
  if(p.rule?.length)p.rule.forEach(r=>add('rule',r));else add('rule',g.details);
  for(const t of [p.table,...(p.tables||[])]){if(!t?.head?.length)continue;add('thead',tableHead(t));t.rows.forEach(r=>add('row',r.join(' | ')))}
  (p.examples?.length?p.examples.map(e=>e.fr):(g.examples||[])).forEach(e=>add('ex',e));
  (g.mistakes||[]).forEach(m=>add('mist',m.wrong+' → '+m.right));
  (p.tips||[]).forEach(t=>add('tip',t));
  (p.summary||[]).forEach(s=>add('sum',s));
  return out;
}
/* lines:end */

/* What the learner copied: S.copied[id] = {t, keys} when « J’ai tout recopié » is pressed. Pages copied before that existed
   (build 18 and earlier) are compared with the lessons as they were on 8 November (content/notebook-baseline.js). */
const copiedBefore=id=>{const c=S().course||{};return !!((c.done||{})[id]||(c.day&&c.day.topicId===id&&c.day.copy)||(c.parked&&c.parked[id]&&c.parked[id].copy))};
function snapshot(id){const s=(S().copied||{})[id];if(s)return s;const b=(window.TEF_NOTEBOOK_BASELINE||{})[id];return b&&copiedBefore(id)?{t:null,keys:b}:null}
/* Short notebook (build 24): « À retenir », tables, examples and mistakes are copied; the detailed rules and tips stay folded
   on the page, to reread. A copy remembers its version, so later changes to lines that were not copied never ask to be added. */
const SHORT_KINDS=new Set(['sub','use','sum','thead','row','ex','mist']);
/* One-page summary (« fiche », build 25): content/fiches/*.js, [{h, l:[lines], t:{head,rows}}], *…* = keyword. It is the default
   page to copy; « Complète » shows the whole lesson. A lesson without a fiche falls back to the short page above. */
const ficheOf=id=>{const f=(D().grammarFiche||{})[id];if(!f)return null;const tabs=tablesOf(plus(id)),u=useOf(id);
  /* The usage section opens the fiche (build 44); its lines are kind 'fu', so ruleMatch and the AI focus skip them. */
  return [...(u?[{h:USE_H,l:u.fr,use:true}]:[]),...f.map(s=>s.tab!=null&&tabs[s.tab]?{...s,t:{head:tabs[s.tab].head,rows:tabs[s.tab].rows}}:s)]};
const ficheText=t=>esc(t).replace(/\*([^*]+)\*/g,'<mark class="kw">$1</mark>');
function ficheLines(id){const out=[],add=(k,t)=>{if(lineText(t))out.push({k,t:lineText(t),key:lineKey(k,t)})};
  (ficheOf(id)||[]).forEach(s=>{add('fh',s.h);if(s.t?.head?.length){add('fth',s.t.head.join(' | '));s.t.rows.forEach(r=>add('ftr',r.join(' | ')))}(s.l||[]).forEach(x=>add(s.use?'fu':'fl',x))});return out}
const nbMode=()=>{const m=S().nbMode;return m==='full'||m==='fiche'?m:(S().nbShort===false?'full':'fiche')};
const linesFor=(id,mode)=>{if(mode==='fiche')return ficheLines(id);const l=lessonLines(card(id),plus(id));return mode==='short'?l.filter(x=>SHORT_KINDS.has(x.k)):l};
function updatesOf(id){const s=snapshot(id);if(!s||!card(id))return [];const have=new Set(s.keys);return linesFor(id,s.mode||'full').filter(l=>!have.has(l.key))}
function markCopied(id,mode){const st=S();let m=mode||nbMode();if(m==='fiche'&&!ficheOf(id))m='short';st.copied=st.copied||{};st.copied[id]={t:Date.now(),mode:m,keys:linesFor(id,m).map(l=>l.key)};app().save()}

/* 📖 The rule behind a question (build 30): « 📖 Fiche » opens the subject's one-page summary in a side panel, at the section that
   fits the question; once answered, « 📖 Voir la règle » also highlights the line or table row. The match compares the words the
   answer changes (and the cue and the explanation) with the fiche's lines and table rows, ignoring accents, -s and -e. */
const RSTOP=new Set('le la les l un une des de du d au aux a et ou en est sont etre avoir ai as ont ce cet cette ces qui que qu quoi dont ne n pas plus se s sa son ses mon ma mes ton ta tes il elle ils elles on nous vous je j tu me m te t lui leur leurs y dans par pour sur avec sans tres mais donc car si comme tout tous toute toutes'.split(' '));
const rWords=t=>strip(String(t||'').toLowerCase()).replace(/[’']/g,' ').match(/[a-zœæ]+/g)||[];
const rStem=w=>{if(w.length>3)w=w.replace(/[sx]$/,'');if(w.length>3)w=w.replace(/e$/,'');return w};
/* Passé composé (build 45): words alone send « prises » to « prendre → pris ». When the fiche has the « Situation | Exemple |
   Accord ? » table, the answer sentence is read instead: auxiliary, pronominal or not, participle agreed or not, COD placed
   before (que, l’, les) or « en ». That picks the situation row; an irregular participle's row is lit as well (m.also). */
const PC_AUX={ai:'a',as:'a',a:'a',avons:'a',avez:'a',ont:'a',suis:'e',es:'e',est:'e',sommes:'e',etes:'e',sont:'e'};
const PC_ADV=new Set('ne n pas plus jamais deja bien mal beaucoup toujours encore rien tout trop vraiment souvent vite tres enfin aussi meme'.split(' '));
const PC_REFL=new Set(['me','m','te','t','se','s']);
const PC_COI=new Set(['parle','telephone','succede','souri','plu','menti','ressemble','nui','suffi','succede','ecrit','dit','demande','repondu']);
const PC_DET=new Set('le la les l un une des du de d sa son ses leur leurs mon ma mes ton ta tes notre nos votre vos ce cet cette ces'.split(' '));
const PC_MOVE=new Set(['monte','descendu','sorti','rentre','retourne','passe']);
const PC_SUBJ=new Set(['j','je','tu','il','elle','on','nous','vous','ils','elles']);
function pcBase(p){ // the participle without agreement (prises → pris, allées → allé), and whether it agreed
  if(/ées?$|és$/.test(p))return {base:p.replace(/(é)(es?|s)$/,'$1'),agreed:true};
  if(/es?$/.test(p)&&p.length>3)return {base:p.replace(/es?$/,''),agreed:true};
  if(/s$/.test(p)&&!/(pr|m|ass)is$/.test(p)&&p.length>3)return {base:p.slice(0,-1),agreed:true};
  return {base:p,agreed:false};
}
function pcMatch(tid,x,lines){
  let sec=-1,acc=null,parts=null;const rows=[],flines=[];
  for(const l of lines){if(l.k==='fh'){sec++;continue}
    if(l.k==='fth'){acc=/^situation \| exemple \| accord/i.test(l.t)?'acc':/^terminaison \| verbes/i.test(l.t)?'pp':null;continue}
    if(l.k==='ftr'&&acc)rows.push({...l,sec,tab:acc});else if(l.k==='fl')flines.push({...l,sec})}
  const acRows=rows.filter(r=>r.tab==='acc');if(acRows.length<4)return null;
  const answer=x.type==='mcq'?(x.choices||[])[x.answer]:(x.answers||[])[0]||(x.words||[]).join(' ');
  const prompt=String(x.prompt||''),full=/_{3,}/.test(prompt)?prompt.replace(/_{3,}/,answer||''):String(answer||'');
  const toks=t=>String(t).toLowerCase().replace(/[’']/g,' ').match(/[a-zàâäçéèêëîïôöûùüÿœæ]+/g)||[];
  const T=toks(full),bare=w=>strip(w),inPrompt=new Set(toks(prompt));
  const cands=[];
  T.forEach((w,i)=>{const aux=PC_AUX[bare(w)];if(!aux)return;let j=i+1;while(j<T.length&&(PC_ADV.has(bare(T[j]))||PC_SUBJ.has(bare(T[j]))))j++;const p=T[j];
    if(!p||bare(p)==='ete'||PC_AUX[bare(p)]||PC_DET.has(bare(p)))return;
    if(!/(é|ée|ées|és|i|ie|ies|is|ise|ises|it|ite|ites|u|ue|ues|us|û|ert|erte|ertes|erts|int|inte|intes|ints|ort|orte|orts|ortes)$/.test(p))return;
    cands.push({i,aux,p,j})});
  if(!cands.length)return null;
  const c=cands.find(k=>!inPrompt.has(k.p))||cands[0];
  const {base,agreed}=pcBase(c.p),b=bare(base),prev=bare(T[c.i-1]||''),prev2=bare(T[c.i-2]||''),next=bare(T[c.j+1]||'');
  const refl=c.aux==='e'&&(PC_REFL.has(prev)||((prev==='nous'||prev==='vous')&&prev2===prev)||(PC_REFL.has(prev2)&&prev==='ne'));
  const row=re=>acRows.find(r=>re.test(strip(r.t.split(' | ')[0].toLowerCase())));
  let hit=null,primaryPP=false;
  if(c.aux==='e'&&refl){
    if(agreed)hit=row(/^pronominal, pronom cod/);
    else if(PC_DET.has(next)||(b==='rendu'&&next==='compte'))hit=row(/^pronominal \+ cod/);
    else if(PC_COI.has(b))hit=flines.find(l=>/pronominal/i.test(l.t)&&/\bcoi\b/i.test(l.t))||row(/^pronominal \+ cod/);
    else hit=row(/^pronominal, pronom cod/);
  }else if(c.aux==='e')hit=row(/^verbe de mouvement/);
  else if(agreed||['l','le','la','les'].includes(prev)||(['que','qu'].includes(prev2)&&PC_SUBJ.has(prev)))hit=row(/^avoir \+ cod/);
  else if(prev==='en'||prev2==='en')hit=flines.find(l=>/avec en/i.test(strip(l.t.toLowerCase())))||row(/^avoir, sans/);
  else if(PC_MOVE.has(b))hit=row(/^monter/);
  else{hit=row(/^avoir, sans/);primaryPP=true}
  if(!hit)return null;
  /* The participle's own row, when it is listed (-é rows of -er verbs are not: they are regular). */
  const ppRe=new RegExp('→ '+base.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-zàâäçéèêëîïôöûùüÿ])','i');
  const pp=rows.find(r=>r.tab==='pp'&&ppRe.test(r.t))||null;
  const mk=(l,words)=>({score:9,key:l.key,sec:l.sec,text:l.t,words});
  const ppHit=pp&&mk(pp,[rStem(strip(base))]);
  if(primaryPP&&ppHit)return {...ppHit,also:mk(hit,[])};
  return {...mk(hit,agreed?[rStem(strip(c.p))]:[]),also:ppHit};
}
function ruleMatch(tid,x){
  const lines=ficheLines(tid);if(!lines.length||!x)return null;
  const pc=pcMatch(tid,x,lines);if(pc)return pc;
  const answer=x.type==='mcq'?(x.choices||[])[x.answer]:(x.answers||[])[0]||(x.words||[]).join(' ');
  const before=new Set(rWords(x.prompt));
  let target=rWords(answer).filter(w=>!before.has(w));if(!target.length)target=rWords(answer);
  const onlyStop=target.every(w=>RSTOP.has(w)),tw=new Map();
  for(const w of target){const k=rStem(w);tw.set(k,Math.max(tw.get(k)||0,RSTOP.has(w)?(onlyStop?2:1):3))}
  /* The words right around a gap (« ___ horaire ») say what the question is about. */
  const gap=String(x.prompt||'').split(/_{3,}/),near=new Set(gap.length>1?[...rWords(gap[0]).filter(w=>!RSTOP.has(w)).slice(-2),...rWords(gap[1]).filter(w=>!RSTOP.has(w)).slice(0,2)].map(rStem):[]);
  const ctx=new Set([...rWords(x.explain),...rWords(x.hint)].filter(w=>w.length>2&&!RSTOP.has(w)).map(rStem));
  /* Agreement (build 43): an answer word that is a prompt word made feminine (ferme local → locale, long → longues) points to the
     « Féminin des adjectifs » table: the irregular pair if it is listed, else the row whose ending fits, else « + e ». */
  const FEM=[['er','ere'],['f','ve'],['x','se'],['eur','euse'],['eur','rice'],['el','elle'],['eil','eille'],['en','enne'],['on','onne'],['et','ette'],['et','ete']];
  const pairs=[];for(const w0 of target){const w=w0.length>3?w0.replace(/s$/,''):w0;for(const p of before){if(p===w||p.length<3)continue;
    if(w===p+'e')pairs.push({p,w,plain:true});else{const e=FEM.find(([m,f])=>p.endsWith(m)&&w.endsWith(f)&&p.slice(0,-m.length)===w.slice(0,-f.length));if(e)pairs.push({p,w,m:e[0]})}}}
  const femBonus=t=>{const low=strip(t.toLowerCase()),[c0]=low.split(' | ');let b=0;
    for(const q of pairs){if(low.includes(q.p+' → '+q.w))b=Math.max(b,4);else if(q.m&&c0.split(/[,;]\s*/).some(e=>e.trim()==='-'+q.m))b=Math.max(b,3.5);else if(q.plain&&/\+ e\b/.test(low))b=Math.max(b,2.5)}return b};
  let inFem=false;
  /* « un ou une ? » (« ___ douleur »): only the gender table's row whose ending fits the noun; none → say so. */
  const choices=(x.choices||[]).map(c=>String(c).trim().toLowerCase().replace(/'/g,'’'));
  const genderQ=x.type==='mcq'&&choices.length>=2&&choices.every(c=>['un','une','le','la','l’'].includes(c));
  const noun=genderQ?((/_{3,}\s*([^\s(.,;!?]+)/.exec(String(x.prompt||''))||[])[1]||'').toLowerCase():'';
  let best=null,sec=-1,head=new Set(),inGender=false,gsec=-1;
  for(const l of lines){
    if(l.k==='fh'){sec++;head=new Set(rWords(l.t).map(rStem));inGender=inFem=false;continue}
    if(l.k==='fth'){inGender=/genre/i.test(l.t);inFem=/^masculin \| f[ée]minin/i.test(l.t);if(inGender&&gsec<0)gsec=sec;continue}
    if(genderQ){
      if(l.k!=='ftr'||!inGender||!noun)continue;
      const ends=l.t.split(' | ')[0].replace(/\([^)]*\)/g,'').split(/[,;]\s*/).map(e=>e.trim().toLowerCase()).filter(e=>/^-\S+$/.test(e)&&noun.endsWith(e.slice(1)));
      if(!ends.length)continue;
      const ws=new Set(rWords(l.t).map(rStem)),sc=5+Math.max(...ends.map(e=>e.length))/10+[...ctx].filter(w=>ws.has(w)).length;
      if(sc>(best?best.score:0))best={score:sc,key:l.key,sec,text:l.t,words:[rStem(strip(noun))]};
      continue;
    }
    if(l.k!=='fl'&&l.k!=='ftr')continue;
    const ws=new Set(rWords(l.t).map(rStem));let sc=0;
    for(const [w,v] of tw)if(ws.has(w))sc+=v;
    for(const w of ctx)sc+=ws.has(w)?1:head.has(w)?.75:0;
    for(const w of near)if(ws.has(w))sc+=1.5;
    if(inFem&&l.k==='ftr'&&pairs.length)sc+=femBonus(l.t);
    if(sc>(best?best.score:0))best={score:sc,key:l.key,sec,text:l.t,words:[...tw].filter(([,v])=>v>=2).map(([w])=>w)};
  }
  if(genderQ)return best||(gsec>=0?{score:0,key:null,sec:gsec,none:true,noun}:null);
  return best&&best.score>=2?best:null;
}
let RP=null;
/* A question that mixes subjects (x.also, Mélange) has a fiche for each: tabs switch between them, and once it is answered a box
   at the top gives the matching line of every subject, so each error's rule is in view (build 43). */
const ruleTids=(tid,x)=>[...new Set([tid,...(x?.also||[])])].filter(id=>card(id)&&ficheOf(id));
function rulePanel(tid,x,hit,show){
  const tids=ruleTids(tid,x);if(!tids.length)return app().toast('Pas encore de fiche pour ce sujet.');
  const cur=tids.includes(show)?show:tids[0],F=ficheOf(cur),many=tids.length>1;
  const matches=new Map(tids.map(id=>[id,ruleMatch(id,x)]));
  const m=matches.get(cur),hk=hit&&m?m.key:null,ak=hk&&m.also?m.also.key:null,mk=(k,t)=>{if(!hk)return '';const lk=lineKey(k,t);return lk===hk?' rule-hit':lk===ak?' rule-hit rule-also':''};
  let el=$('#rulePanel');
  if(!el){el=document.createElement('aside');el.id='rulePanel';el.className='rule-panel';el.setAttribute('role','dialog');document.body.appendChild(el);
    el.addEventListener('click',e=>{if(e.target.closest('[data-rp-close]'))return closeRule();const t=e.target.closest('[data-rp-tab]');if(t&&RP)rulePanel(RP.tid,RP.x,RP.hit,t.dataset.rpTab)})}
  el.setAttribute('aria-label','Fiche : '+card(cur).title);
  const tabs=many?`<div class="rp-tabs" role="tablist" aria-label="Les sujets de cette question">${tids.map(id=>`<button type="button" role="tab" class="rp-tab" data-rp-tab="${id}" aria-selected="${id===cur}">${esc(card(id).title)}</button>`).join('')}</div>`:'';
  const both=hit&&many?`<div class="rp-both"><p class="rp-both-h">Cette question mêle ${tids.length} sujets : une règle pour chacun.</p><ul>${tids.map(id=>{const r=matches.get(id);
    const line=r?.text?ficheText(r.text.replace(/ \| /g,' · ')):r?.none?`« ${esc(r.noun)} » : pas de règle de terminaison, ce nom s’apprend avec son article.`:'La règle est dans cette fiche.';
    return `<li><button type="button" class="rp-both-item${id===cur?' on':''}" data-rp-tab="${id}"><span class="rp-both-t">${esc(card(id).title)}</span><span class="rp-both-l">${line}</span></button></li>`}).join('')}</ul></div>`:'';
  el.innerHTML=`<div class="rp-head"><span class="rp-title">📖 ${esc(many?'Fiches de la question':card(cur).title)}</span><button type="button" class="rp-x" data-rp-close aria-label="Fermer la fiche" title="Fermer (Échap)">×</button></div>${tabs}
    <div class="rp-body">${both}${hit&&m?.none?`<p class="rp-miss">Pas de règle de terminaison pour « ${esc(m.noun)} » : ce nom s’apprend avec son article.</p>`:hit&&!m?'<p class="rp-miss">La ligne exacte n’a pas été trouvée : la règle est dans cette fiche.</p>':''}<article class="notebook rp-note"><div class="nb-fiche">${F.map((f,i)=>`<section data-sec="${i}"><h2>${ficheText(f.h)}</h2>${f.t?.head?.length?tableHTML(f.t,'nb-table nb-ftable',(k,t)=>mk(k==='thead'?'fth':'ftr',t)):''}${f.l?.length?`<ul class="nb-fl">${f.l.map(l=>`<li${clsAttr(mk('fl',l))}>${ficheText(l)}</li>`).join('')}</ul>`:''}</section>`).join('')}</div></article></div>`;
  el.hidden=false;document.body.classList.add('rp-open');RP={tid,x,hit:!!hit,cur};
  const body=$('.rp-body',el),target=$('.rule-hit:not(.rule-also)',el)||(m?$(`[data-sec="${m.sec}"]`,el):null);
  for(const [hitEl,want] of [[hk&&$('.rule-hit:not(.rule-also)',el),new Set(m?.words||[])],[ak&&$('.rule-also',el),new Set(m?.also?.words||[])]])
  if(hitEl&&want.size){ // inside the highlighted line, the very words of the answer
    const tw=document.createTreeWalker(hitEl,NodeFilter.SHOW_TEXT),nodes=[];for(let n;(n=tw.nextNode());)nodes.push(n);
    for(const n of nodes){const parts=n.data.split(/(\p{L}+)/u);if(!parts.some(p=>want.has(rStem(strip(p.toLowerCase())))))continue;
      const frag=document.createDocumentFragment();
      for(const p of parts){if(!p)continue;if(want.has(rStem(strip(p.toLowerCase())))){const b=document.createElement('b');b.className='rule-word';b.textContent=p;frag.append(b)}else frag.append(p)}
      n.replaceWith(frag)}
  }
  body.scrollTop=0;
  if(target&&(!(hit&&many)||show)){const r=target.getBoundingClientRect(),b=body.getBoundingClientRect();body.scrollTop=Math.max(0,r.top-b.top-(hk?Math.min(120,b.height/4):6))}
}
function closeRule(){const el=$('#rulePanel');if(el){el.hidden=true;el.innerHTML=''}document.body.classList.remove('rp-open');RP=null}
addEventListener('keydown',e=>{if(e.key==='Escape'&&RP)closeRule()});
addEventListener('hashchange',()=>{if(RP&&!/^#g[sp]\//.test(location.hash))closeRule()});
const notebookUpdates=()=>D().grammar.map(g=>({id:g.id,title:g.title,n:updatesOf(g.id).length})).filter(u=>u.n);
function myErrors(id){
  const g=card(id),list=(S().aiErrors||[]).filter(e=>e.category===`Grammaire : ${g.title}`).slice(-6);
  if(!list.length)return '';
  return `<section class="card topic-sec"><h2>Mes erreurs sur ce point</h2><div class="mistakes">${list.map(e=>`<div class="mistake"><span class="wrong">✕ ${esc(e.wrong)}</span><span class="right">✓ ${esc(e.correct)}</span>${e.note?`<small>${esc(e.note)}</small>`:''}</div>`).join('')}</div></section>`;
}

/* ---------- notebook page: the whole topic, laid out to copy by hand (Seyès paper) ---------- */
/* The notebook page shows one of three layouts: 'fiche' (one-page summary), 'short' (fallback when a lesson has no fiche) or
   'full'. It follows the learner's choice, except when a copy of another version has lines to add: that version is shown, so
   the highlighted lines make sense, until the learner picks a version with the switch. */
let pickedFor=null;
const layoutOf=(id,mode)=>mode==='full'?'full':mode==='short'?'short':ficheOf(id)?'fiche':'short';
function renderCopy(id){
  if(pickedFor!==id)pickedFor=null;
  const g=card(id),p=plus(id),today=daily()?.isTodayTopic(id),F=ficheOf(id);
  if(today)origin='today';
  const showEn=S().copyEn!==false,E=showEn?enOf(id):null;
  const date=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const done=today&&daily()?.stepDone('copy');
  const root=$('#gcopyBody');
  const snap=snapshot(id),snapLayout=snap?layoutOf(id,snap.mode||'full'):null,pending=updatesOf(id);
  const layout=pending.length&&!pickedFor?snapLayout:layoutOf(id,nbMode());
  const news=snapLayout===layout?pending:[],copiedHere=!!snap&&snapLayout===layout;
  const nk=new Set(news.map(l=>l.key)),mk=(k,t)=>nk.has(lineKey(k,t))?' nb-new':'',li=(k,t,html)=>`<li${clsAttr(mk(k,t))}>${html}</li>`;
  const U=useOf(id),useBlock=U?`<h2>${USE_H}</h2><ul class="nb-use">${U.fr.map((u,i)=>li('use',u,ficheText(u)+(showEn?enNote(U.en?.[i]):''))).join('')}</ul>`:'';
  const ruleBlock=`<h2>La règle</h2>
      ${p.rule?.length?`<ol class="nb-rule">${p.rule.map((r,i)=>li('rule',r,esc(r)+enNote(E?.rule?.[i]))).join('')}</ol>`:`<p${clsAttr(mk('rule',g.details))}>${esc(g.details)}</p>`}`;
  const tablesBlock=tablesOf(p).map((t,k)=>tableHTML(t,'nb-table',mk,E?.tables?.[k])).join('');
  const exBlock=`<h2>Exemples</h2>
      <ul class="nb-ex">${examplesOf(id).map(e=>li('ex',e.fr,`${esc(e.fr)}${showEn&&e.en?` <span class="nb-en">(${esc(e.en)})</span>`:''}`)).join('')}</ul>`;
  const mistBlock=g.mistakes?.length?`<h2>Attention aux erreurs</h2><ul class="nb-mist">${g.mistakes.map(m=>li('mist',m.wrong+' → '+m.right,`<span class="nb-wrong">${esc(m.wrong)}</span> → <span class="nb-right">${esc(m.right)}</span>`)).join('')}</ul>`:'';
  const tipsBlock=p.tips?.length?`<h2>Astuces</h2><ul class="nb-tips">${p.tips.map((t,i)=>li('tip',t,esc(t)+enNote(E?.tips?.[i]))).join('')}</ul>`:'';
  const sumBlock=p.summary?.length?`<div class="nb-box"><h2>À retenir</h2><ul>${p.summary.map((s,i)=>li('sum',s,esc(s)+enNote(E?.summary?.[i]))).join('')}</ul></div>`:'';
  const foldOpen=news.some(l=>l.k==='rule'||l.k==='tip');
  const body=layout==='full'
    ?`${useBlock}${ruleBlock}${tablesBlock}${exBlock}${mistBlock}${tipsBlock}${sumBlock}`
    :layout==='fiche'
    ?`<div class="nb-fiche">${F.map(s=>`<h2${clsAttr(mk('fh',s.h))}>${ficheText(s.h)}</h2>${s.t?.head?.length?tableHTML(s.t,'nb-table nb-ftable',(k,t)=>mk(k==='thead'?'fth':'ftr',t)):''}${s.l?.length?`<ul class="nb-fl${s.use?' nb-use':''}">${s.l.map((x,i)=>li(s.use?'fu':'fl',x,ficheText(x)+(s.use&&showEn?enNote(U?.en?.[i]):''))).join('')}</ul>`:''}`).join('')}</div>
      <p class="nb-more no-print">Tout le détail (règles, tableaux, exemples, astuces) est dans la <button class="linklike" data-nbmode="full">version complète</button>.</p>`
    :`${useBlock}${sumBlock}${tablesBlock}${exBlock}${mistBlock}
      <details class="nb-fold"${foldOpen?' open':''}><summary>La règle en détail et les astuces <small>à relire, pas à recopier</small></summary>${ruleBlock}${tipsBlock}</details>`;
  const stepText=layout==='full'?'Recopie toute la page dans ton cahier, à la main. Écrire aide à retenir.'
    :layout==='fiche'?'Recopie la fiche dans ton cahier : tout le sujet sur une page. Quand une question te bloque, c’est là que tu cherches la réponse.'
    :'Recopie cette page à la main : l’essentiel, les tableaux, les exemples et les erreurs. La règle en détail reste repliée en bas, pour la relire.';
  root.innerHTML=`
    <div class="copy-tools no-print">
      <button class="back-link" data-back>‹ ${backLabel()}</button>
      <div class="copy-actions"><div class="nb-mode" role="group" aria-label="Version du cahier"><button data-nbmode="fiche" aria-pressed="${layout!=='full'}">${F?'Fiche':'Courte'}</button><button data-nbmode="full" aria-pressed="${layout==='full'}">Complète</button></div>${layout!=='fiche'||U?.en?`<label class="copy-toggle"><input type="checkbox" id="copyEn" ${showEn?'checked':''}> 🇬🇧 Anglais</label>`:''}<button class="btn ghost small" id="copyPrint">Imprimer</button></div>
    </div>
    ${news.length?`<div class="nb-update no-print" role="status"><strong>📌 ${news.length} ${news.length>1?'nouveautés':'nouveauté'} depuis ta copie${snap.t?` du ${new Date(snap.t).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}`:''}</strong><span>Les passages surlignés en jaune sont nouveaux ou ont été complétés : ajoute-les dans ton cahier.</span><button class="btn small" id="nbAck">C’est fait, je les ai ajoutés ✓</button></div>`:''}
    ${today?`<div class="today-banner no-print"><strong>Leçon du jour · étape 2</strong><span>${stepText}</span></div>`:''}
    <article class="notebook" aria-label="Version cahier : ${esc(g.title)}">
      <div class="nb-date">${esc(date.charAt(0).toUpperCase()+date.slice(1))}</div>
      <h1 class="nb-title">${esc(g.title)}</h1>
      <p class="nb-sub${mk('sub',g.short)}">${esc(g.short)}</p>
      ${body}
    </article>
    <div class="topic-cta no-print">${today?(done?`<span class="chip">✓ Recopié</span>${copiedHere?'':`<button class="btn ghost" id="copyMark">J’ai recopié cette version ✓</button>`}<button class="btn" id="copyNext">Continuer : questions de base</button>`:`<button class="btn" id="copyDone">J’ai tout recopié ✓</button>`):copiedHere?'':`<button class="btn" id="copyMark">J’ai recopié cette page ✓</button>`}<button class="btn ghost" id="copyLesson">Revoir la leçon</button></div>`;
  app().show('gcopy');window.scrollTo(0,0);
  $('[data-back]',root).onclick=backHome;
  $('#copyEn')&&($('#copyEn').onchange=e=>{S().copyEn=e.target.checked;app().save();renderCopy(id)});
  $$('[data-nbmode]',root).forEach(b=>b.onclick=()=>{S().nbMode=b.dataset.nbmode;delete S().nbShort;pickedFor=id;app().save();renderCopy(id)});
  $('#copyPrint').onclick=()=>window.print();
  $('#copyLesson').onclick=()=>go('#g/'+id);
  $('#copyDone')&&($('#copyDone').onclick=()=>{markCopied(id,layout);daily()?.mark('copy');backHome()});
  $('#copyMark')&&($('#copyMark').onclick=()=>{markCopied(id,layout);app().toast('Noté : cette page est dans ton cahier ✓');renderCopy(id)});
  $('#nbAck')&&($('#nbAck').onclick=()=>{markCopied(id,layout);app().toast('Cahier à jour ✓');renderCopy(id)});
  $('#copyNext')&&($('#copyNext').onclick=()=>daily()?.start('daily-basic'));
}

/* ---------- practice runner (one topic, or a mixed session from the daily plan) ---------- */
const bankCache=new Map();
/* One sentence = one exercise. Word-order exercises have no prompt, so they are known by their answer; a multiple choice with
   no gap (« Quelle phrase est correcte ? », build 42) by its prompt and its right choice. */
const textOf=x=>x.type==='mcq'&&!/_{3,}/.test(x.prompt||'')?`${x.prompt||''} | ${(x.choices||[])[x.answer]??''}`:(x.prompt||(x.answers||[])[0]||(x.words||[]).join(' '));
const sig=x=>norm(textOf(x));
/* Questions the learner reported as wrong never come back (S.flags syncs with the progress, so they can be fixed later). */
const isFlagged=x=>!!x&&(!!x.flagged||!!(S().flags||{})[sig(x)]);
function practiceItems(id){
  if(bankCache.has(id))return bankCache.get(id);
  const g=card(id),p=plus(id);
  const extra=[g.drill,...(g.drills||[])].filter(Boolean).map(d=>({type:'mcq',lvl:1,prompt:d.prompt,choices:d.choices,answer:d.answer,explain:''}));
  const own=p.practice||[];
  // Order is stable on purpose (answer history is keyed by index): own set, card drills, then the larger bank.
  const base=own.length?[...own,...extra.filter(d=>!own.some(o=>sig(o)===sig(d)))]:extra;
  const seenSig=new Set(base.map(sig));
  const more=((D().grammarMore||{})[id]||[]).filter(m=>{const k=sig(m);if(seenSig.has(k))return false;seenSig.add(k);return true});
  const old=(S().aiBank||{})[id]; // questions generated for this learner, appended so their history keys stay stable
  const ai=old?.length?old:(window.TEF_AIBANK?.items(id)||[]);
  const all=[...base,...more,...ai];
  bankCache.set(id,all);return all;
}
const invalidate=id=>id?bankCache.delete(id):bankCache.clear();
/* ---------- variety (build 42) ----------
   Many questions of a subject share the same short answer (« de », « d’ ») or nearly the same words. answerKey gives a question's
   short answer (elision folded: d’ = de; "" when the answer is a whole sentence); diversify moves the questions past `cap` uses of
   one answer to the end of a ranked list, so a session holds a mix; spread reorders a session so that two questions in a row
   never share their answer or most of their words. */
const STOPW=new Set('le la les l un une des de du d à au aux et en est a ce cette ces il elle ils elles on je j tu nous vous qu que qui ne pas n se s y pour par sur dans avec son sa ses mon ma mes ton ta tes notre nos votre vos leur leurs très plus'.split(' '));
const wordsOf=s=>new Set((String(s||'').toLocaleLowerCase('fr').match(/[a-zàâçéèêëîïôûùüÿœæ]+/g)||[]).filter(w=>w.length>2&&!STOPW.has(w)));
const closeWords=(a,b)=>{if(a.size<3||b.size<3)return false;let n=0;for(const w of a)if(b.has(w))n++;return n/(a.size+b.size-n)>=.5};
function answerKey(x){
  if(!x)return '';const a=x.type==='mcq'?(x.choices||[])[x.answer]:x.type==='fill'?(x.answers||[])[0]:'';
  const k=String(a||'').toLocaleLowerCase('fr').replace(/[’']$/,'e').replace(/\s+/g,' ').trim();
  return k&&k.split(' ').length<=3?k:'';
}
function diversify(list,cap,xOf){
  const n=new Map(),keep=[],later=[];
  for(const o of list){const k=answerKey(xOf(o));if(k){const c=n.get(k)||0;n.set(k,c+1);if(c>=cap){later.push(o);continue}}keep.push(o)}
  return [...keep,...later];
}
function spread(items){
  const left=[...items],out=[];
  while(left.length){
    const prev=out[out.length-1],pk=prev&&answerKey(prev.x),pw=prev&&wordsOf(textOf(prev.x));
    let j=prev?left.findIndex(o=>{const k=answerKey(o.x);return !(k&&k===pk)&&!closeWords(wordsOf(textOf(o.x)),pw)}):0;
    if(j<0)j=0;out.push(left.splice(j,1)[0]);
  }
  return out;
}
/* What a subject's bank already has too much of, sent to the AI so the next batch tests other points: answers used by at least
   3 and 12 % of the gap / multiple-choice questions, and content words found in at least 4 and 8 % of the sentences. */
function overusedOf(list){
  const ans=new Map(),wd=new Map();let na=0;
  for(const x of list){const k=answerKey(x);if(k){na++;ans.set(k,(ans.get(k)||0)+1)}for(const w of wordsOf(textOf(x)))wd.set(w,(wd.get(w)||0)+1)}
  const top=(m,min,share,tot,max)=>[...m].filter(([,c])=>c>=min&&c>=share*tot).sort((a,b)=>b[1]-a[1]).slice(0,max).map(([k])=>k);
  return [...top(ans,3,.12,na,6).map(k=>`« ${k} »`),...top(wd,4,.08,list.length,10)];
}

/* ---------- new questions: unlimited automatic drills (generators.js) and AI questions (Claude, verified) ----------
   Build 37: every AI batch goes straight into the account's question bank (aibank.js), so nothing is lost and the bank can grow
   to thousands. A small queue makes batches in the background, one request at a time: « ✨ Préparer 50 questions », the mixed
   batches of the mélange, and automatic top-ups whenever a subject has fewer than 30 AI questions (15 before build 42) not yet done.
   « ✨ 10 nouvelles questions » then plays unseen ones at once (it only waits when none are ready). */
const aiReady=()=>!!window.TEF_CONNECTED?.ready;
/* Variety for a bank of thousands: each batch leans on the next line of the subject's fiche (so every rule, every table row and
   its « mais » get their questions in turn) and on the next everyday context; the avoid list mixes the latest questions with
   older ones picked at random. */
const CONTEXTS=['la préfecture et les démarches administratives','le logement (bail, voisins, travaux)','le travail (entretien, collègues, réunions)','la santé (médecin, pharmacie, hôpital)','l’école et les enfants','les transports (train, métro, voiture, vélo)','la banque, les impôts et les factures','les courses et le marché','le sport et les loisirs','les vacances et les voyages','l’environnement et le recyclage','les médias et le numérique','la vie associative et la citoyenneté','la famille et les amis','le restaurant et la cuisine','la culture (musée, cinéma, lecture)','la météo et les saisons','la ville et le quartier'];
function turn(key,len){if(!len)return -1;let m={};try{m=JSON.parse(localStorage.getItem('tef-ai-turn-v1')||'{}')}catch{}const n=(m[key]||0)%len;m[key]=n+1;try{localStorage.setItem('tef-ai-turn-v1',JSON.stringify(m))}catch{}return n}
function focusLines(id){
  const out=[],T=t=>lineText(t||'').replace(/\*/g,'');
  (ficheOf(id)||[]).forEach(s=>{if(s.use)return;const h=T(s.h);if(s.t?.rows?.length){const head=(s.t.head||[]).map(T).join(' | ');s.t.rows.forEach(r=>out.push(`${h} — ${head} : ${r.map(T).join(' | ')}`))}(s.l||[]).forEach(l=>out.push(`${h} — ${T(l)}`))});
  return (out.length?out:(plus(id).rule||[]).map(T)).filter(t=>t.length>12);
}
function avoidOf(list){const p=list.map(x=>x.type==='mcq'&&!/_{3,}/.test(x.prompt||'')?(x.choices||[])[x.answer]:(x.prompt||(x.answers||[])[0]||(x.words||[]).join(' '))).filter(Boolean);return p.length<=120?p:[...shuffle(p.slice(0,-60)).slice(0,60),...p.slice(-60)]}
function fetchAI(id,line){ // line: a fiche line to aim at (the error map, build 53); otherwise the subject's lines in turn
  const g=card(id),p=plus(id),f=line?[line]:focusLines(id),fi=line?0:turn(id,f.length);
  return window.TEF_CONNECTED.generateExercises({topic:{id,title:g.title,short:g.short,rule:p.rule||[g.details],mistakes:(g.mistakes||[]).map(m=>`${m.wrong} → ${m.right}`)},n:10,level:'mix',
    focus:fi<0?'':f[fi],theme:CONTEXTS[turn('ctx',CONTEXTS.length)],avoid:avoidOf(practiceItems(id)),overused:overusedOf(practiceItems(id))});
}
function fetchMix(){
  const ids=studied().slice(-8);
  const topics=ids.map(id=>{const g=card(id),p=plus(id);return {id,title:g.title,short:g.short,rule:(p.rule||[g.details]).slice(0,6),mistakes:(g.mistakes||[]).slice(0,2).map(m=>`${m.wrong} → ${m.right}`)}});
  return window.TEF_CONNECTED.generateExercises({mix:true,topics,n:10,level:'mix',theme:CONTEXTS[turn('ctx',CONTEXTS.length)],avoid:avoidOf(ids.flatMap(id=>practiceItems(id).filter(x=>x.also))),overused:overusedOf(ids.flatMap(id=>practiceItems(id).filter(x=>x.also)))});
}
/* Keep a batch: one subject, or (mix) the main subject of each question with the others in also. → [{tid,i,x}] */
async function storeBatch(r,tid){
  const known=new Set(D().grammar.map(g=>g.id));
  const list=(r?.exercises||[]).filter(x=>x&&x.type).map(x=>{const t=tid?[tid]:(x.topics||[]).filter(id=>known.has(id));const q={...x};delete q.topics;return t.length?{tid:t[0],also:t.slice(1),x:q}:null}).filter(Boolean);
  let added;
  if(window.TEF_AIBANK)added=await window.TEF_AIBANK.add(list);
  else{const st=S();st.aiBank=st.aiBank||{};added=list.map(o=>{const x={...o.x,ai:true,...(o.also.length?{also:o.also}:{})};(st.aiBank[o.tid]=st.aiBank[o.tid]||[]).push(x);invalidate(o.tid);return {tid:o.tid,x}});app().save()}
  return added.map(o=>({tid:o.tid,i:practiceItems(o.tid).indexOf(o.x),x:o.x})).filter(o=>o.i>=0);
}
const unseenAI=id=>{const log=S().course?.qlog||{};return practiceItems(id).map((x,i)=>({tid:id,i,x})).filter(o=>o.x.ai&&!log[id+':'+o.i]&&!isFlagged(o.x))};
const unseenMix=()=>studied().flatMap(id=>unseenAI(id).filter(o=>o.x.also?.length));
const stockText=id=>{const u=unseenAI(id).length,t=practiceItems(id).filter(x=>x.ai).length;return `✨ ${u} question${u>1?'s':''} IA pas encore faite${u>1?'s':''} · ${t} gardée${t>1?'s':''} sur ce sujet`};
addEventListener('tef:aibank',()=>{const el=document.querySelector('.ai-stock[data-tid]');if(el&&card(el.dataset.tid)){el.textContent=stockText(el.dataset.tid);if(aiReady()||practiceItems(el.dataset.tid).some(x=>x.ai))el.hidden=false}});
/* The background queue: jobs {k: subject id or 'mix', u: 1 when the learner asked for it}. Automatic top-ups run silently; the
   learner's own requests show a pill with progress and ×. The queue survives closing the app (localStorage), max 40 batches
   (10 for an account on the free AI allowance, build 50).
   An account the server refuses (not on the AI list, or its monthly allowance used up) stops the automatic requests on
   this device; for the allowance, until the next month. */
const JOBS=[],JK='tef-ai-jobs-v2',DK='tef-ai-denied',TK='tef-ai-tier',JMAX=40,JMAX_FREE=10;let jobRun=null,jobDone=0,jobFail=0;
const jmax=()=>{try{return localStorage.getItem(TK)===who()+':free'?JMAX_FREE:JMAX}catch{return JMAX}};
const noteTier=r=>{try{if(r?.tier&&who())localStorage.setItem(TK,who()+':'+r.tier)}catch{}};
const overQuota=()=>!!window.TEF_CONNECTED?.overQuota?.();
const isQuota=e=>!!window.TEF_CONNECTED?.isQuota?.(e);
const who=()=>window.TEF_CONNECTED?.session?.user?.id||'';
const denied=()=>{try{return !!who()&&localStorage.getItem(DK)===who()}catch{return false}};
const aiAuto=()=>aiReady()&&!denied()&&!overQuota();
const saveJobs=()=>{try{JOBS.length?localStorage.setItem(JK,JSON.stringify(JOBS)):localStorage.removeItem(JK)}catch{}};
function queueAI(kind,n=1,user=true){
  if(!aiReady()||(kind!=='mix'&&!card(kind)))return 0;
  const k=Math.max(0,Math.min(n,jmax()-JOBS.length));
  for(let j=0;j<k;j++)JOBS.push({k:kind,u:user?1:0});
  saveJobs();pill();if(k&&!jobRun)jobRun=runJobs();return k;
}
async function runJobs(){
  while(JOBS.length&&aiReady()){
    const kind=JOBS[0].k;
    try{const r=kind==='mix'?await fetchMix():await fetchAI(kind);noteTier(r);if(JOBS.length>jmax())JOBS.splice(jmax());jobDone+=(await storeBatch(r,kind==='mix'?null:kind)).length;jobFail=0;try{localStorage.removeItem(DK)}catch{}}
    catch(e){const m=e?.message||'';console.warn('AI batch',m);jobFail++;
      if(isQuota(e)){const asked=JOBS.some(j=>j.u);JOBS.splice(1);jobFail=0;if(asked)window.TEF_CONNECTED.quotaCard(e)}
      else if(/autoris/i.test(m)){try{localStorage.setItem(DK,who())}catch{};const asked=JOBS.some(j=>j.u);JOBS.splice(1);jobDone=0;if(asked)app().toast(m)}
      else if(jobFail>=3||/connect|401|session/i.test(m)){JOBS.splice(1);jobFail=0}}
    JOBS.shift();saveJobs();pill();
  }
  jobRun=null;
}
/* Batches left when the app was closed start again once the learner is signed in. */
addEventListener('tef:session',()=>{if(!aiReady()||jobRun)return;let left=[];try{left=JSON.parse(localStorage.getItem(JK)||'[]')}catch{}
  left=(Array.isArray(left)?left:[]).filter(j=>j&&(j.k==='mix'||(typeof j.k==='string'&&card(j.k))));JOBS.length=0;saveJobs();left.forEach(j=>queueAI(j.k,1,!!j.u))});
const queued=kind=>JOBS.some(j=>j.k===kind);
/* Build 42: new AI questions are asked for while 30 are still waiting (was 15), so a subject never runs short of new ones at
   25 questions a day plus review. */
const TOPUP=30,TOPUP_MIX=15;
const topUp=id=>{if(aiAuto()&&card(id)&&!queued(id)&&unseenAI(id).length<TOPUP)queueAI(id,1,false)};
const topUpMix=()=>{if(aiAuto()&&studied().length>1&&!queued('mix')&&unseenMix().length<TOPUP_MIX)queueAI('mix',1,false)};
function pill(){
  let el=document.getElementById('aiPill');
  if(!el&&!JOBS.some(j=>j.u)){if(!JOBS.length)jobDone=0;return} // automatic top-ups stay silent
  if(!JOBS.length){
    if(el){el.querySelector('.ap-t').textContent=jobDone?`✨ ${jobDone} nouvelles questions prêtes et gardées`:'✨ Terminé';el.querySelector('.ap-x').hidden=true;setTimeout(()=>{if(!JOBS.length)document.getElementById('aiPill')?.remove()},6000)}
    jobDone=0;return;
  }
  if(!el){el=document.createElement('div');el.id='aiPill';el.className='ai-pill';el.setAttribute('role','status');el.innerHTML='<span class="ap-t"></span><button type="button" class="ap-x" title="Arrêter" aria-label="Arrêter la préparation">×</button>';document.body.appendChild(el);el.querySelector('.ap-x').onclick=()=>{JOBS.splice(1);saveJobs();pill()}}
  el.querySelector('.ap-x').hidden=false;
  el.querySelector('.ap-t').textContent=`✨ ${JOBS.length*10} questions IA en préparation${jobDone?` · ${jobDone} prêtes`:''}`;
}
async function generateAI(id,btn){
  if(!aiReady())return app().toast('Connecte-toi (☁️ Sync) pour les questions IA.');
  const g=card(id);
  try{
    let got=unseenAI(id);
    if(got.length<10){
      if(btn){btn.disabled=true;btn.dataset.label=btn.textContent;btn.textContent='Génération et vérification… (≈30 s)'}
      got=[...got,...await storeBatch(await fetchAI(id),id)];
    }
    if(!got.length)throw new Error('Aucune question validée. Réessaie.');
    try{localStorage.removeItem(DK)}catch{}
    session({key:'ai-'+id,title:`Nouvelles questions (IA) · ${g.title}`,topicId:null,ai:true,items:got.slice(0,10),back:P?.back||{label:g.title,fn:()=>go('#g/'+id)},
      more:{label:'✨ 10 autres questions (IA)',fn:(b)=>generateAI(id,b)},extraMore:moreFor(id)},false);
    topUp(id);
  }catch(e){if(isQuota(e))window.TEF_CONNECTED.quotaCard(e);else app().toast(e.message||'Génération impossible.');if(btn){btn.disabled=false;btn.textContent=btn.dataset.label||btn.textContent}}
}
function unlimited(id){
  const n=15,items=window.TEF_GEN?.make(id,n)||[];if(!items.length)return;
  session({key:'gen-'+id,title:`Exercices illimités · ${card(id).title}`,topicId:null,items,back:{label:card(id).title,fn:()=>go('#g/'+id)},
    more:{label:`Encore ${n} exercices`,fn:()=>unlimited(id)}},false);
}
/* ---------- 🎲 Mélange (build 36): 25 questions on every subject studied so far, shuffled ----------
   Subjects = those finished in the course, those with answers, and today's. About 30 % are AI questions that mix two subjects
   in one sentence (stored in the bank of their main subject, with x.also = the others), the rest a round-robin over the
   subjects (mistakes, unseen, then the oldest first), plus a few automatic drills. */
const MIXN=25;
function studied(){
  const c=S().course||{},ids=new Set(c.seq||[]);
  for(const k in (c.qlog||{}))ids.add(k.split(':')[0]);
  if(c.day?.topicId&&(c.day.read||c.day.practice||c.day.ctrl))ids.add(c.day.topicId);
  return D().grammar.map(g=>g.id).filter(id=>ids.has(id));
}
function mixItems(n){
  /* Build 41: questions resting after a right answer (daily.js, spaced repetition) stay out. When too few are left, new AI
     questions are asked for and automatic drills fill in; resting ones come back only as a last resort, the soonest first. */
  const ids=studied(),dl=daily(),pools={},cross=[],later=[],rest=(id,i)=>!!dl?.resting?.(id,i);
  for(const id of ids){
    const all=practiceItems(id),order=dl?.order?dl.order(id):all.map((_,i)=>i);
    pools[id]=[];const varied=diversify(order.map(i=>({i})),2,o=>all[o.i]).map(o=>o.i);
    for(const i of varied){if(!all[i])continue;const o={tid:id,i,x:all[i]};if(rest(id,i))later.push(o);else(all[i].also?.length?cross:pools[id]).push(o)}
    if(!pools[id].length)topUp(id);
  }
  const nx=ids.length>1?Math.round(n*.3):0,take=cross.slice(0,nx);
  const gen=ids.filter(id=>window.TEF_GEN?.has(id)),nGen=gen.length?Math.min(3,Math.round(n/8)):0;
  const ring=shuffle(ids);let k=0;
  while(take.length<n-nGen&&ring.some(id=>pools[id].length)){const p=pools[ring[k++%ring.length]];if(p.length)take.push(p.shift())}
  if(take.length<n-nGen)take.push(...cross.slice(nx,nx+n-nGen-take.length));
  const drills=gen.length?Math.max(nGen,take.length<n-nGen?Math.min(n-take.length,gen.length*4):0):0;
  for(let j=0;j<drills&&take.length<n;j++)take.push(...(window.TEF_GEN.make(gen[j%gen.length],1)||[]));
  if(take.length<n){later.sort((a,b)=>dl.restLeft(a.tid,a.i)-dl.restLeft(b.tid,b.i));take.push(...later.slice(0,n-take.length))}
  return shuffle(take).slice(0,n);
}
function mix(){
  const ids=studied();if(!ids.length)return app().toast('Commence par une leçon : le mélange reprend les sujets que tu as étudiés.');
  const items=mixItems(MIXN);if(!items.length)return app().toast('Pas encore de questions sur tes sujets.');
  origin='grammar';topUpMix();
  session({key:'mix',title:`🎲 Mélange · ${ids.length} sujet${ids.length>1?'s':''}`,mixed:true,topicId:null,items,
    back:{label:'Grammaire',fn:()=>app().show('grammar')},more:{label:'🎲 25 autres questions',fn:()=>mix()},
    extraMore:aiReady()&&ids.length>1?{label:'✨ 10 questions IA qui mêlent les sujets',fn:(b)=>generateMix(b)}:null},false);
}
/* AI questions that mix the subjects: unseen ones first, a new batch only when none are ready. */
async function generateMix(btn){
  if(!aiReady())return app().toast('Connecte-toi (☁️ Sync) pour les questions IA.');
  try{
    let got=unseenMix();
    if(got.length<10){
      if(btn){btn.disabled=true;btn.dataset.label=btn.textContent;btn.textContent='Génération et vérification… (≈30 s)'}
      got=[...got,...(await storeBatch(await fetchMix(),null)).filter(o=>o.x.also?.length)];
    }
    if(!got.length)throw new Error('Aucune question validée. Réessaie.');
    session({key:'mix-ai',title:'✨ Questions IA qui mêlent les sujets',mixed:true,topicId:null,ai:true,items:shuffle(got).slice(0,10),
      back:{label:'Grammaire',fn:()=>app().show('grammar')},more:{label:'✨ 10 autres questions (IA)',fn:(b)=>generateMix(b)},
      extraMore:{label:'🎲 Mélange : 25 questions',fn:()=>mix()}},false);
    topUpMix();
  }catch(e){if(isQuota(e))window.TEF_CONNECTED.quotaCard(e);else app().toast(e.message||'Génération impossible.');if(btn){btn.disabled=false;btn.textContent=btn.dataset.label||btn.textContent}}
}
/* Secondary « new questions » button shown on end screens. */
const moreFor=id=>aiReady()?{label:'✨ 10 nouvelles questions (IA)',fn:(b)=>generateAI(id,b)}:window.TEF_GEN?.has(id)?{label:'♾️ Exercices automatiques',fn:()=>unlimited(id)}:null;
/* 1 = basic, 2 = intermediate, 3 = B2. The first 12 exercises were written from easy to hard. */
function levelOf(id,i){
  const x=practiceItems(id)[i];if(!x)return 1;if(x.lvl)return x.lvl;
  const own=(plus(id).practice||[]).length;return i<own?(i<5?1:i<9?2:3):1;
}
let P=null;
const SERIES=15;
function renderPractice(id,only){
  const all=practiceItems(id);
  const idx=only||(daily()?.pickFrom(id,SERIES,{fresh:true})||all.map((_,i)=>i).slice(0,SERIES));
  if(origin!=='today'||!daily()?.isTodayTopic(id))origin='grammar';
  let list=idx.map(i=>({tid:id,i,x:all[i]})).filter(o=>o.x);
  if(!only)topUp(id); // keep AI questions ready for this subject
  if(!only&&list.length<SERIES)list=[...list,...(window.TEF_GEN?.make(id,SERIES-list.length)||[])];
  /* No more new or due questions: never stop. Go round again (today's mistakes first, then the questions closest to the end of
     their rest) and get new AI ones ready. */
  if(!only&&list.length<SERIES){
    const have=new Set(list.map(o=>o.i)),again=(daily()?.pickAgain(id,SERIES-list.length,have)||[]).map(i=>({tid:id,i,x:all[i]})).filter(o=>o.x);
    if(again.length){list=[...list,...again];app().toast(aiReady()?'Plus de questions nouvelles ou à revoir sur ce sujet : on refait tes erreurs, puis celles qui reviennent bientôt. ✨ De nouvelles questions IA se préparent.':'Plus de questions nouvelles ou à revoir sur ce sujet : on refait tes erreurs, puis celles qui reviennent bientôt.')}
  }
  if(!list.length){app().toast('Pas encore de questions sur ce sujet.');return}
  session({key:'topic-'+id,title:card(id).title,topicId:id,items:list,back:{label:card(id).title,fn:()=>go('#g/'+id)},extraMore:moreFor(id),
    more:{label:`Encore ${SERIES} questions`,fn:()=>{P=null;renderPractice(id);if(location.hash!=='#gp/'+id)history.replaceState(null,'','#gp/'+id)}}},true);
}
/* cfg: {key,title,items:[{tid,i,x}],mixed?,topicId?,back:{label,fn},onEnd?(summary),endPrimary?{label,fn}} */
function session(cfg,viaRoute){
  P={...cfg,items:spread(cfg.items||[]),idx:0,results:[]};
  if(cfg.test)closeRule(); // a contrôle is done without the fiche
  if(!viaRoute&&location.hash!=='#gs/'+cfg.key){location.hash='#gs/'+cfg.key;return}
  app().show('gpractice');window.scrollTo(0,0);renderExercise();
}
function head(){
  const done=P.results.length,ok=P.results.filter(r=>r.ok).length;
  return `<div class="practice-head"><button class="back-link" data-lesson>‹ ${esc(P.back.label)}</button>${P.mixed||P.subtitle?`<div class="practice-title">${esc(P.title)}</div>`:''}<div class="practice-progress"><span>${Math.min(P.idx+1,P.items.length)}/${P.items.length}</span><span class="muted">${ok} juste${ok>1?'s':''} sur ${done}</span></div><div class="mini-bar"><i style="width:${Math.round(100*P.idx/P.items.length)}%"></i></div></div>`;
}
/* « (aller, futur simple) », « aller (futur simple) » and « aller, futur simple » are all shown as (aller, futur simple). */
const cueText=h=>String(h).trim().replace(/^\((.*)\)$/,'$1').replace(/\s*\(([^()]*)\)/g,', $1').replace(/^,\s*/,'').trim();
function promptHTML(s,inputHTML){
  const parts=String(s).split(/_{3,}/);
  if(parts.length<2)return esc(s)+(inputHTML?`<div style="margin-top:10px">${inputHTML}</div>`:'');
  return parts.map(esc).join(inputHTML||'<span class="gap">____</span>');
}
function renderExercise(){
  const root=$('#gpracticeBody');
  if(P.idx>=P.items.length)return renderEnd();
  const it=P.items[P.idx],x=it.x;
  let body='';
  if(x.type==='mcq'){
    const order=shuffle(x.choices.map((c,i)=>({c,ok:i===x.answer})));
    body=`<p class="ex-prompt">${promptHTML(x.prompt)}</p><div class="choice-list">${order.map(o=>`<button class="choice" data-ok="${o.ok?1:0}">${esc(o.c)}</button>`).join('')}</div>`;
  }else if(x.type==='fill'){
    /* A gap's hint says which word or form goes in it (« pouvoir », « possessif, je »), so it is shown right after the gap, textbook style. */
    const cue=x.hint?` <span class="ex-cue">(${esc(cueText(x.hint))})</span>`:'';
    body=`<p class="ex-prompt">${promptHTML(x.prompt,'<input class="gap-input" id="exInput" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="done">'+cue)}</p>${accentBar()}<button class="btn" id="exCheck">Vérifier</button>`;
  }else if(x.type==='fix'||x.type==='transform'){
    /* « Corrige l’erreur » says how many errors there are, counted from the wrong and corrected sentences (AI questions can hold more than one). */
    const instr=x.type==='fix'?(window.TEF_ERRCOUNT?.instruction(x)||x.instruction||'Cette phrase contient une erreur. Réécris-la correctement.'):(x.instruction||'Réécris la phrase.');
    body=`${instr?`<p class="ex-instruction">${esc(instr)}</p>`:''}<div class="doc-box ex-source">${esc(x.prompt)}</div><textarea class="writing-area ex-area" id="exInput" rows="3" autocomplete="off" autocapitalize="sentences" spellcheck="false">${x.type==='fix'?esc(x.prompt):''}</textarea>${x.hint?`<button class="hint-btn" id="exHint">Indice</button><span class="muted" id="exHintText" hidden>${esc(x.hint)}</span>`:''}${accentBar()}<button class="btn" id="exCheck">Vérifier</button>`;
  }else if(x.type==='order'){
    body=`<p class="ex-instruction">Touche les mots dans le bon ordre pour former la phrase.</p><div class="order-line" id="orderLine"><span class="muted">Ta phrase apparaîtra ici</span></div><div class="order-bank" id="orderBank">${shuffle(x.words.map((w,i)=>({w,i}))).map(o=>`<button class="token" data-t="${o.i}">${esc(o.w)}</button>`).join('')}</div><div class="button-row"><button class="btn ghost small" id="orderReset">Recommencer</button><button class="btn" id="exCheck">Vérifier</button></div>`;
  }
  const alsoT=(x.also||[]).map(id=>card(id)?.title).filter(Boolean);
  const topicChip=(P.mixed?`<span class="chip topic-chip">${esc([card(it.tid).title,...alsoT].join(' + '))}</span>`:alsoT.length?`<span class="chip topic-chip">+ ${esc(alsoT.join(' + '))}</span>`:'')+(x.ai?'<span class="chip ai-chip">IA</span>':x.gen?'<span class="chip ai-chip">auto</span>':'');
  const nF=P.test?0:ruleTids(it.tid,x).length,ruleBtn=nF?`<button type="button" class="rule-btn" id="exRule" title="${nF>1?'Ouvrir les fiches de ces sujets':'Ouvrir la fiche de ce sujet'}">📖 ${nF>1?'Fiches':'Fiche'}</button>`:'';
  root.innerHTML=head()+`<div class="card exercise"><div class="exercise-top"><span class="kicker">${TYPE_LABEL[x.type]||''}</span><span class="ex-top-end">${topicChip}${ruleBtn}</span></div>${body}<div id="exFb"></div><div class="runner-nav" id="exNav" hidden><span></span><button class="btn" id="exNext">${P.idx<P.items.length-1?'Suivant ›':'Voir mon score'}</button></div></div>`;
  $('[data-lesson]',root).onclick=()=>P.back.fn();
  $('#exRule')&&($('#exRule').onclick=()=>RP?closeRule():rulePanel(it.tid,x,P.results.length>P.idx));
  if(RP){if(nF)rulePanel(it.tid,x,false);else closeRule()}
  if(P.test)$('.exercise-top .kicker',root)?.insertAdjacentHTML('afterend','<span class="chip test-chip">🎯 Contrôle · sans la fiche</span>');
  $('#exHint')&&($('#exHint').onclick=()=>{$('#exHintText').hidden=false;$('#exHint').hidden=true});
  $$('.accent-key',root).forEach(k=>k.onmousedown=e=>{e.preventDefault();const i=$('#exInput');if(!i)return;const s=i.selectionStart??i.value.length,en=i.selectionEnd??s;i.value=i.value.slice(0,s)+k.textContent+i.value.slice(en);i.selectionStart=i.selectionEnd=s+k.textContent.length;i.focus()});
  if(x.type==='mcq'){
    $$('[data-ok]',root).forEach(b=>b.onclick=()=>{
      if(P.results.length>P.idx)return;
      const ok=b.dataset.ok==='1';$$('[data-ok]',root).forEach(y=>{y.disabled=true;if(y.dataset.ok==='1')y.classList.add('correct')});if(!ok)b.classList.add('wrong');
      record(ok,b.textContent,x.choices[x.answer]);feedback(ok?'ok':'wrong',x,ok?'':esc(x.choices[x.answer]));
    });
  }else if(x.type==='order'){
    const picked=[];
    const paint=()=>{$('#orderLine').innerHTML=picked.length?picked.map((i,k)=>`<button class="token in" data-k="${k}">${esc(x.words[i])}</button>`).join(''):'<span class="muted">Ta phrase apparaîtra ici</span>';$$('#orderBank .token').forEach(b=>b.disabled=picked.includes(+b.dataset.t));$$('#orderLine [data-k]').forEach(b=>b.onclick=()=>{if(P.results.length>P.idx)return;picked.splice(+b.dataset.k,1);paint()})};
    $$('#orderBank .token').forEach(b=>b.onclick=()=>{if(P.results.length>P.idx)return;picked.push(+b.dataset.t);paint()});
    $('#orderReset').onclick=()=>{if(P.results.length>P.idx)return;picked.length=0;paint()};
    $('#exCheck').onclick=()=>{
      if(picked.length<x.words.length)return app().toast('Utilise tous les mots.');
      const given=picked.map(i=>x.words[i]).join(' ');gradeTyped(x,given);
    };
  }else{
    const inp=$('#exInput');inp.focus();
    if(x.type!=='fill')inp.setSelectionRange?.(inp.value.length,inp.value.length);
    inp.onkeydown=e=>{if(e.key==='Enter'&&(x.type==='fill'||!e.shiftKey)){e.preventDefault();$('#exCheck').click()}};
    $('#exCheck').onclick=()=>gradeTyped(x,inp.value);
  }
}
function accentBar(){return `<div class="accent-bar" aria-label="Accents">${['é','è','ê','à','â','ù','û','ç','ô','î','ï','ë','œ','’','«','»'].map(c=>`<button type="button" class="accent-key">${c}</button>`).join('')}</div>`}
function gradeTyped(x,given){
  if(P.results.length>P.idx)return;
  const r=check(given,x.answers);
  if(r.verdict==='empty')return app().toast('Écris ta réponse.');
  if(x.type==='fix'&&norm(given)===norm(x.prompt)&&r.verdict!=='ok')return app().toast((window.TEF_ERRCOUNT?.count(x.prompt,x.answers,x.errors)||1)>1?'Il y a des erreurs à corriger dans la phrase.':'Il y a une erreur à corriger dans la phrase.');
  const ok=r.verdict==='ok',best=closest(given,x.answers);
  $('#exInput')&&($('#exInput').disabled=true);$('#exCheck').disabled=true;
  record(ok,given,best);
  const fullGiven=x.type==='fill'?String(x.prompt).replace(/_{3,}/,given.trim()):given;
  const fullBest=x.type==='fill'?String(x.prompt).replace(/_{3,}/,best):best;
  feedback(r.verdict,x,ok?'':(x.type==='fill'?`<strong>${esc(best)}</strong>`:esc(best)),ok?'':diff(fullGiven,fullBest),x.answers.length>1&&!ok?alsoOk(x.answers,best):null);
}
/* Other accepted answers, without the ones that only differ by a comma; at most three are shown. */
function alsoOk(answers,best){
  const seen=new Set([nocomma(norm(best))]),out=[];
  for(const a of answers){const k=nocomma(norm(a));if(!seen.has(k)){seen.add(k);out.push(a)}}
  return out.length>3?[...out.slice(0,3),'…']:out;
}
/* A report waiting for its optional note: sent on « Envoyer », on the next question, or when the learner leaves the series. */
let flagFlush=null;
addEventListener('hashchange',()=>{flagFlush&&flagFlush()});
function feedback(verdict,x,expected,diffHTML,others){
  const title={ok:'✓ Correct',accents:'≈ Presque : vérifie les accents',wrong:'✕ Pas tout à fait'}[verdict];
  $('#exFb').innerHTML=`<div class="feedback ex-feedback v-${verdict}"><strong>${title}</strong>${expected?`<div>Réponse attendue : ${expected}</div>`:''}${diffHTML?`<div class="diff">${diffHTML}</div>`:''}${others?.length?`<div class="muted">Aussi accepté : ${others.map(esc).join(' · ')}</div>`:''}${x.explain?`<div class="ex-explain">${esc(x.explain)}</div>`:''}</div>`;
  const cur=P.items[P.idx];
  const nF=P.test?0:ruleTids(cur.tid,cur.x).length;
  if(nF){$('#exFb .ex-feedback').insertAdjacentHTML('beforeend',`<button type="button" class="link-btn rule-link" id="exRuleHit">📖 ${nF>1?'Voir les règles dans les fiches':'Voir la règle dans la fiche'}</button>`);$('#exRuleHit').onclick=()=>rulePanel(cur.tid,cur.x,true);if(RP)rulePanel(cur.tid,cur.x,true)}
  if(!P.items[P.idx]?.x?.gen)$('#exFb').insertAdjacentHTML('beforeend','<button class="link-btn flag-btn" id="exFlag">Signaler une erreur dans cette question</button>');
  $('#exFlag')&&($('#exFlag').onclick=()=>{
    const it=P.items[P.idx],st=S();st.flags=st.flags||{};
    st.flags[sig(it.x)]={t:Date.now(),tid:it.tid,type:it.x.type,ai:!!it.x.ai};
    if(it.x.ai)it.x.flagged=true;
    app().save();$('#exFlag').textContent='Merci : cette question ne reviendra plus.';$('#exFlag').disabled=true;
    /* The report also reaches the publisher: tef_flags for a signed-in learner (support.js), else the contact link. */
    const SUP=window.TEF_SUPPORT,conn=window.TEF_CONNECTED;if(!SUP)return;
    if(conn&&conn.session&&conn.supabase&&!conn.guest){
      $('#exFlag').insertAdjacentHTML('afterend','<div class="flag-note" id="exFlagNote"><input id="exFlagText" type="text" maxlength="500" placeholder="Qu’est-ce qui ne va pas ? (facultatif)" aria-label="Précision sur l’erreur (facultatif)"><button type="button" class="btn small secondary" id="exFlagSend">Envoyer</button></div>');
      const r=SUP.row({sig:sig(it.x),tid:it.tid,type:it.x.type,ai:!!it.x.ai},app().BUILD,'');
      flagFlush=()=>{flagFlush=null;const box=$('#exFlagNote');r.note=SUP.row({},0,$('#exFlagText')?.value).note;if(box)box.innerHTML='<span class="muted" role="status">Envoi…</span>';SUP.send(conn,r).then(o=>{const t=box&&box.querySelector('span');if(t)t.textContent=o.sent?'Signalement envoyé. Merci.':'Signalement gardé sur cet appareil : l’envoi n’a pas abouti.'})};
      $('#exFlagSend').onclick=()=>flagFlush&&flagFlush();
      $('#exFlagNote').scrollIntoView({block:'center'});
    }else{const h=SUP.contactHref('Erreur dans une question');if(h)$('#exFlag').insertAdjacentHTML('afterend','<a class="link-btn flag-btn" id="exFlagMail" href="'+h+'">Nous écrire à propos de cette question</a>')}
  });
  $('#exNav').hidden=false;$('#exNext').focus();
  $('#exNext').onclick=()=>{flagFlush&&flagFlush();P.idx++;renderExercise()};
}
function record(ok,given,expected){
  const st=S(),it=P.items[P.idx],x=it.x,g=card(it.tid);
  st.gstats[it.tid]=st.gstats[it.tid]||{n:0,ok:0};st.gstats[it.tid].n++;if(ok)st.gstats[it.tid].ok++;
  P.results.push({ok,k:P.idx});
  daily()?.logAnswer(it.tid,it.i,ok);
  if(!ok&&given&&x.type!=='mcq'&&x.type!=='order'){
    st.aiErrors=app().mergeAIErrors(st.aiErrors,[{original:String(x.type==='fill'?x.prompt.replace(/_{3,}/,given.trim()):given).trim(),correction:x.type==='fill'?x.prompt.replace(/_{3,}/,expected):expected,rule:x.explain||g.short,category:`Grammaire : ${g.title}`}]);
  }
  app().save();
}
function renderEnd(){
  closeRule();
  const ok=P.results.filter(r=>r.ok).length,total=P.results.length,wrongK=P.results.filter(r=>!r.ok).map(r=>r.k);
  const st=S();st.gbest=st.gbest||{};
  if(P.topicId&&P.items.length===practiceItems(P.topicId).length&&(!st.gbest[P.topicId]||ok>st.gbest[P.topicId].score))st.gbest[P.topicId]={score:ok,total,date:new Date().toISOString()};
  app().addMin(Math.max(2,Math.round(total*0.7)));app().save();app().errors?.();
  // per-topic breakdown for mixed sessions
  const by={};P.results.forEach(r=>{const t=P.items[r.k].tid;by[t]=by[t]||{ok:0,n:0};by[t].n++;if(r.ok)by[t].ok++});
  const breakdown=P.mixed?`<div class="breakdown">${Object.entries(by).map(([t,v])=>`<div class="bd-row"><span>${esc(card(t).title)}</span><strong class="${v.ok===v.n?'ok':v.ok/v.n>=.5?'mid':'low'}">${v.ok}/${v.n}</strong></div>`).join('')}</div>`:'';
  const cb=P.onEnd;P.onEnd=null; // only the first full pass counts for the daily plan
  const custom=cb?.({ok,total,by})||null;
  const pct=total?Math.round(100*ok/total):0;
  const msg=custom?.msg||(pct>=85?'Excellent : c’est en place.':pct>=60?'Bien. Refais tes erreurs maintenant, puis relis la partie « À retenir ».':'Relis la règle et les exemples, puis refais tes erreurs. Elles sont aussi dans « Mes erreurs ».');
  const primary=P.endPrimary,more=P.more,extra=P.extraMore;
  /* Contrôle: the rules behind the mistakes, each one opening the fiche at its line. */
  const rv=[];
  if(P.test){const seen=new Set();for(const k of wrongK){const it=P.items[k],m=ruleMatch(it.tid,it.x),F=ficheOf(it.tid)||[],id=m?(m.key||'s'+m.sec):'?';
    if(seen.has(id))continue;seen.add(id);
    const what=m?.none?`« ${m.noun} » : à apprendre avec son article`:m?.text?(m.text.includes(' | ')?m.text.split(' | ')[0]:m.text).replace(/\*/g,''):'';const cut=t=>t.length>80?t.slice(0,t.lastIndexOf(' ',78)).replace(/[\s,;:·(]+$/,'')+'…':t;
    rv.push({it,label:[m&&F[m.sec]?F[m.sec].h:'',cut(what)].filter(Boolean).join(' · ')||'La fiche du sujet'})}}
  const review=rv.length?`<div class="rv-box"><h3>À revoir dans ta fiche</h3><ul class="rv-list">${rv.map((r,i)=>`<li><button type="button" class="linklike" data-rv="${i}">📖 ${esc(r.label)}</button></li>`).join('')}</ul></div>`:'';
  const verdict=P.test&&custom?`<p class="ctrl-verdict ${custom.pass?'ok':'ko'}">${custom.pass?'✓ Contrôle réussi':'Contrôle pas encore réussi'}</p>`:'';
  $('#gpracticeBody').innerHTML=`<div class="practice-head"><button class="back-link" data-lesson>‹ ${esc(P.back.label)}</button></div><div class="card intro-card">${verdict}<h2>${ok}/${total}</h2><p>${msg}</p>${breakdown}${review}<div class="button-row" style="justify-content:center">${primary?`<button class="btn" id="endPrimary">${esc(primary.label)}</button>`:''}${wrongK.length?`<button class="btn ${primary?'secondary':''}" id="redoWrong">Refaire mes erreurs (${wrongK.length})</button>`:''}${more?`<button class="btn ${wrongK.length||primary?'secondary':''}" id="moreQ">${esc(more.label)}</button>`:''}${extra?`<button class="btn ghost" id="extraQ">${esc(extra.label)}</button>`:''}<button class="btn ghost" data-lesson>${P.topicId?'Revoir le cours':'Retour'}</button></div></div>`;
  $$('[data-lesson]').forEach(b=>b.onclick=()=>P.back.fn());
  $('#endPrimary')&&($('#endPrimary').onclick=()=>primary.fn());
  $$('[data-rv]').forEach(b=>b.onclick=()=>{const r=rv[+b.dataset.rv];rulePanel(r.it.tid,r.it.x,true)});
  $('#redoWrong')&&($('#redoWrong').onclick=()=>session({...P,key:P.key+'-r',title:P.title,items:wrongK.map(k=>P.items[k]),onEnd:null},false));
  $('#moreQ')&&($('#moreQ').onclick=e=>more.fn(e.currentTarget));
  $('#extraQ')&&($('#extraQ').onclick=e=>extra.fn(e.currentTarget));
}

function init(){
  window.addEventListener('hashchange',()=>{if(!route()&&/^#?$/.test(location.hash)){const v=S().view;if(/^g(topic|practice|copy)$/.test(v))app().show(origin==='today'?'today':'grammar')}});
  route();
}
window.TEF_TOPIC={init,open:(id,o)=>{origin=o||'grammar';go('#g/'+id)},copy:(id,o)=>{origin=o||'grammar';go('#c/'+id)},practice:id=>go('#gp/'+id),
  session:(cfg)=>{origin='today';session(cfg,false);const t=window.TEF_DAILY?.ensureDay?.()?.topicId;if(t)topUp(t)},check,norm,practiceItems,answerKey,diversify,spread,overusedOf,isFlagged,levelOf,lessonLines,notebookLines:linesFor,ruleMatch,rulePanel,closeRule,aiForLine:async(id,line)=>storeBatch(await fetchAI(id,line),id),queueAI,queued,topUp,aiQueued:queued,invalidate,unseenAI,mix,mixItems,studied,updatesOf,markCopied,notebookUpdates,invalidate,moreFor,unlimited,generateAI,route,current:()=>P&&{key:P.key,items:P.items.map(o=>({tid:o.tid,i:o.i,x:o.x})),idx:P.idx}};
})();
