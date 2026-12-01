/* Build 42: the server drops AI exercises too close to ones the learner already has (word overlap), and caps one short answer. */
const test=require("node:test"),assert=require("node:assert").strict;
test("near-duplicate check and answer keys",async()=>{
  const {_variety:v}=await import("../api/generate-exercises.js");
  assert.ok(v.close(v.words("Il y a beaucoup des voitures dans cette rue."),v.words("Il y a beaucoup de voitures dans notre rue.")));
  assert.ok(!v.close(v.words("Il y a beaucoup de voitures dans cette rue."),v.words("Combien d’enfants y a-t-il dans la classe de votre fille ?")));
  assert.equal(v.answerKey({type:"fill",prompt:"Peu ___ eau.",answers:["d’"]}),"de");
  assert.equal(v.answerKey({type:"mcq",prompt:"Trop ___ bruit.",choices:["de","des","du"],answer:0}),"de");
  assert.equal(v.answerKey({type:"fix",prompt:"x",answers:["Une phrase corrigée."]}),"");
  const pick={type:"mcq",prompt:"Quelle phrase est correcte ?",choices:["Il a peu d’amis.","Il a peu des amis.","Il a peu les amis."],answer:0};
  assert.equal(v.textOf(pick),"Il a peu d’amis.");assert.equal(v.answerKey(pick),"");
});
