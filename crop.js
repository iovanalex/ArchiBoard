/* Non-destructive per-image crop in physical frame coordinates. */
(function(root){
 'use strict';
 const MIN=1,MAX=8;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const safe=(n,d)=>Number.isFinite(n)?n:d;
 function normalize(c={}){
  return {zoom:clamp(safe(c.zoom,1),MIN,MAX),x:clamp(safe(c.x,.5),0,1),y:clamp(safe(c.y,.5),0,1)};
 }
 function geometry(frame,image,fit='cover',crop={}){
  const c=normalize(crop),iw=Math.max(1,image.width||1),ih=Math.max(1,image.height||1);
  const base=(fit==='contain'?Math.min:Math.max)(frame.w/iw,frame.h/ih);
  const scale=base*c.zoom,w=iw*scale,h=ih*scale;
  const dx=frame.w-w,dy=frame.h-h;
  return {w,h,x:dx>=0?dx/2:dx*c.x,y:dy>=0?dy/2:dy*c.y,scale,dpi:25.4/scale};
 }
 function pan(frame,image,fit,crop,dx,dy){
  const c=normalize(crop),g=geometry(frame,image,fit,c);
  return normalize({...c,x:g.w>frame.w+1e-8?c.x-dx/(g.w-frame.w):c.x,y:g.h>frame.h+1e-8?c.y-dy/(g.h-frame.h):c.y});
 }
 function zoomAt(frame,image,fit,crop,newZoom,px=frame.w/2,py=frame.h/2){
  const old=normalize(crop),a=geometry(frame,image,fit,old),next=normalize({...old,zoom:newZoom}),b=geometry(frame,image,fit,next);
  const x=px-(px-a.x)*b.w/a.w,y=py-(py-a.y)*b.h/a.h;
  return normalize({...next,x:b.w>frame.w+1e-8?-x/(b.w-frame.w):next.x,y:b.h>frame.h+1e-8?-y/(b.h-frame.h):next.y});
 }
 const changed=(a,b)=>{a=normalize(a);b=normalize(b);return ['zoom','x','y'].some(k=>Math.abs(a[k]-b[k])>1e-6)};
 root.ArchiCrop={normalize,geometry,pan,zoomAt,changed,MIN,MAX};
 if(typeof module!=='undefined')module.exports=root.ArchiCrop;
})(typeof globalThis!=='undefined'?globalThis:this);
