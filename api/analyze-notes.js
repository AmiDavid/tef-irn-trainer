import {json,body,verifyUser,aiResponse,outputText,parseJSON,qaJSON,cors,fail} from "./_lib.js";
import {consumeQuota} from "./_quota.js";
import {LIMITS,limitText,limitJSON} from "./_limits.js";
export default async function handler(req,res){cors(req,res);if(req.method==="OPTIONS")return res.status(204).end();if(req.method!=="POST")return json(res,405,{error:"POST only"});try{
 const user=await verifyUser(req), b=await body(req);
 const instructions=`Analyze a photographed French-class notebook page. Return ONLY valid JSON with: transcription, uncertain_segments (array), corrections (array of {original,correction,explanation,category}), vocabulary (array of {french,meaning_en,example}), grammar_concepts (array of {name,explanation}), useful_expressions (array), summary. Preserve the student's intended French when correcting handwriting; flag uncertain reading instead of inventing text. Focus on B1-B2/TEF relevance.`;
 const text=limitText(b.text,LIMITS.text,"transcription"),errors=limitJSON((b.errors||[]).slice(0,20),LIMITS.errors,"erreurs"),image=b.image?limitText(b.image,LIMITS.image,"photo"):"";
 await consumeQuota(user,"notes");
 const content=[{type:"input_text",text:`Optional user transcription: ${text||"(none)"}\nKnown errors: ${JSON.stringify(errors)}`}];
 if(image)content.push({type:"input_image",image_url:image});
 const j=await aiResponse({user,json:true,instructions,input:[{role:"user",content}]}), raw=outputText(j), parsed=parseJSON(raw);
 const checked=parsed?await qaJSON({user,payload:parsed,purpose:"French class-note transcription, correction and vocabulary extraction"}):null;
 json(res,200,checked||{raw});
}catch(e){fail(res,e,"analyze-notes")}}
