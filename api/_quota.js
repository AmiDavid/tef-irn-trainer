/* Who may use the paid AI routes, and how much each month (build 50).
   Three tiers:
   - owner: an account listed in ALLOWED_EMAILS. No quota, exactly as before.
   - free:  any other signed-in account, only when OPEN_ACCESS=true. A small monthly allowance.
   - paid:  isPaid(user). No payment exists yet, so nobody is paid; the caps are ready for the paywall.
   Fail closed: with an empty ALLOWED_EMAILS and OPEN_ACCESS off, every account is refused.
   Usage is counted in public.tef_ai_usage through two database functions (supabase/migrations/002_tef_ai_usage.sql),
   called with the learner's own session, so the server holds no key that can write to the shared database.
   If the counter cannot be reached, a free or paid account is refused: never an uncounted paid call. Tune the numbers here. */
export const CAPS={
  free:{total:5,kinds:{voice:0}},          // 5 AI calls a month in all; the live voice examiner is not part of the free allowance
  paid:{kinds:{writing:30,oral:15,notes:10,tutor:150,exercises:60,voice:20,translate:1000}} // per month; voice in minutes
};
export const VOICE_SESSION_MINUTES=10;     // one live voice session: counted in full when its token is issued
const LABELS={writing:"corrections d’écrits",oral:"analyses d’oral",notes:"photos de cahier",tutor:"messages au tuteur",exercises:"séries d’exercices IA",voice:"minutes de conversation vocale",translate:"traductions"};
const fail=(status,message,extra)=>Object.assign(new Error(message),{status},extra||{});

export const allowList=(env=process.env)=>String(env.ALLOWED_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
export const openAccess=(env=process.env)=>String(env.OPEN_ACCESS||"").trim().toLowerCase()==="true";
/* "owner" or "member" (free or paid, decided in consumeQuota); throws 403 for everyone else. */
export function accessTier(email,env=process.env){
  const list=allowList(env),mail=String(email||"").trim().toLowerCase();
  if(mail&&list.includes(mail))return "owner";
  if(openAccess(env))return "member";
  if(!list.length)throw fail(403,"Accès à l’IA fermé : aucun compte n’est autorisé sur ce serveur.");
  throw fail(403,"Accès réservé : ce compte n’est pas autorisé à utiliser l’IA.");
}
/* The paywall's seam: checkout (T-I43) will make this true for a paying learner. */
export function isPaid(_user){return false}
export const tierOf=user=>user?.tier==="owner"?"owner":isPaid(user)?"paid":"free";
/* [cap for this kind, cap for all kinds together]; null = no cap of that sort. An unknown kind is refused for a paid account. */
export function capsFor(tier,kind){
  const c=CAPS[tier]||CAPS.free,has=Object.prototype.hasOwnProperty.call(c.kinds||{},kind);
  return [has?c.kinds[kind]:tier==="paid"?0:null,c.total??null];
}

/* The counter. Default: the two database functions, called as the learner. Tests swap it for a fake. */
async function rpc(user,fn,args){
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY,auth=user?._auth;
  if(!url||!key||!auth)throw new Error("counter not configured");
  const r=await fetch(url+"/rest/v1/rpc/"+fn,{method:"POST",headers:{apikey:key,Authorization:auth,"Content-Type":"application/json"},body:JSON.stringify(args)});
  if(!r.ok)throw new Error("counter "+r.status);
  return r.json();
}
const dbStore={
  consume:(user,{kind,amount,cap,total})=>rpc(user,"tef_ai_consume",{p_kind:kind,p_amount:amount,p_cap:cap,p_total_cap:total}),
  tokens:(user,{kind,input,output})=>rpc(user,"tef_ai_add_tokens",{p_kind:kind,p_in:input,p_out:output})
};
let store=dbStore;
export function _setStore(s){store=s||dbStore} // for tests

/* Call after the request is validated and before the first paid call. Owner: no count. Free or paid: one atomic
   check-and-count. Throws 402 payment_required (free allowance used up) or 429 quota_reached (a paid cap). */
export async function consumeQuota(user,kind,amount=1){
  const tier=tierOf(user);
  if(tier==="owner")return {tier};
  const [cap,total]=capsFor(tier,kind);
  let r;
  try{r=await store.consume(user,{kind,amount,cap,total})}
  catch(e){console.error("quota","consume",kind,e?.message||e);throw fail(503,"Compteur d’utilisation indisponible. Réessaie dans un moment.")}
  if(!r||r.ok!==true){
    if(tier==="free")throw fail(402,cap===0
      ?"Cette fonction ne fait pas partie de l’essai gratuit de l’IA."
      :`Tu as utilisé tes ${total} essais gratuits de l’IA pour ce mois-ci.`,{code:"payment_required",kind});
    throw fail(429,`Tu as atteint la limite du mois : ${cap} ${LABELS[kind]||kind}.`,{code:"quota_reached",kind});
  }
  Object.defineProperty(user,"quota",{value:{kind,tier},enumerable:false,configurable:true});
  return {tier,used:r.used,left:cap==null?(total==null?null:Math.max(0,total-(r.total??0))):Math.max(0,cap-(r.used??0))};
}
/* Token sums for the month, to know the real cost per learner. Best effort: never fails a request. */
export async function addTokens(user,usage){
  if(!user?.quota||!usage)return;
  const input=Math.max(0,Math.round(Number(usage.input)||0)),output=Math.max(0,Math.round(Number(usage.output)||0));
  if(!input&&!output)return;
  try{await store.tokens(user,{kind:user.quota.kind,input,output})}catch(e){console.error("quota","tokens",e?.message||e)}
}
/* What a route answers on an error: the message, plus the code the app uses to show the right card. */
export const errorBody=e=>({error:e?.message||"Erreur",...(e?.code?{code:e.code,kind:e.kind}:{})});
