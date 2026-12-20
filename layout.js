/* All geometry in physical millimetres. No DOM or network dependencies. */
(function(root){
 'use strict';
 const GAP=2;
 const modes={
  auto:'Auto · best fit',rows:'Adaptive rows',columns:'Adaptive columns',equal:'Regular grid',
  hero:'Hero left',heroRight:'Hero right',heroTop:'Hero top',duo:'Two feature images',mosaic:'Asymmetric mosaic'
 };
 const footerModes={compact:27,minimal:22,extended:44};
 const margins=[0,2,5,10],qrSizes=[28,34,40];
 const formats={A4:[210,297],A3:[297,420],SRA3:[320,450],poster:[500,700]};
 const formatLabels={A4:'A4',A3:'A3',SRA3:'SRA3',poster:'500 × 700 mm',custom:'Custom'};
 const customLimits={min:150,max:1500};
 function validCustom(a,b){return [a,b].every(v=>Number.isFinite(v)&&v>=customLimits.min&&v<=customLimits.max);}
 function page(format='SRA3',orientation='landscape',custom=[320,450]){
  const sides=format==='custom'&&validCustom(...custom)?custom:formats[format]||formats.SRA3;
  const [short,long]=[...sides].sort((a,b)=>a-b);
  return orientation==='portrait'?{width:short,height:long}:{width:long,height:short};
 }
 function sheet(footer='compact',margin=2,qrSize=34,pageSize=page()){
  const f=footerModes[footer]||27,m=margins.includes(margin)?margin:2,q=qrSizes.includes(qrSize)?qrSize:34;
  const pageW=pageSize.width,pageH=pageSize.height;
  const w=pageW-2*m,h=pageH-2*m-3-f;
  // QR is anchored to the sheet, not clipped to the footer.
  const qr={x:pageW-1-q,y:pageH-1-q,w:q,h:q};
  return {pageW,pageH,w,h,margin:m,footer:f,qr,qrSize:q,overPhoto:Math.max(0,m+h-qr.y)};
 }
 function printRule({width,height}){
  if(!validCustom(width,height))throw new Error('Invalid paper dimensions');
  return `@page{size:${width}mm ${height}mm;margin:0}`;
 }
 const ar=i=>Math.max(.15,Math.min(8,(i.width||1200)/(i.height||800)));
 const rect=(item,x,y,w,h)=>({id:item.id,x,y,w,h});
 function partitions(n,callback,maxGroups=5,maxLength=5){
  const run=(left,parts)=>{
   if(!left){callback(parts);return}
   if(parts.length>=maxGroups)return;
   for(let k=1;k<=Math.min(maxLength,left);k++)run(left-k,[...parts,k]);
  };run(n,[]);
 }
 function cost(frames,items,area){
  const aspects=new Map(items.map(item=>[item.id,ar(item)]));
  const balance=area/items.length;
  return frames.reduce((s,f)=>{
   const a=f.w*f.h, ratio=f.w/f.h/aspects.get(f.id);
   // Lost image area under centered cover; penalize excessively tiny frames.
   return s+(1-Math.min(ratio,1/ratio))*a/area+
    .075*Math.abs(Math.log(a/balance))/items.length+
    (Math.min(f.w,f.h)<22?.18:0)/items.length;
  },0);
 }
 function bands(items,x,y,w,h,vertical=false,equal=false){
  if(!items.length)return [];
  if(items.length===1)return [rect(items[0],x,y,w,h)];
  const W=vertical?h:w,H=vertical?w:h;
  const ratios=items.map(i=>equal?1:vertical?1/ar(i):ar(i));
  let best=null, bestCost=Infinity;
  partitions(items.length,lengths=>{
   let pos=0;const groups=lengths.map(n=>{const indexes=Array.from({length:n},(_,k)=>pos+k);pos+=n;return indexes});
   const natural=groups.map(g=>(W-GAP*(g.length-1))/g.reduce((s,i)=>s+ratios[i],0));
   const Hfree=H-GAP*(groups.length-1);
   const total=natural.reduce((a,b)=>a+b,0);
   let v=0;const out=[];
   groups.forEach((g,j)=>{
    const bandH=equal?Hfree/groups.length:Hfree*natural[j]/total;
    const freeW=W-GAP*(g.length-1),sum=g.reduce((s,i)=>s+ratios[i],0);
    let u=0;
    g.forEach(i=>{
     const span=freeW*ratios[i]/sum;
     out.push(vertical?rect(items[i],x+v,y+u,bandH,span):rect(items[i],x+u,y+v,span,bandH));
     u+=span+GAP;
    });
    v+=bandH+GAP;
   });
   const c=cost(out,items,w*h);
   // A regular grid prioritizes consistent column counts over source aspect.
   const regularity=equal?.12*(Math.max(...lengths)-Math.min(...lengths)):0;
   if(c+regularity<bestCost){bestCost=c+regularity;best=out}
  });
  return best||[rect(items[0],x,y,w,h)];
 }
 function hero(items,w,h,mode){
  if(items.length<2)return bands(items,0,0,w,h);
  const a=ar(items[0]);
  if(mode==='heroTop'){
   const heroH=Math.max(.35*h,Math.min(.62*h,w/a*.66));
   return [rect(items[0],0,0,w,heroH),...bands(items.slice(1),0,heroH+GAP,w,h-heroH-GAP)];
  }
  const heroW=Math.max(.38*w,Math.min(.62*w,a*h*.82));
  const right=mode==='heroRight';
  return [rect(items[0],right?w-heroW:0,0,heroW,h),...bands(items.slice(1),right?0:heroW+GAP,0,w-heroW-GAP,h,true)];
 }
 function duo(items,w,h){
  if(items.length<3)return bands(items,0,0,w,h);
  const H=h*(items.length<=5?.64:.56);
  const first=items.slice(0,2),rest=items.slice(2);
  const free=w-GAP;const firstW=free*ar(first[0])/(ar(first[0])+ar(first[1]));
  return [rect(first[0],0,0,firstW,H),rect(first[1],firstW+GAP,0,free-firstW,H),...bands(rest,0,H+GAP,w,h-H-GAP)];
 }
 function mosaic(items,x,y,w,h,depth=0){
  if(items.length<=1)return items.map(i=>rect(i,x,y,w,h));
  // Recursive asymmetric split, preserving selected-photo order.
  const k=items.length===2?1:Math.max(1,Math.floor(items.length*.4));
  const frac=items.length===2?.5:Math.max(.34,Math.min(.62,k/items.length+.10));
  const a=items.slice(0,k),b=items.slice(k);
  if(w/h>1.17 || (w/h>.85&&depth%2===0)){
   const size=(w-GAP)*frac;
   return [...mosaic(a,x,y,size,h,depth+1),...mosaic(b,x+size+GAP,y,w-size-GAP,h,depth+1)];
  }
  const size=(h-GAP)*frac;
  return [...mosaic(a,x,y,w,size,depth+1),...mosaic(b,x,y+size+GAP,w,h-size-GAP,depth+1)];
 }
 function plan(mode,items,w=430,h=270){
  if(!items.length)return {mode,frames:[]};
  const get=m=>{
   switch(m){
    case 'rows':return bands(items,0,0,w,h);
    case 'columns':return bands(items,0,0,w,h,true);
    case 'equal':return bands(items,0,0,w,h,false,true);
    case 'hero':case 'heroRight':case 'heroTop':return hero(items,w,h,m);
    case 'duo':return duo(items,w,h);
    case 'mosaic':return mosaic(items,0,0,w,h);
    default:return bands(items,0,0,w,h);
   }
  };
  if(mode!=='auto')return {mode,frames:get(mode)};
  const options=['rows','columns','equal','mosaic'];
  // Hero and duo remain deliberate design choices, not accidental random jumps.
  let best=null,score=Infinity;
  for(const m of options){
   const frames=get(m),c=cost(frames,items,w*h);
   if(c<score){score=c;best={mode:m,frames}}
  }
  return best;
 }
 root.ArchiLayout={plan,modes,footerModes,sheet,margins,qrSizes,formats,formatLabels,customLimits,validCustom,page,printRule};
 if(typeof module!=='undefined')module.exports=root.ArchiLayout;
})(typeof globalThis!=='undefined'?globalThis:this);
