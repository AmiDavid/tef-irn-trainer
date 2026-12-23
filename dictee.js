/*
 * « Dictée flash » (build 51): one sentence is read once by the browser's voice, the learner types it,
 * and a word-level diff shows each miss. Series of 5, two to five minutes, no network.
 * Sentences come from the app's own listening transcripts (content/listening.js): no outside material.
 * Results live in S.dictee, apart from the log the level estimates read, so a dictation never moves them.
 * The picker and the diff are pure and also load from Node (tests/dictee.test.cjs); the drill needs a page.
 */
(function(root){
  const DAY=864e5,KEEP_DAYS=7,LEVELS=['A2','B1','B2','C1'];
  const E=()=>root.TEF_ERRCOUNT||(typeof require==='function'?require('./errcount.js'):null);

  /* ---------- sentences ---------- */
  const ABBR=/(^|[\s’'(])(M|Mme|Mmes|Mlle|MM|Dr|Pr|Me|St|Ste|etc|cf|tél|av|bd|n°|N°|h|km|kg|min|p|ex)\.?(?=$|[\s,;:!?)])|\b[A-ZÀ-Ý]{2,}\b|\b\p{L}\.\p{L}/u;
  const FILLER=/(^|[\s’'])(euh|hein|ben|bah|hum|pff)(?=$|[\s,;:!?.…])/i;
  const ODD=/[«»“”"()\[\]\/\\*_#@%€$&+=<>|~^]|\.\.\.|…|\s[-–—]\s/;
  const CAP=/^\p{Lu}/u;
  const tokens=s=>s.split(/\s+/).map(w=>w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu,'')).filter(Boolean);
  const afterElision=w=>w.replace(/^\p{L}{1,2}[’']/u,''); // l’Italie → Italie, d’Adam → Adam
  function split(text){
    return String(text||'').split(/\n+/).flatMap(line=>line.replace(/^\s*[—–-]\s*/,'').split(/(?<=[.!?])\s+/)).map(s=>s.trim()).filter(Boolean);
  }
  /* Every sentence of every transcript, then the ones a dictation can use: 6 to 14 words, no digits,
     no abbreviations, no proper names (a capital after the first word, or a first word that is a known name). */
  function sentences(items){
    const all=[];
    for(const it of items||[]){
      const parts=it.lines?.length?it.lines.map(l=>l[1]):[it.text];
      let n=0;for(const p of parts)for(const s of split(p))all.push({id:`${it.id}#${n++}`,item:it.id,level:it.level,text:s});
    }
    const names=new Set(),lower=new Set();
    for(const s of all)tokens(s.text).forEach((w,i)=>{const c=afterElision(w);if(i>0&&CAP.test(c))names.add(c);else if(i>0)lower.add(c.toLocaleLowerCase('fr'))});
    return all.filter(s=>{
      const t=s.text,w=tokens(t);
      if(w.length<6||w.length>14)return false;
      if(/\d/.test(t)||ABBR.test(t)||FILLER.test(t)||ODD.test(t))return false;
      if(w.slice(1).some(x=>CAP.test(afterElision(x))))return false;
      const first=afterElision(w[0]);
      if(names.has(first)&&!lower.has(first.toLocaleLowerCase('fr')))return false;
      return /[.!?]$/.test(t);
    });
  }

  /* ---------- picker ---------- */
  /* n sentences near the learner's level, never one done right in the last 7 days (rec.done: id → time of the
     last right answer), at most one per transcript when the pool allows it. rnd is injectable for tests. */
  function pick(pool,opt){
    const {level='B1',done={},now=Date.now(),n=5,rnd=Math.random}=opt||{};
    const fresh=pool.filter(s=>!(done[s.id]&&now-done[s.id]<KEEP_DAYS*DAY));
    const at=Math.max(0,LEVELS.indexOf(level)),dist=s=>Math.abs(Math.max(0,LEVELS.indexOf(s.level))-at);
    const ranked=fresh.map(s=>({s,d:dist(s),r:rnd()})).sort((a,b)=>a.d-b.d||a.r-b.r).map(x=>x.s);
    const out=[],seen=new Set();
    for(const s of ranked){if(out.length>=n)break;if(seen.has(s.item))continue;seen.add(s.item);out.push(s)}
    for(const s of ranked){if(out.length>=n)break;if(!out.includes(s))out.push(s)}
    return out;
  }

  /* ---------- diff ---------- */
  /* The typed sentence against the right one, word by word: [{t:'ok'|'wrong'|'missing'|'extra', typed:[], right:[]}].
     Same reading as the error counter: case, commas, apostrophe style and final punctuation are ignored, accents count. */
  function diff(typed,right){
    const e=E(),a=e.words(typed),h=e.hunks(typed,right),out=[];let i=0;
    for(const k of h){
      if(k.at>i)out.push({t:'ok',typed:a.slice(i,k.at),right:a.slice(i,k.at)});
      out.push({t:k.del.length&&k.ins.length?'wrong':k.ins.length?'missing':'extra',typed:k.del,right:k.ins});
      i=k.at+k.del.length;
    }
    if(i<a.length)out.push({t:'ok',typed:a.slice(i),right:a.slice(i)});
    const total=e.words(right).length,missed=h.reduce((s,k)=>s+k.ins.length,0);
    return {parts:out,ok:h.length===0,total,right:Math.max(0,total-missed),extra:h.reduce((s,k)=>s+(k.ins.length?0:k.del.length),0)};
  }

  /* ---------- saved record (S.dictee) ---------- */
  /* {done:{sentence id: time of the last right answer}, n: sentences tried, ok: right, replays, series, last: time}.
     An old saved state has no S.dictee: it starts empty. Entries older than 30 days are dropped. */
  function record(S,now){
    const r=S.dictee&&typeof S.dictee==='object'?S.dictee:(S.dictee={});
    if(!r.done||typeof r.done!=='object')r.done={};
    for(const k of ['n','ok','replays','series'])if(!Number.isFinite(r[k]))r[k]=0;
    for(const k of Object.keys(r.done))if(!(now-r.done[k]<30*DAY))delete r.done[k];
    return r;
  }

  const api={sentences,pick,diff,record,KEEP_DAYS};
  root.TEF_DICTEE=api;
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
  if(typeof document==='undefined')return;

  /* ---------- the drill (page only) ---------- */
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const app=()=>root.TEF_APP,esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ACCENTS=['é','è','ê','à','â','ù','û','ç','ô','î','ï','ë','œ','’'];
  const NO_VOICE='Aucune voix française n’est disponible sur cet appareil : la dictée ne peut pas être lue. Installe une voix française dans les réglages de synthèse vocale du téléphone ou de l’ordinateur, puis reviens ici.';
  let R=null;

  const frVoices=()=>('speechSynthesis' in root)?speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang)):[];
  /* 'yes' a French voice is listed, 'no' voices are listed and none is French (or no speech at all),
     'unknown' the browser lists nothing yet (some phones never do, and still speak). */
  function voiceState(){
    if(!('speechSynthesis' in root)||typeof root.SpeechSynthesisUtterance!=='function')return 'no';
    const all=speechSynthesis.getVoices();
    return all.length?(frVoices().length?'yes':'no'):'unknown';
  }
  function speak(text,cb){
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text),fr=frVoices();
    fr.sort((a,b)=>(/fr-FR/i.test(b.lang)?1:0)-(/fr-FR/i.test(a.lang)?1:0));
    u.lang='fr-FR';if(fr[0])u.voice=fr[0];u.rate=.98;
    let started=false,ended=false;const end=ok=>{if(ended)return;ended=true;clearTimeout(guard);cb(ok)};
    u.onstart=()=>{started=true};u.onend=()=>end(true);
    u.onerror=e=>end(started||e.error==='interrupted'||e.error==='canceled');
    /* Nothing started after 4 s and no French voice was ever listed: treat it as silent. */
    const guard=setTimeout(()=>{if(!started&&!speechSynthesis.speaking&&voiceState()!=='yes')end(false)},4000);
    speechSynthesis.speak(u);
  }

  function shell(){
    let o=$('#dicteeRunner');
    if(!o){o=document.createElement('div');o.id='dicteeRunner';o.className='exam-runner';document.body.appendChild(o)}
    o.hidden=false;document.body.classList.add('exam-open');
    queueMicrotask(()=>{if(!o.querySelector('.city-bg')&&root.TEF_CITY)o.appendChild(root.TEF_CITY())});
    return o;
  }
  function close(){
    const o=$('#dicteeRunner');if(o){o.hidden=true;o.innerHTML=''}
    document.body.classList.remove('exam-open');if('speechSynthesis' in root)speechSynthesis.cancel();R=null;
    root.TEF_EXAM?.refresh?.();
  }
  const head=sub=>`<div class="runner-head"><div><div class="kicker">Entraînement</div><strong>Dictée flash</strong><div class="muted">${sub}</div></div><div class="runner-right"><button class="close" id="dQuit" title="Quitter" aria-label="Quitter">×</button></div></div>`;
  const page=(sub,body)=>{const o=shell();o.innerHTML=`<div class="runner">${head(sub)}<div class="runner-body dictee">${body}</div></div>`;$('#dQuit').onclick=close;return o};

  function level(){
    const S=app().S,pl=S.practiceLevel;
    if(LEVELS.includes(pl))return pl;
    const est=root.TEF_EXAM?.compEstimate?.('listening')?.level;
    return LEVELS.includes(est)?est:'B1';
  }
  function start(){
    const S=app().S,rec=record(S,Date.now());
    if(voiceState()==='no'){page('5 phrases',`<div class="card"><h2>Pas de voix française</h2><p class="feedback">⚠️ ${NO_VOICE}</p><button class="btn" id="dBack">Retour</button></div>`);$('#dBack').onclick=close;return}
    const pool=sentences(app().D.listening),list=pick(pool,{level:level(),done:rec.done,n:5});
    if(!list.length){page('5 phrases',`<div class="card"><h2>Tout est fait pour cette semaine</h2><p>Tu as réussi toutes les phrases disponibles ces sept derniers jours. Reviens demain : elles reviennent une à une.</p><button class="btn" id="dBack">Retour</button></div>`);$('#dBack').onclick=close;return}
    R={list,i:0,results:[],plays:0,began:Date.now()};
    listen();
  }
  function listen(){
    const s=R.list[R.i];R.plays=0;
    page(`Phrase ${R.i+1}/${R.list.length} • niveau ${esc(s.level||'—')}`,
      `<div class="audio-box"><button class="btn" id="dPlay">▶ Écouter</button><button class="btn ghost" id="dReplay" hidden>↻ Réécouter (une fois)</button><span class="muted" id="dState">Une seule écoute, puis écris la phrase.</span></div>
       <label class="dictee-label" for="dInput">Écris ce que tu as entendu</label>
       <textarea class="writing-area dictee-input" id="dInput" rows="3" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" disabled></textarea>
       <div class="accent-bar" aria-label="Accents">${ACCENTS.map(c=>`<button type="button" class="accent-key">${c}</button>`).join('')}</div>
       <div class="runner-nav"><span class="muted">Majuscules, virgules et point final ne comptent pas. Les accents comptent.</span><button class="btn" id="dCheck" disabled>Vérifier</button></div>
       <div class="dots">${R.list.map((_,k)=>`<i class="${k===R.i?'cur':''} ${k<R.i?'done':''}"></i>`).join('')}</div>`);
    const inp=$('#dInput'),st=$('#dState');
    const play=()=>{
      R.plays++;$('#dPlay').disabled=true;$('#dReplay').disabled=true;st.textContent='🔊 Lecture…';
      speak(s.text,ok=>{
        if(!R||!$('#dState'))return;
        if(!ok){page('5 phrases',`<div class="card"><h2>Pas de voix française</h2><p class="feedback">⚠️ ${NO_VOICE}</p><button class="btn" id="dBack">Retour</button></div>`);$('#dBack').onclick=close;return}
        st.textContent=R.plays>1?'Réécoute utilisée. À toi d’écrire.':'À toi d’écrire.';
        $('#dPlay').textContent='✓ Écouté';$('#dReplay').hidden=R.plays>1;$('#dReplay').disabled=false;
        inp.disabled=false;$('#dCheck').disabled=false;inp.focus();
      });
    };
    $('#dPlay').onclick=()=>{if(!R.plays)play()};
    $('#dReplay').onclick=()=>{if(R.plays===1)play()};
    $$('.accent-key').forEach(k=>k.onmousedown=e=>{e.preventDefault();if(inp.disabled)return;const a=inp.selectionStart??inp.value.length,b=inp.selectionEnd??a;inp.value=inp.value.slice(0,a)+k.textContent+inp.value.slice(b);inp.selectionStart=inp.selectionEnd=a+k.textContent.length;inp.focus()});
    inp.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#dCheck').click()}};
    $('#dCheck').onclick=()=>{if(!inp.value.trim()){st.textContent='Écris d’abord la phrase.';inp.focus();return}check(inp.value)};
  }
  const MARK={ok:'',wrong:'dx-wrong',missing:'dx-missing',extra:'dx-extra'};
  function diffHTML(d){
    return d.parts.map(p=>{
      if(p.t==='ok')return p.typed.map(esc).join(' ');
      const del=p.typed.length?`<del class="dx-del">${p.typed.map(esc).join(' ')}</del>`:'',ins=p.right.length?`<ins class="dx-ins">${p.right.map(esc).join(' ')}</ins>`:'';
      return `<span class="dx ${MARK[p.t]}">${del}${del&&ins?' ':''}${ins}</span>`;
    }).join(' ');
  }
  function check(typed){
    if('speechSynthesis' in root)speechSynthesis.cancel();
    const s=R.list[R.i],d=diff(typed,s.text),S=app().S,now=Date.now(),rec=record(S,now),replay=R.plays>1;
    rec.n++;if(d.ok){rec.ok++;rec.done[s.id]=now}if(replay)rec.replays++;rec.last=now;app().save();
    R.results.push({ok:d.ok,right:d.right,total:d.total,replay});
    const count=k=>d.parts.filter(p=>p.t===k).reduce((n,p)=>n+(k==='extra'?p.typed.length:p.right.length),0);
    const bits=[[count('wrong'),'mot faux','mots faux'],[count('missing'),'mot oublié','mots oubliés'],[count('extra'),'mot en trop','mots en trop']].filter(b=>b[0]).map(b=>`${b[0]} ${b[0]>1?b[2]:b[1]}`);
    const last=R.i>=R.list.length-1;
    page(`Phrase ${R.i+1}/${R.list.length} • niveau ${esc(s.level||'—')}`,
      `<div class="card dictee-result ${d.ok?'good':'bad'}"><div class="kicker">${d.ok?'✓ Sans faute':`${d.right}/${d.total} mots justes${bits.length?' • '+bits.join(' • '):''}`}${replay?' • réécoute utilisée':''}</div>
        ${d.ok?'':`<p class="dictee-diff" id="dDiff" lang="fr">${diffHTML(d)}</p><p class="dictee-legend"><span class="dx dx-wrong"><del class="dx-del">faux</del> <ins class="dx-ins">juste</ins></span><span class="dx dx-missing"><ins class="dx-ins">oublié</ins></span><span class="dx dx-extra"><del class="dx-del">en trop</del></span></p>`}
        <div class="dictee-label">La phrase</div><div class="doc-box" id="dRight" lang="fr">${esc(s.text)}</div>
        ${d.ok?'':`<div class="dictee-label">Ce que tu as écrit</div><p class="muted dictee-typed">${esc(typed.trim())}</p>`}
        <div class="button-row"><button class="btn ghost" id="dHear">🔊 Réentendre</button></div></div>
       <div class="runner-nav"><span></span><button class="btn" id="dNext">${last?'Voir le résultat':'Phrase suivante ›'}</button></div>
       <div class="dots">${R.list.map((_,k)=>`<i class="${k===R.i?'cur':''} ${k<=R.i?'done':''}"></i>`).join('')}</div>`);
    $('#dHear').onclick=()=>speak(s.text,()=>{});
    $('#dNext').onclick=()=>{if(last)finish();else{R.i++;listen()}};
    $('#dNext').focus();
  }
  function finish(){
    const S=app().S,rec=record(S,Date.now()),ok=R.results.filter(r=>r.ok).length,n=R.results.length;
    const words=R.results.reduce((a,r)=>a+r.right,0),total=R.results.reduce((a,r)=>a+r.total,0),replays=R.results.filter(r=>r.replay).length;
    rec.series++;app().addMin?.(Math.max(2,Math.min(5,Math.round((Date.now()-R.began)/60000))));app().save();app().today?.();
    page(`${n} phrases`,
      `<div class="card result-card"><h2>Série terminée</h2><div class="big" id="dScore">${ok}/${n}</div><p>${ok===n?'Toutes les phrases sans faute.':`${ok} phrase${ok>1?'s':''} sans faute sur ${n}.`} ${words}/${total} mots justes${replays?` • ${replays} réécoute${replays>1?'s':''}`:''}.</p>
        <p class="muted">Depuis le début : ${rec.ok}/${rec.n} phrases sans faute. Une phrase réussie ne revient pas avant ${KEEP_DAYS} jours. La dictée ne change pas ton niveau estimé.</p>
        <div class="button-row"><button class="btn" id="dAgain">Encore 5 phrases</button><button class="btn ghost" id="dDone">Terminer</button></div></div>`);
    $('#dAgain').onclick=start;$('#dDone').onclick=close;
  }
  api.start=start;
})(typeof window!=='undefined'?window:globalThis);
