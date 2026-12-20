const assert=require('node:assert/strict');
const {plan,modes,footerModes,sheet,margins,qrSizes}=require('../layout.js');
let cases=0;
const ratios=[
 [1.5],[.5],[2.5],[1.5,.75,2.1,1.3,1.6,.65,1.8],[.15,8,1,.6,3,.8]
];
for(const [footer,fh] of Object.entries(footerModes)){
 for(const margin of margins){
 const {w:W,h:H}=sheet(footer,margin);
 for(const q of qrSizes){const g=sheet(footer,margin,q);assert.equal(g.qr.x+g.qr.w,449);assert.equal(g.qr.y+g.qr.h,319);assert.equal(2*margin+g.h+3+fh,320);assert(g.qr.x>W/2);}
 for(const pattern of ratios)for(let n=1;n<=15;n++){
  const items=Array.from({length:n},(_,i)=>({id:String(i),width:pattern[i%pattern.length]*1000,height:1000}));
  for(const mode of Object.keys(modes)){
   const result=plan(mode,items,W,H);
   const frames=result.frames;
   assert.equal(frames.length,n,`${footer} ${mode} ${n}`);
   assert.equal(new Set(frames.map(f=>f.id)).size,n);
   for(const f of frames){assert(Object.values(f).slice(1).every(Number.isFinite));assert(f.w>0&&f.h>0);assert(f.x>=-1e-6&&f.y>=-1e-6&&f.x+f.w<=W+1e-6&&f.y+f.h<=H+1e-6);}
   for(let i=0;i<frames.length;i++)for(let j=i+1;j<frames.length;j++){
    const a=frames[i],b=frames[j];
    assert(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<1e-6||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<1e-6,'Overlap');
   }
   assert(frames.reduce((s,f)=>s+f.w*f.h,0)>.82*W*H,'Too much unused space');
   cases++;
  }
 }
}
}
assert.equal(plan('hero',[{id:'a',width:1000,height:1000}],430,270).frames.length,1);
assert.deepEqual(plan('auto',[]).frames,[]);
const css=require('node:fs').readFileSync(require('node:path').join(__dirname,'../style.css'),'utf8');
assert(css.includes('@page{size:450mm 320mm;margin:0}'));
assert(css.includes('height:calc(320mm - 2 * var(--page-margin) - 3mm - var(--footer-h))'));
assert(css.includes('right:1mm;bottom:1mm'));
console.log('PASS',cases,'layout combinations across 1–15 images, 3 footer sizes, 4 page margins, 5 aspect-ratio mixes; exact count, bounds, no overlaps, high area coverage');
