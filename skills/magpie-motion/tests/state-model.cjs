// Dependency-free race test against the actual demo script in a simulated DOM.
// It checks state ownership, not visual continuity or browser accessibility.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../examples/reversible-panel.html'),'utf8').split('<script>')[1].split('</script>')[0];
const run=()=>{
  const motions=[];
  const target={hidden:true,inert:true,contains(n){return n===inside;},
    animate(frames,opts){
      let resolve,reject;
      const finished=new Promise((a,b)=>{resolve=a;reject=b;});
      const animation={frames,opts,finished,resolve,cancel(){reject(Error('aborted'));}};
      motions.push(animation);return animation;
    }};
  const trigger={attrs:{},setAttribute(k,v){this.attrs[k]=v;},focus(){doc.activeElement=this;}}, inside={}, quiet={};
  const system={matches:false,addEventListener(k,cb){this.change=cb;}};
  const doc={activeElement:null,querySelector:id=>({'#panel':target,'#toggle':trigger,'#quiet':quiet,'#dismiss':inside})[id]};
  vm.runInNewContext(source,{document:doc,matchMedia:()=>system,getComputedStyle:()=>({opacity:'0.48',transform:'matrix(1, 0, 0, 1, 0, 2)'})});
  return {target,trigger,inside,doc,quiet,system,motions};
};
(async()=>{
 const {target,trigger,inside,doc,quiet,system,motions}=run();
 trigger.onclick();
 assert.equal(target.hidden,false);
 assert.equal(trigger.attrs['aria-expanded'],'true');
 doc.activeElement=inside;
 inside.onclick();
 assert.equal(target.inert,true);
 assert.equal(doc.activeElement,trigger);
 assert.equal(motions[1].frames[0].opacity,'0.48');
 motions[1].resolve();
 trigger.onclick();
 motions[2].resolve();
 await Promise.resolve();
 assert.equal(target.hidden,false);
 assert.equal(target.inert,false);
 assert.equal(trigger.attrs['aria-expanded'],'true');
 system.matches=true;
 system.change();
 trigger.onclick();
 assert.equal(target.hidden,true);
 assert.equal(target.inert,true);
 assert.equal(motions.length,3);
 system.matches=false;
 quiet.checked=true;
 quiet.onchange();
 trigger.onclick();
 assert.equal(target.hidden,false);
 assert.equal(motions.length,3);
 console.log('PASS: old exit cannot hide reopened panel; interrupted begin reads current opacity; focus return; no animations under system or app reduced mode.');
})().catch(e=>{console.error(e);process.exitCode=1;});
