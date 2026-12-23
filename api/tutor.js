import {json,body,verifyUser,aiResponse,outputText,qaText,cors,fail} from "./_lib.js";
import {consumeQuota} from "./_quota.js";
import {LIMITS,limitText,limitJSON} from "./_limits.js";
const RULES=`You are the personal TEF IRN B2 coach for one adult learner. Be concise, practical and encouraging without empty praise. Exercises should usually be in French; explanations may be in English when that helps. Use the learner profile and error log provided. Correct recurring mistakes precisely and force reuse. Never pretend a practice estimate is an official TEF score. For exam simulations, do not help until the task is complete. Prefer reproducible B2 French over C1/C2 sophistication.`;
export default async function handler(req,res){cors(req,res);if(req.method==="OPTIONS")return res.status(204).end();if(req.method!=="POST")return json(res,405,{error:"POST only"});try{
 const user=await verifyUser(req), b=await body(req);
 const message=limitText(b.message,LIMITS.message,"message");
 const context={profile:limitJSON(b.profile||{},LIMITS.profile,"profil"),errors:limitJSON((b.errors||[]).slice(0,30),LIMITS.errors,"erreurs"),vocab:limitJSON((b.vocab||[]).slice(0,80),LIMITS.vocab,"vocabulaire"),state:limitJSON(b.state||{},LIMITS.state,"état")};
 await consumeQuota(user,"tutor");
 const j=await aiResponse({user,instructions:RULES,input:`Learner context:\n${JSON.stringify(context)}\n\nLearner message:\n${message}`});
 const draft=outputText(j);
 const reply=await qaText({user,text:draft,purpose:"Personal TEF B2 tutoring"});
 json(res,200,{reply});
}catch(e){fail(res,e,"tutor")}}
