import {json,body,verifyUser,aiResponse,outputText,parseJSON,qaJSON,safetyId,cors,fail} from "./_lib.js";
import {consumeQuota} from "./_quota.js";
import {LIMITS,limitText,limitJSON} from "./_limits.js";
export default async function handler(req,res){cors(req,res);if(req.method==="OPTIONS")return res.status(204).end();if(req.method!=="POST")return json(res,405,{error:"POST only"});try{
 const user=await verifyUser(req), b=await body(req);if(!b.audio) return json(res,400,{error:"audio required"});
 const audio=limitText(b.audio,LIMITS.audio,"enregistrement"),prompt=limitText(b.prompt,LIMITS.task,"consigne"),errors=limitJSON((b.errors||[]).slice(0,25),LIMITS.errors,"erreurs");
 const m=audio.match(/^data:([^;]+);base64,(.+)$/);if(!m)return json(res,400,{error:"invalid audio"});
 await consumeQuota(user,"oral");
 const bytes=Buffer.from(m[2],"base64");const fd=new FormData();fd.append("model",process.env.OPENAI_TRANSCRIBE_MODEL||"gpt-transcribe");fd.append("language","fr");fd.append("file",new Blob([bytes],{type:m[1]}),"oral.webm");
 const tr=await fetch("https://api.openai.com/v1/audio/transcriptions",{method:"POST",headers:{Authorization:"Bearer "+process.env.OPENAI_API_KEY,"OpenAI-Safety-Identifier":safetyId(user)},body:fd});const tj=await tr.json();if(!tr.ok)throw Object.assign(new Error(tj?.error?.message||"Transcription failed"),{status:tr.status});
 const transcript=tj.text||"";
 const instructions=`Assess a TEF IRN B2 oral performance from a transcript. Return ONLY valid JSON with keys estimated_cefr, b2_sufficient, task_fulfilment, fluency, interaction, grammar, vocabulary, coherence, argumentation, recurring_errors (array of {original,correction,rule,category}), b2_alternatives (array max 5), key_learnings (array max 5). Account for the fact that pronunciation cannot be perfectly judged from transcript alone.`;
 const j=await aiResponse({user,json:true,instructions,input:`Task: ${prompt}\nTranscript:\n${transcript}\nKnown errors:\n${JSON.stringify(errors)}`});
 const raw=outputText(j), parsed=parseJSON(raw);
 const checked=parsed?await qaJSON({user,payload:parsed,purpose:"TEF IRN oral assessment from transcript"}):null;
 json(res,200,{transcript,assessment:checked||{raw}});
}catch(e){fail(res,e,"analyze-speech")}}
