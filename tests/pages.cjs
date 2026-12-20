const assert=require('node:assert/strict');
const L=require('../layout.js'),C=require('../canvas.js');
const formats=[
 ['A4',210,297],['A3',297,420],['SRA3',320,450],['poster',500,700],
 ['custom',150,150],['custom',200,333.5],['custom',150,1500],['custom',1500,1500]
];
let cases=0;
for(const [format,short,long] of formats)for(const orientation of ['portrait','landscape']){
 const p=L.page(format,orientation,[short,long]);
 assert.deepEqual(p,orientation==='portrait'?{width:short,height:long}:{width:long,height:short});
 assert.equal(L.printRule(p),`@page{size:${p.width}mm ${p.height}mm;margin:0}`);
 for(const footer of Object.keys(L.footerModes))for(const margin of L.margins){
  const g=L.sheet(footer,margin,40,p);
  assert.equal(g.w+2*margin,p.width);assert.equal(g.h+g.footer+2*margin+3,p.height);
  assert.equal(g.qr.x+g.qr.w,p.width-1);assert.equal(g.qr.y+g.qr.h,p.height-1);
  for(let n=1;n<=15;n++){
   const items=Array.from({length:n},(_,i)=>({id:String(i),width:[150,1000,8000,1800,600][i%5],height:1000}));
   for(const mode of Object.keys(L.modes)){
    const plan=L.plan(mode,items,g.w,g.h);
    assert.equal(plan.frames.length,n,`${format} ${orientation} ${mode}`);
    assert(C.valid(plan.frames,g.w,g.h),`${format} ${orientation} ${mode}, n=${n}`);
    cases++;
   }
  }
 }
}
assert(!L.validCustom(0,200));assert(!L.validCustom(1501,200));assert(!L.validCustom(NaN,450));assert(L.validCustom(150,1500));
console.log('PASS',cases,'page size/orientation/layout combinations, physical boundaries and QR positioning');
