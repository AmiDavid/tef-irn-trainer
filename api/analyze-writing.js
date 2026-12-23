import {json,body,verifyUser,aiResponse,outputText,parseJSON,qaJSON,cors,fail} from "./_lib.js";
import {consumeQuota} from "./_quota.js";
import {LIMITS,limitText,limitJSON} from "./_limits.js";
export default async function handler(req,res){cors(req,res);if(req.method==="OPTIONS")return res.status(204).end();if(req.method!=="POST")return json(res,405,{error:"POST only"});try{
 const user=await verifyUser(req), b=await body(req);
 const instructions=`Assess French writing for TEF IRN with a B2 target. Return ONLY valid JSON with keys: estimated_cefr, b2_sufficient (boolean), task_fulfilment, organisation, grammar, vocabulary, spelling, register, major_errors (array of {original,correction,rule,category}), corrected_version, b2_model, key_learnings (array max 5). Be strict but useful. The B2 model must remain realistically reproducible, not C1/C2.`;
 const text=limitText(b.text,LIMITS.text,"texte"),task=limitText(b.task,LIMITS.task,"consigne"),constraints=limitJSON(b.constraints||{},LIMITS.constraints,"contraintes"),errors=limitJSON((b.errors||[]).slice(0,25),LIMITS.errors,"erreurs");
 await consumeQuota(user,"writing");
 const input=`Task: ${task}\nConstraints: ${JSON.stringify(constraints)}\nLearner text:\n${text}\nKnown recurring errors:\n${JSON.stringify(errors)}`;
 const j=await aiResponse({user,json:true,instructions,input}), raw=outputText(j), parsed=parseJSON(raw);
 const checked=parsed?await qaJSON({user,payload:parsed,purpose:"TEF IRN writing assessment"}):null;
 json(res,200,checked||{raw});
}catch(e){fail(res,e,"analyze-writing")}}
