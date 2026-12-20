const assert=require('node:assert/strict');
const C=require('../crop.js');
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const fr={w:172,h:149},im={width:2200,height:1800};
let a=C.geometry(fr,im,'cover'),b=C.geometry(fr,im,'cover',{zoom:3,x:.5,y:.5});
near(b.w,a.w*3);near(b.h,a.h*3);near(b.dpi,a.dpi/3);
assert(a.w>=fr.w-1e-8&&a.h>=fr.h-1e-8);
let z=C.zoomAt(fr,im,'cover',{},3,86,62);
let g=C.geometry(fr,im,'cover',z);
near((86-a.x)/a.w,(86-g.x)/g.w);near((62-a.y)/a.h,(62-g.y)/g.h);
let moved=C.pan(fr,im,'cover',z,12,-7);
let m=C.geometry(fr,im,'cover',moved);near(m.x,g.x+12);near(m.y,g.y-7);
assert(C.changed(z,moved));assert(!C.changed({},C.normalize()));
assert.equal(C.normalize({zoom:10,x:-2,y:5}).zoom,8);
let cases=0;
for(const f of [{w:172,h:149},{w:50,h:250},{w:500,h:80}])
 for(const image of [{width:800,height:2400},{width:2400,height:800},{width:1200,height:1200}])
 for(const fit of ['cover','contain'])
 for(const zoom of [1,1.05,2,4,8])for(const x of [0,.5,1])for(const y of [0,.5,1]){
  const c={zoom,x,y},g=C.geometry(f,image,fit,c);
  near(g.w/g.h,image.width/image.height);
  assert(g.dpi>0);
  for(const [d,span,pos] of [[g.w,f.w,g.x],[g.h,f.h,g.y]]){
   if(d>=span){assert(pos<=1e-6);assert(pos+d>=span-1e-6);}
   else near(pos,(span-d)/2);
  }
  for(const [dx,dy] of [[9999,-9999],[-9999,9999],[.5,.75]]){
   const next=C.pan(f,image,fit,c,dx,dy);assert(next.x>=0&&next.x<=1&&next.y>=0&&next.y<=1);
  }
  cases++;
 }
console.log('PASS',cases,'crop geometry cases; pan bounds, aspect ratio, zoom anchor and DPI');
