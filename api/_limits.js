/* Server-side input size limits for every route that sends learner text, images or audio to a paid AI API.
   Generous on purpose: normal use never comes near them. They stop one oversized request from costing dollars.
   Too large → 413, wrong shape (e.g. not a data: URL) → 400. Tune the numbers here. */
export const LIMITS={
  text:20000,        // learner text (writing, notebook transcription), characters; a TEF writing task is ~1,500
  task:4000,         // task, scenario or oral prompt, characters
  message:8000,      // one tutor chat message, characters
  constraints:4000,  // writing constraints, JSON characters
  errors:30000,      // known errors after the route's own slice, JSON characters
  vocab:30000,       // tutor vocab list after slice, JSON characters
  profile:20000,     // tutor learner profile, JSON characters
  state:20000,       // tutor learner state, JSON characters
  topic:40000,       // generate-exercises topic(s), JSON characters
  image:6000000,     // notebook photo as a base64 data URL, characters (~4.4 MB file)
  audio:6000000      // oral recording as a base64 data URL, characters (~4.4 MB, many minutes of webm/opus)
};
const fail=(status,message)=>Object.assign(new Error(message),{status});
const tooBig=(label,max)=>fail(413,`Envoi trop volumineux : « ${label} » dépasse la limite (${max.toLocaleString("fr-FR")} caractères).`);
/* A string field; non-strings are turned into text. Returns the string. */
export function limitText(v,max,label){const s=v==null?"":String(v);if(s.length>max)throw tooBig(label,max);return s}
/* Any JSON value (array, object); measured as JSON text. Returns the value unchanged. */
export function limitJSON(v,max,label){let n=0;try{n=JSON.stringify(v??null).length}catch{throw fail(400,`Champ « ${label} » invalide.`)}if(n>max)throw tooBig(label,max);return v}
