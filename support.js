/* Support (build 52): the contact address and the error reports that reach the publisher.
   - CONTACT is the one place the support address lives. Empty = every « Contact » link stays hidden.
     It must be a support mailbox of the product, never a personal address (this repo is public).
   - A report on a question (« Signaler une erreur ») always stays in the learner's own saved state (S.flags, topic.js).
     For a signed-in learner it is also inserted into the table tef_flags (supabase/migrations/002_tef_flags.sql):
     insert-own only, learners cannot read the table. Signed out, guest or offline: nothing is sent and nothing breaks.
   Loads in the browser (window.TEF_SUPPORT) and in Node (tests/support.test.cjs). */
(function(root){
'use strict';
const CONTACT='';
const clip=(s,n)=>String(s==null?'':s).replace(/\s+/g,' ').trim().slice(0,n);
const validContact=a=>/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(String(a||''));
/* mailto: link, or '' while no address is set. */
function contactHref(subject,addr){const a=addr===undefined?CONTACT:addr;if(!validContact(a))return '';return 'mailto:'+a+(subject?'?subject='+encodeURIComponent(subject):'')}
/* One row for tef_flags: the question's own text key, its lesson, the learner's short note, the build. Nothing about the learner. */
function row(f,build,note){f=f||{};return {question_id:clip(f.sig,300),lesson:clip(f.tid,40),qtype:clip(f.type,20),ai:!!f.ai,note:clip(note,500),build:Number(build)||0}}
/* conn is TEF_CONNECTED ({session, supabase, guest}). Resolves, never throws. */
async function send(conn,r){
  if(!conn||!conn.session||!conn.session.user||!conn.supabase||conn.guest)return {sent:false,why:'local'};
  if(!r||!r.question_id)return {sent:false,why:'empty'};
  try{const res=await conn.supabase.from('tef_flags').insert({...r,user_id:conn.session.user.id});return res&&res.error?{sent:false,why:'refused'}:{sent:true}}
  catch(e){return {sent:false,why:'offline'}}
}
/* Fills every [data-contact] link of the page, and shows it, once an address is set. */
function wire(doc){if(!doc||!doc.querySelectorAll)return;const h=contactHref('Pasko');doc.querySelectorAll('[data-contact]').forEach(a=>{if(h){a.href=h;a.hidden=false}else a.hidden=true})}
const api={CONTACT,validContact,contactHref,row,send,wire};
root.TEF_SUPPORT=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>wire(document));else wire(document)}
})(typeof window!=='undefined'?window:globalThis);
