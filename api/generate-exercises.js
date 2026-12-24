/* Generate fresh grammar exercises for one topic with Claude, then have a second pass verify every answer key.
   Only structurally valid, verified exercises are returned. POST {topic:{id,title,short,rule[],examples[],mistakes[]}, n, level, avoid[]}
   Mix mode (build 36): POST {mix:true, topics:[{id,title,short,rule[],mistakes[]}, …2–8], n, avoid[]} → exercises that mix the
   subjects, at least half testing two of them at once; each exercise carries "topics": [ids, main one first].
   Variety (build 37): optional "focus" (one line of the subject's fiche to lean on) and "theme" (an everyday context).
   Variety (build 42): optional "overused" (answers and words the learner's bank already has too often). Every batch must use
   several sentence shapes (dialogue, context + sentence, « which sentence is correct? »…), at most 2 exercises may share an
   answer, and exercises too close in meaning to the avoid list or to each other are dropped (word overlap, not only exact text). */
import {json,body,verifyUser,aiResponse,outputText,parseJSON,cors,fail} from "./_lib.js";
import {consumeQuota} from "./_quota.js";
import {LIMITS,limitText} from "./_limits.js";

const TYPES=["mcq","fill","fix","transform","order"];
const STOP=new Set("le la les l un une des de du d à au aux et en est a ce cette ces il elle ils elles on je j tu nous vous qu que qui ne pas n se s y pour par sur dans avec son sa ses mon ma mes ton ta tes notre nos votre vos leur leurs très plus".split(" "));
/* Content words of a sentence, to spot two exercises that say nearly the same thing with a word or two changed. */
const words=s=>new Set((String(s||"").toLocaleLowerCase("fr").match(/[a-zàâçéèêëîïôûùüÿœæ]+/g)||[]).filter(w=>w.length>2&&!STOP.has(w)));
const close=(a,b)=>{if(a.size<3||b.size<3)return false;let n=0;for(const w of a)if(b.has(w))n++;return n/(a.size+b.size-n)>=.5};
/* The expected short answer (gap or right choice), elision folded (d’ = de), or "" for sentence answers. */
const answerKey=x=>{const a=x.type==="mcq"?x.choices?.[x.answer]:x.type==="fill"?x.answers?.[0]:"";const k=String(a||"").toLocaleLowerCase("fr").replace(/[’']$/,"e").replace(/\s+/g," ").trim();return k&&k.split(" ").length<=3?k:""};
/* The sentence an exercise is known by: its prompt, or for « Quelle phrase est correcte ? » (no gap) its right choice. */
const textOf=x=>x.type==="mcq"&&!/_{3,}/.test(x.prompt||"")?x.choices?.[x.answer]:x.prompt||x.answers?.[0]||(x.words||[]).join(" ");
const norm=s=>String(s||"").replace(/[  ]/g," ").replace(/['`ʼ]/g,"’").replace(/\s+/g," ").trim().replace(/\s*[.!?…]+$/,"").toLocaleLowerCase("fr");
const fixApos=v=>typeof v==="string"?v.replace(/(\w)'(\w)/g,"$1’$2").replace(/'/g,"’"):Array.isArray(v)?v.map(fixApos):v&&typeof v==="object"?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fixApos(x)])):v;

function valid(x){
  if(!x||!TYPES.includes(x.type)||typeof x.prompt!=="string"&&x.type!=="order")return false;
  if(x.type==="mcq"){
    if(!Array.isArray(x.choices)||x.choices.length<3||x.choices.length>4)return false;
    if(new Set(x.choices.map(norm)).size!==x.choices.length)return false;
    return Number.isInteger(x.answer)&&x.answer>=0&&x.answer<x.choices.length;
  }
  if(!Array.isArray(x.answers)||!x.answers.length||!x.answers.every(a=>typeof a==="string"&&a.trim()))return false;
  if(x.type==="fill")return (x.prompt.match(/_{3,}/g)||[]).length===1;
  if(x.type==="fix")return x.answers.every(a=>norm(a)!==norm(x.prompt));
  if(x.type==="transform")return typeof x.instruction==="string"&&x.instruction.trim().length>0;
  if(x.type==="order"){
    if(!Array.isArray(x.words)||x.words.length<4||x.words.length>9)return false;
    const sorted=a=>a.map(w=>norm(w)).sort().join("|");
    if(x.words.some(w=>typeof w!=="string"||/[,\s]/.test(w.trim())))return false;
    return x.answers.every(a=>sorted(norm(a).replace(/,/g," ").split(" ").filter(Boolean))===sorted(x.words));
  }
  return false;
}

const SPEC=`Exercise formats (JSON objects):
- {"type":"mcq","lvl":1|2|3,"prompt":"Sentence with ___ .","choices":["a","b","c"],"answer":<index>,"explain":"why"} — 3–4 unique choices, exactly one correct.
- {"type":"fill","lvl":..,"prompt":"Sentence with exactly one ___ gap.","answers":["every correct variant"],"hint":"e.g. venir, futur simple","explain":"why"} — the learner types only the gap; the hint is shown in brackets right after the gap, so use it to name the base word and form whenever another word could fit, and do not also write it in the prompt.
- {"type":"fix","lvl":..,"prompt":"Sentence with exactly ONE typical learner error on this topic.","answers":["Full corrected sentence."],"explain":"what was wrong"}
- {"type":"transform","lvl":..,"instruction":"Consigne en français (vous)","prompt":"Source sentence.","answers":["Target sentence."],"explain":"why"}
- {"type":"order","lvl":..,"words":["shuffled","tokens"],"answers":["The sentence."],"explain":"why"} — tokens = the answer split on spaces, final punctuation removed; 4–9 tokens; no commas or question marks.
Rules: unambiguous (if another tense/form could fit, add a hint or constrain the instruction; list ALL correct variants);
the answer must be decided by the topic's rule; natural, impeccable French; adult everyday life in France (administration,
logement, travail, santé, transports, école, banque, loisirs, médias, environnement, citoyenneté); vary subjects and contexts;
typographic apostrophe ’; explanations in French, one short sentence.
Variety inside a set (the learner already finds the questions too alike):
- vary the SHAPE: some plain sentences, at least 2 with a short context (a mini-dialogue on one line « — Question ? — Réponse avec ___. », or a context sentence followed by the test sentence), at least 1 mcq whose prompt is « Quelle phrase est correcte ? » and whose choices are 3 complete sentences (only one correct), and a mix of affirmative, negative and question forms;
- vary the LENGTH (from 5 to about 20 words) and the people (je, tu, nous, vous, named people, institutions);
- at most 2 exercises may have the same expected answer (the same word in the gap or the same right choice), and each trigger word of the rule (e.g. beaucoup, peu, la plupart) may appear in at most 2 exercises;
- never write a sentence that only swaps a noun or a name in a sentence of the avoid list: change the situation and the structure.`;

export default async function handler(req,res){cors(req,res);if(req.method==="OPTIONS")return res.status(204).end();if(req.method!=="POST")return json(res,405,{error:"POST only"});try{
  const user=await verifyUser(req),b=await body(req);
  const mixList=Array.isArray(b.topics)?b.topics.filter(x=>x&&typeof x.id==="string"&&x.title).slice(0,8):[];
  const mix=!!b.mix&&mixList.length>=2,t=mix?mixList[0]:(b.topic||{}),ids=new Set(mixList.map(x=>x.id));
  if(!t.title)return json(res,400,{error:"topic missing"});
  const n=Math.max(4,Math.min(12,parseInt(b.n,10)||10));
  const level=[1,2,3].includes(b.level)?`all at level ${b.level}`:"mixed levels (about 40% level 1, 40% level 2, 20% level 3)";
  const topicText=mix
    ?`Subjects (use these ids):\n${mixList.map(x=>`[${x.id}] ${x.title} — ${x.short||""}\n  Rule: ${(x.rule||[]).slice(0,6).join(" / ")}\n  Typical mistakes: ${(x.mistakes||[]).slice(0,2).join(" / ")}`).join("\n")}`
    :`Topic: ${t.title} — ${t.short||""}\nRule:\n${(t.rule||[]).slice(0,14).map(r=>"- "+r).join("\n")}\nTypical mistakes:\n${(t.mistakes||[]).slice(0,4).map(m=>"- "+m).join("\n")}`;
  limitText(topicText,LIMITS.topic,"sujet");
  const avoid=(b.avoid||[]).slice(0,120).map(s=>String(s).slice(0,160));
  const clean=(v,max)=>String(v||"").replace(/[\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
  const focus=mix?"":clean(b.focus,300),theme=clean(b.theme,80);
  const overused=(Array.isArray(b.overused)?b.overused:[]).slice(0,20).map(v=>clean(v,40)).filter(Boolean);
  const steer=`${overused.length?`\nThe learner's bank already has too many exercises built on these answers or words — use them at most once in this set, and test the other points of the rule: ${overused.join(", ")}.`:""}${focus?`\nThis time give priority to this point of the rule (about 6 of the ${n} exercises; the others cover the rest of the topic): ${focus}`:""}${theme?`\nSet most sentences in this everyday context: ${theme}.`:""}`;
  const instructions=mix
    ?`You write French grammar exercises for an adult learner preparing the TEF IRN (target B2). ${SPEC}
Write exactly ${n} NEW exercises that MIX the subjects below, ${level}, using at least 4 different types. At least half of them must test TWO different subjects in the same exercise (for example: choose the article AND make the adjective agree; a "fix" sentence with one error from each of two subjects — here a "fix" sentence may contain one or two errors; a gap whose answer depends on two rules). Spread the set over all the subjects.
Add to every exercise "topics": [the ids of the subjects it tests, the main one first], using only the ids given.${steer}
Do not reuse any sentence from the avoid list. Return ONLY JSON: {"exercises":[...]}`
    :`You write French grammar exercises for an adult learner preparing the TEF IRN (target B2). ${SPEC}
Write exactly ${n} NEW exercises on the topic below, ${level}, using at least 4 different types. Level 1 = basic application, 2 = intermediate with a typical trap, 3 = B2 nuance.${steer}
Do not reuse any sentence from the avoid list. Return ONLY JSON: {"exercises":[...]}`;
  const quota=await consumeQuota(user,"exercises");
  const topicsOf=x=>[...new Set((Array.isArray(x?.topics)?x.topics:[]).filter(id=>ids.has(id)))];
  const draft=parseJSON(outputText(await aiResponse({user,json:true,instructions,input:`${topicText}\n\nAvoid these sentences:\n${avoid.join("\n")}`})));
  let items=(draft?.exercises||[]).map(x=>mix?{...fixApos({...x,topics:undefined}),topics:topicsOf(x)}:fixApos(x)).filter(x=>valid(x)&&(!mix||x.topics.length));
  if(!items.length)return json(res,502,{error:"Aucun exercice valide généré. Réessaie."});
  // Second pass: an independent strict check of every answer key.
  const verifyInstr=`You are a strict French teacher checking exercises before a learner sees them. For EACH exercise decide:
"ok" if the marked answer is correct, no other choice/answer is also correct (or all correct variants are listed), the French is natural and it tests the topic${mix?" (or the subjects listed in its \"topics\")":""};
"fix" if a small correction makes it right (return the corrected exercise in the same format${mix?", keeping its \"topics\"":""});
"drop" otherwise. ${SPEC}${mix?"\nIn this set a \"fix\" sentence may contain one or two errors from different subjects; its answer is the fully corrected sentence.":""}
Return ONLY JSON: {"results":[{"index":0,"verdict":"ok|fix|drop","exercise":{...only when fix...}}]}`;
  const check=parseJSON(outputText(await aiResponse({user,json:true,instructions:verifyInstr,input:`${topicText}\n\nExercises:\n${JSON.stringify(items)}`})));
  const results=Array.isArray(check?.results)?check.results:null;
  if(!results)return json(res,502,{error:"Vérification indisponible. Réessaie."});
  const verified=[];
  for(const r of results){
    const i=Number(r?.index);if(!Number.isInteger(i)||!items[i])continue;
    if(r.verdict==="ok")verified.push(items[i]);
    else if(r.verdict==="fix"){const f=fixApos(r.exercise);if(valid(f))verified.push({...f,lvl:f.lvl||items[i].lvl,...(mix?{topics:topicsOf(r.exercise).length?topicsOf(r.exercise):items[i].topics}:{})})}
  }
  const avoidN=new Set(avoid.map(norm));
  /* Drop near-duplicates: too close to a sentence the learner already has, to one kept just before, or a third exercise with
     the same short answer. */
  const avoidW=avoid.map(words),kept=[],keptW=[],perAnswer=new Map();
  for(const x of verified){
    const text=textOf(x);
    if(avoidN.has(norm(text)))continue;
    const w=words(text);if(avoidW.some(a=>close(w,a))||keptW.some(a=>close(w,a)))continue;
    const k=answerKey(x);if(k&&(perAnswer.get(k)||0)>=2)continue;
    if(k)perAnswer.set(k,(perAnswer.get(k)||0)+1);
    kept.push(x);keptW.push(w);
  }
  const out=kept.map(x=>({...x,lvl:[1,2,3].includes(x.lvl)?x.lvl:2,ai:true}));
  json(res,200,{exercises:out,dropped:items.length-out.length,tier:quota.tier});
}catch(e){fail(res,e,"generate-exercises")}}
export const _variety={words,close,answerKey,textOf}; // for tests
