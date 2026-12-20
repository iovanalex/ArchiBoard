/* Pure rectangle editing functions. Coordinates are physical millimetres. */
(function(root){
 'use strict';
 const EPS=.015,GAP=2,MIN=12;
 const clone=frames=>frames.map(f=>({...f}));
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function valid(frames,w,h){
  return frames.every(f=>[f.x,f.y,f.w,f.h].every(Number.isFinite)&&f.x>=-EPS&&f.y>=-EPS&&f.w>0&&f.h>0&&f.x+f.w<=w+EPS&&f.y+f.h<=h+EPS)&&
   frames.every((a,i)=>frames.slice(i+1).every(b=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<=EPS||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<=EPS));
 }
 function swap(frames,a,b){
  return frames.map(f=>({...f,id:f.id===a?b:f.id===b?a:f.id}));
 }
 function scale(frames,oldW,oldH,w,h){
  return frames.map(f=>({...f,x:f.x*w/oldW,y:f.y*h/oldH,w:f.w*w/oldW,h:f.h*h/oldH}));
 }
 // A shared divider may connect several frames (e.g. hero + a column of photos).
 // Find the transitive component of matching edges on either side. Move that
 // entire divider, keeping adjacent frames and their existing gutter intact.
 function axisResize(frames,id,edge,delta,W,H){
  const axis=edge==='e'||edge==='w'?'x':'y',size=axis==='x'?'w':'h';
  const cross=axis==='x'?'y':'x',crossSize=axis==='x'?'h':'w';
  const extent=axis==='x'?W:H, positive=edge==='e'||edge==='s';
  const selected=frames.find(f=>f.id===id);if(!selected||!Number.isFinite(delta))return clone(frames);
  const position=positive?selected[axis]+selected[size]:selected[axis];
  // Support scaled gutter after paper settings change: derive nearest facing edge
  // within 2.5 mm, without dragging unrelated separators.
  const overlaps=(a,b)=>Math.min(a[cross]+a[crossSize],b[cross]+b[crossSize])-Math.max(a[cross],b[cross])>EPS;
  const left=positive?position:position-GAP,right=positive?position+GAP:position;
  const same=frames.filter(f=>Math.abs((positive?f[axis]+f[size]:f[axis])-position)<EPS);
  const adjacent=frames.filter(f=>Math.abs((positive?f[axis]:f[axis]+f[size])-(positive?right:left))<.26);
  const setA=new Set([id]),setB=new Set();
  let changed=true;
  while(changed){
   changed=false;
   for(const f of adjacent)if(!setB.has(f.id)&&same.some(a=>setA.has(a.id)&&overlaps(a,f))){setB.add(f.id);changed=true;}
   for(const f of same)if(!setA.has(f.id)&&adjacent.some(b=>setB.has(b.id)&&overlaps(b,f))){setA.add(f.id);changed=true;}
  }
  const ends=positive?setA:setB,starts=positive?setB:setA;
  let lo=-Infinity,hi=Infinity;
  for(const f of frames){
   // Already tiny auto frames can grow but cannot shrink further.
   const min=Math.min(MIN,f[size]);
   if(ends.has(f.id)){lo=Math.max(lo,min-f[size]);hi=Math.min(hi,extent-(f[axis]+f[size]));}
   if(starts.has(f.id)){lo=Math.max(lo,-f[axis]);hi=Math.min(hi,f[size]-min);}
  }
  const wanted=clamp(delta,lo,hi);
  const build=d=>frames.map(f=>{
   const out={...f};
   if(ends.has(f.id))out[size]+=d;
   if(starts.has(f.id)){out[axis]+=d;out[size]-=d;}
   return out;
  });
  let out=build(wanted);
  if(valid(out,W,H))return out;
  // Stop at the next collision if the edge does not have a matching neighbour.
  let a=0,b=1;
  for(let i=0;i<30;i++){const m=(a+b)/2;if(valid(build(wanted*m),W,H))a=m;else b=m;}
  return build(wanted*a);
 }
 function resize(frames,id,handle,dx,dy,w,h){
  let out=clone(frames);
  if(handle.includes('e'))out=axisResize(out,id,'e',dx,w,h);
  if(handle.includes('w'))out=axisResize(out,id,'w',dx,w,h);
  if(handle.includes('s'))out=axisResize(out,id,'s',dy,w,h);
  if(handle.includes('n'))out=axisResize(out,id,'n',dy,w,h);
  return out;
 }
 function changed(a,b){return a.length!==b.length||a.some((f,i)=>f.id!==b[i].id||['x','y','w','h'].some(k=>Math.abs(f[k]-b[i][k])>.02));}
 root.ArchiCanvas={clone,valid,swap,scale,resize,changed};
 if(typeof module!=='undefined')module.exports=root.ArchiCanvas;
})(typeof globalThis!=='undefined'?globalThis:this);
