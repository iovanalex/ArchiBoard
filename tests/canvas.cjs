const assert=require('node:assert/strict');
const C=require('../canvas.js'),L=require('../layout.js');
const near=(a,b)=>assert(Math.abs(a-b)<.03,`${a} vs ${b}`);
const rects=[{id:'a',x:0,y:0,w:100,h:100},{id:'b',x:102,y:0,w:98,h:49},{id:'c',x:102,y:51,w:98,h:49}];
let out=C.resize(rects,'a','e',20,0,200,100);
near(out[0].w,120);near(out[1].x,122);near(out[2].x,122);near(out[1].w,78);assert(C.valid(out,200,100));
out=C.resize(rects,'b','w',-20,0,200,100);
near(out[0].w,80);near(out[1].x,82);near(out[2].x,82);assert(C.valid(out,200,100));
out=C.resize(rects,'a','e',1000,0,200,100);near(out[1].w,12);near(out[2].w,12);
out=C.resize(rects,'b','s',0,10,200,100);near(out[1].h,59);near(out[2].y,61);
out=C.swap(rects,'a','c');assert.deepEqual(out.map(f=>f.id),['c','b','a']);near(out[0].w,100);
assert.deepEqual(C.swap(out,'a','c'),rects);
assert(C.valid(C.scale(rects,200,100,230,120),230,120));
assert(!C.changed(rects,C.clone(rects)));assert(C.changed(rects,out));
let tests=0;
for(const m of Object.keys(L.modes))for(let n=1;n<=15;n++){
 const items=Array.from({length:n},(_,i)=>({id:String(i),width:500+(i%7)*300,height:900+(i%3)*400}));
 const g=L.sheet('compact',2,34);
 const base=L.plan(m,items,g.w,g.h).frames;
 for(const f of base)for(const edge of ['n','ne','e','se','s','sw','w','nw'])for(const sign of [-1,1]){
  const edited=C.resize(base,f.id,edge,sign*90,sign*90,g.w,g.h);
  assert(C.valid(edited,g.w,g.h),`${m} ${n} ${f.id} ${edge} ${sign}`);
  assert.equal(edited.length,n);assert.deepEqual(edited.map(f=>f.id),base.map(f=>f.id));tests++;
 }
}
console.log('PASS',tests,'canvas resize cases, shared dividers, minimum sizes, bounds, no overlaps, swaps, proportional scaling');
