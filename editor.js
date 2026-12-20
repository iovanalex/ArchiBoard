'use strict';
const $=id=>document.getElementById(id);
const syncPrintTitle=()=>{document.title=ArchiFilename.projectFilename($('title').value);};
window.addEventListener('beforeprint',syncPrintTitle);
const fields=['title','architect','place','year','area','url','credits','description'];
const state={images:[],selected:[],fit:'cover',layout:'auto',footer:'compact',margin:2,qrSize:34,format:'SRA3',orientation:'landscape',custom:[320,450],paperInvalid:false,footerOverflow:false};
const MAX=15;
const el=(tag,cls)=>{const x=document.createElement(tag);if(cls)x.className=cls;return x;};
const msg=s=>$('status').textContent=s;
let serial=0,drag=null;
let manual=null,rendered=null,activeId=null,gesture=null,cropEdit=null,qualityPrefix="",lastTap=null;
const history=[];
function svgQR(url){
  const u=new URL(url);if(!['http:','https:'].includes(u.protocol))throw Error('Use an HTTP(S) URL.');
  const q=new ArchiQR(-1,ArchiQRLevel.M);q.addData(u.href);q.make();
  const n=q.getModuleCount(),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox',`0 0 ${n+8} ${n+8}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','QR code to project URL');svg.setAttribute('shape-rendering','crispEdges');
  const bg=document.createElementNS(ns,'rect');bg.setAttribute('width',n+8);bg.setAttribute('height',n+8);bg.setAttribute('fill','#fff');svg.append(bg);
  let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c+4} ${r+4}h1v1h-1z`;
  const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill','#111');svg.append(p);return svg;
}
function resize(){const v=$('viewport'),p=$('paper'),h=$('holder');const s=Math.min(v.clientWidth/p.offsetWidth,v.clientHeight/p.offsetHeight,1);if(s<=0)return;p.style.transform=`scale(${s})`;h.style.width=p.offsetWidth*s+'px';h.style.height=p.offsetHeight*s+'px';$('photos').style.setProperty('--handle-size',12/s+'px');$('photos').style.setProperty('--edit-line',2/s+'px');}
new ResizeObserver(resize).observe($('viewport'));
function get(id){return state.images.find(x=>x.id===id);}
function imageNode(item){const im=el('img');im.src=item.src;im.alt=item.alt||'Project photograph';return im;}
function resetManual(){manual=null;history.length=0;}
function select(id){finishCrop(false);if(state.selected.includes(id))state.selected=state.selected.filter(x=>x!==id);else if(state.selected.length<MAX)state.selected.push(id);else {msg('Up to 15 images per board');return;}resetManual();render();}
function autoSelect(){
 finishCrop(false);
 resetManual();
 const a=state.images.filter(x=>!x.failed);const count=Math.min(6,a.length);
 if(!count){state.selected=[];render();return;}
 // First image and evenly spread gallery samples, preserving order.
 state.selected=Array.from({length:count},(_,i)=>a[count===1?0:Math.round(i*(a.length-1)/(count-1))].id);
 render();
}
function applyOrder(next){
 finishCrop(false);
 if(manual&&rendered){
  remember();const old=state.selected.slice();const mapping=new Map(old.map((id,i)=>[id,next[i]]));
  manual={...rendered,frames:rendered.frames.map(f=>({...f,id:mapping.get(f.id)||f.id}))};
 }
 state.selected=next;render();
}
function reorder(id,delta){const i=state.selected.indexOf(id),j=i+delta;if(j<0||j>=state.selected.length)return;const next=state.selected.slice();[next[i],next[j]]=[next[j],next[i]];applyOrder(next);}
function hero(id){finishCrop(false);state.selected=[id,...state.selected.filter(x=>x!==id)];state.layout='hero';$('layout').value='hero';resetManual();render();}
// The preview is fixed outside the scrolling gallery, so it cannot be clipped by the sidebar.
let galleryPreviewTimer=null,galleryPreviewAnchor=null;
function galleryPreviewPosition(anchor,sidebarRight,viewportW,viewportH){
 const pad=12,chrome=50,availableRight=viewportW-sidebarRight-2*pad;
 const width=Math.max(1,Math.min(560,availableRight>=240?availableRight:viewportW-2*pad));
 const height=Math.max(1,Math.min(480,viewportH-2*pad-chrome));
 const left=availableRight>=240?sidebarRight+pad:Math.max(pad,viewportW-width-pad);
 const top=Math.max(pad,Math.min(anchor.top+anchor.height/2-(height+chrome)/2,viewportH-height-chrome-pad));
 return {left,top,width,height};
}
function hideGalleryPreview(){
 clearTimeout(galleryPreviewTimer);galleryPreviewTimer=null;galleryPreviewAnchor=null;
 $('galleryPreview').hidden=true;$('galleryPreviewImage').removeAttribute('src');
}
function showGalleryPreview(button,item){
 hideGalleryPreview();galleryPreviewAnchor=button;
 galleryPreviewTimer=setTimeout(()=>{
  if(galleryPreviewAnchor!==button||!button.isConnected||item.failed)return;
  const preview=$('galleryPreview'),image=$('galleryPreviewImage');
  const g=galleryPreviewPosition(button.getBoundingClientRect(),document.querySelector('aside').getBoundingClientRect().right,window.innerWidth,window.innerHeight);
  Object.assign(preview.style,{left:g.left+'px',top:g.top+'px',width:g.width+'px'});
  image.style.height=g.height+'px';image.src=item.src;
  $('galleryPreviewMeta').textContent=(item.alt||'Project image')+(item.width&&item.height?' · '+item.width+' × '+item.height+' px':'');
  preview.hidden=false;
 },140);
}
window.addEventListener('scroll',hideGalleryPreview,true);
window.addEventListener('resize',hideGalleryPreview);
window.addEventListener('blur',hideGalleryPreview);
window.addEventListener('beforeprint',hideGalleryPreview);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideGalleryPreview();});
function renderGallery(){
 hideGalleryPreview();
 const g=$('gallery');g.replaceChildren();$('empty').hidden=state.images.length>0;
 for(const i of state.images){
  const b=el('button','thumb');b.type='button';b.setAttribute('aria-label',(i.alt||'Photo')+(i.width?` · ${i.width} × ${i.height}`:''));const on=state.selected.includes(i.id);b.setAttribute('aria-pressed',String(on));b.disabled=!!i.failed;
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!i.failed)showGalleryPreview(b,i);});
  b.addEventListener('pointerleave',hideGalleryPreview);
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible')&&!i.failed)showGalleryPreview(b,i);});
  b.addEventListener('blur',hideGalleryPreview);
  b.append(imageNode(i));const mark=el('span','check');mark.textContent=on?'✓':'+';b.append(mark);b.onclick=()=>select(i.id);g.append(b);
 }
 $('selectedCount').textContent=state.selected.length+' selected · '+state.images.length+' available (max '+MAX+')';
 const ord=$('order');ord.replaceChildren();
 state.selected.forEach((id,index)=>{
  const i=get(id),row=el('div','order-row');row.draggable=true;row.append(imageNode(i));
  const label=el('span');label.textContent=(index===0&&['hero','heroRight','heroTop','duo'].includes(state.layout)?'★ ':'')+(i.alt||'Photo '+(index+1));row.append(label);
  const mk=(name,title,fn)=>{const b=el('button');b.textContent=name;b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;row.append(b);};
  mk('↑','Move earlier',()=>reorder(id,-1));mk('↓','Move later',()=>reorder(id,1));mk('★','Set as hero',()=>hero(id));
  const fit=el('select');fit.setAttribute('aria-label','Photo fit');for(const opt of ['default','cover','contain']){const o=el('option');o.value=opt;o.textContent=opt==='default'?'Fit: auto':opt==='cover'?'Fill':'Whole';fit.append(o);}fit.value=i.fit||'default';fit.onchange=()=>{finishCrop(false);i.fit=fit.value;renderBoard();};row.append(fit);
  row.ondragstart=e=>{drag=id;e.dataTransfer.setData('text/plain',id);};row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();if(!drag||drag===id)return;const a=state.selected.filter(x=>x!==drag);a.splice(index,0,drag);drag=null;applyOrder(a);};ord.append(row);
 });
}
function frame(i,r){
 const box=el('div','frame');box.dataset.id=i.id;
 Object.assign(box.style,{left:r.x+'mm',top:r.y+'mm',width:r.w+'mm',height:r.h+'mm'});
 const windowBox=el('div','photo-window');const img=imageNode(i);img.draggable=false;windowBox.append(img);box.append(windowBox);
 paintImage(box,i,r);
 box.tabIndex=0;box.setAttribute('aria-label',(i.alt||'Photo')+' — drag to swap, resize with handles, double-click to crop');
 for(const edge of ['n','ne','e','se','s','sw','w','nw']){const handle=el('span','resize-handle');handle.dataset.edge=edge;handle.setAttribute('aria-hidden','true');box.append(handle);}
 return box;
}
const currentPage=()=>ArchiLayout.page(state.format,state.orientation,state.custom);
const sheetGeometry=()=>ArchiLayout.sheet(state.footer,state.margin,state.qrSize,currentPage());
function syncPageDimensions(g){
 const doc=document.documentElement;
 doc.style.setProperty('--sheet-w',g.pageW+'mm');doc.style.setProperty('--sheet-h',g.pageH+'mm');
 $('printDimensions').textContent=ArchiLayout.printRule({width:g.pageW,height:g.pageH});
 $('formatSummary').textContent=ArchiLayout.formatLabels[state.format]+' · '+g.pageW+' × '+g.pageH+' mm';
}
function updatePaper(){
 state.format=$('paperFormat').value;state.orientation=$('orientation').value;
 const custom=state.format==='custom';$('customSides').hidden=!custom;
 const values=[$('sideA').valueAsNumber,$('sideB').valueAsNumber];
 state.paperInvalid=custom&&!ArchiLayout.validCustom(...values);
 $('paperError').hidden=!state.paperInvalid;
 $('paperError').textContent=state.paperInvalid?'Enter both sides between 150 and 1,500 mm. The previous valid dimensions remain in preview.':'';
 if(state.paperInvalid){msg('Correct custom paper dimensions before printing');return;}
 if(custom)state.custom=values;
 render();
}
for(const id of ['paperFormat','orientation','sideA','sideB'])$(id).addEventListener('change',updatePaper);
function setLayout(mode){finishCrop(false);state.layout=mode;$('layout').value=mode;resetManual();render();}
function renderLayoutPicker(){
 const box=$('layoutPicker');box.replaceChildren();
 const selected=state.selected.map(get).filter(Boolean);
 const demo=[1.55,1.3,1.75,.8,1.65,1.25].map((r,i)=>({id:'demo'+i,width:r*1000,height:1000}));
 const items=selected.length?selected:demo;
 const {w:W,h:H}=sheetGeometry();
 for(const [mode,label] of Object.entries(ArchiLayout.modes)){
  const b=el('button','layout-choice');b.type='button';b.setAttribute('aria-pressed',String(!manual&&mode===state.layout));b.title=label;
  const mini=el('div','layout-mini');mini.style.aspectRatio=W+' / '+H;
  const p=ArchiLayout.plan(mode,items,W,H);
  for(const r of p.frames){const f=el('span');Object.assign(f.style,{left:(r.x/W*100)+'%',top:(r.y/H*100)+'%',width:(r.w/W*100)+'%',height:(r.h/H*100)+'%'});mini.append(f);}
  const text=el('span');text.textContent=label;b.append(mini,text);b.onclick=()=>setLayout(mode);box.append(b);
 }
}
function fitFooter(qr){
 const paper=$('paper'),title=$('out-title'),meta=$('out-meta'),credit=$('out-credit'),desc=$('out-description');
 const project=title.parentElement;
 const extended=state.footer==='extended';
 title.style.fontSize=(extended?7.5:5.7)+'mm';meta.style.fontSize=(extended?3.3:2.9)+'mm';credit.style.fontSize=(extended?2.8:2.6)+'mm';
 const fits=()=>project.scrollHeight<=project.clientHeight+1;
 for(let sz=extended?7.5:5.7;!fits()&&sz>3.9;sz-=.2)title.style.fontSize=Math.max(3.9,sz-.2)+'mm';
 for(let sz=extended?3.3:2.9;!fits()&&sz>2.5;sz-=.1){meta.style.fontSize=Math.max(2.5,sz-.1)+'mm';credit.style.fontSize=Math.max(2.35,sz-.35)+'mm';}
 state.footerOverflow=!fits();
 const notices=[];
 if(state.footerOverflow)notices.push('Project title / details do not fit. Choose Extended or shorten the fields before printing.');
 const full=$('description').value.trim();desc.textContent=full;
 desc.style.fontSize=(extended?3.5:3.1)+'mm';
 // Shrink only to a comfortable print size; then shorten the rendered copy, not the editor text.
 if(state.footer!=='minimal'&&full){
  for(let sz=extended?3.5:3.1;desc.scrollHeight>desc.clientHeight+1&&sz>2.65;sz-=.1)desc.style.fontSize=Math.max(2.65,sz-.1)+'mm';
  if(desc.scrollHeight>desc.clientHeight+1){
   let lo=0,hi=full.length;
   while(lo<hi){const m=Math.ceil((lo+hi)/2);desc.textContent=full.slice(0,m).trimEnd()+'…';if(desc.scrollHeight<=desc.clientHeight+1)lo=m;else hi=m-1;}
   let shortened=full.slice(0,lo).trimEnd();const space=shortened.lastIndexOf(' ');
   if(space>lo*.85)shortened=shortened.slice(0,space);
   desc.textContent=shortened+'…';notices.push('Description shortened on the sheet; full text is kept in the editor.');
  }
 }
 if(qr.firstElementChild){
  const n=qr.firstElementChild.viewBox.baseVal.width;
  const qrMM=state.qrSize;
  if(qrMM/n<.32)notices.push('Small QR modules: choose a larger QR or use a shorter source URL.');
 }
 $('footerWarning').textContent=notices.join(' ');
}
function renderBoard(){
 const items=state.selected.map(get).filter(Boolean);const p=$('photos'),paper=$('paper');p.replaceChildren();paper.dataset.footer=state.footer;
 const g=sheetGeometry();syncPageDimensions(g);
 paper.style.setProperty('--page-margin',g.margin+'mm');paper.style.setProperty('--qr-size',g.qrSize+'mm');
 paper.dataset.hasQr=String(Boolean($('url').value.trim()));
 $('stageNote').textContent=g.pageW+' × '+g.pageH+' mm · '+g.margin+' mm margin · QR '+g.qrSize+' mm';
 let plan=ArchiLayout.plan(state.layout,items,g.w,g.h);
 if(manual&&manual.frames.length===items.length&&manual.frames.every(f=>state.selected.includes(f.id))){
  if(manual.w!==g.w||manual.h!==g.h){manual={w:g.w,h:g.h,frames:ArchiCanvas.scale(manual.frames,manual.w,manual.h,g.w,g.h)};}
  plan={mode:'manual',frames:ArchiCanvas.clone(manual.frames)};
 }
 else if(manual){resetManual();}
 rendered={w:g.w,h:g.h,frames:ArchiCanvas.clone(plan.frames)};
 if(!state.selected.includes(activeId))activeId=null;
 if(!items.length){const place=el('div','placeholder');place.textContent='Select photographs to compose your board';p.append(place);}
 else for(const r of plan.frames)p.append(frame(get(r.id),r));
 $('zoom').textContent=ArchiLayout.formatLabels[state.format]+' · '+(state.orientation==='portrait'?'Portrait':'Landscape')+' · '+(manual?'Custom layout':state.layout==='auto'?'Auto: '+ArchiLayout.modes[plan.mode]:ArchiLayout.modes[state.layout]);
 selectCanvas(activeId);updateCanvasControls();
 $('out-title').textContent=$('title').value||'Untitled project';syncPrintTitle();
 $('out-meta').textContent=['architect','place','year','area'].map(f=>$(f).value.trim()).filter(Boolean).join('  ·  ');
 $('out-credit').textContent=$('credits').value.trim()? 'Photography: '+$('credits').value.trim():'';
 $('count').textContent=$('description').value.length+'/650';
 const qr=$('qr-box');qr.replaceChildren();let qrError='';
 if($('url').value){try{qr.append(svgQR($('url').value));}catch(e){qrError='Invalid or too-long source URL. ';}}
 resize();fitFooter(qr);
 qualityPrefix=qrError;
 requestAnimationFrame(updateQuality);
}
function render(){renderGallery();renderLayoutPicker();renderBoard();}
// Canvas gestures use physical mm rather than screen pixels or browser drag/drop.
function imageFit(i){return i.fit&&i.fit!=='default'?i.fit:state.fit;}
function paintImage(box,item,r){
 const img=box.querySelector('.photo-window img');if(!img)return;
 const g=ArchiCrop.geometry(r,item,imageFit(item),item.crop);
 Object.assign(img.style,{left:(g.x/r.w*100)+'%',top:(g.y/r.h*100)+'%',width:(g.w/r.w*100)+'%',height:(g.h/r.h*100)+'%'});
}
function updateQuality(){
 let low=0;
 for(const r of rendered?.frames||[]){
  const i=get(r.id);if(!i?.width||!i?.height)continue;
  if(ArchiCrop.geometry(r,i,imageFit(i),i.crop).dpi<300)low++;
 }
 $('warning').textContent=qualityPrefix+(low?`${low} selected image(s) below 300 effective DPI, including crop zoom.`:'');
}
function cropContext(){
 if(!cropEdit)return null;
 const item=get(cropEdit.id),r=rendered?.frames.find(f=>f.id===cropEdit.id),box=findFrame(cropEdit.id);
 return item&&r&&box?{item,r,box}:null;
}
function updateCropUI(){
 const context=cropContext();
 $('cropToolbar').hidden=!context;
 $('cropCanvas').setAttribute('aria-pressed',String(Boolean(context)));
 $('cropCanvas').textContent=context?'Crop mode':'Crop / Zoom';
 $('photos').classList.toggle('crop-mode',Boolean(context));
 if(!context)return;
 const {item,r,box}=context,c=ArchiCrop.normalize(item.crop),dpi=ArchiCrop.geometry(r,item,imageFit(item),c).dpi;
 const pct=Math.round(c.zoom*100);
 $('cropZoom').value=pct;$('cropPercent').textContent=pct+'%';
 $('cropMinus').disabled=c.zoom<=ArchiCrop.MIN;$('cropPlus').disabled=c.zoom>=ArchiCrop.MAX;
 box.classList.add('crop-active');
 $('canvasHint').textContent=`Crop: drag image to reposition · scroll to zoom · ${Math.round(dpi)} effective DPI`;
}
function startCrop(id=activeId){
 if(!id||!state.selected.includes(id)||gesture)return;
 if(cropEdit?.id===id)return;
 finishCrop(false);selectCanvas(id);
 cropEdit={id,before:ArchiCrop.normalize(get(id).crop)};
 updateCropUI();updateCanvasControls();resize();
}
function finishCrop(cancel){
 if(!cropEdit)return;
 const edit=cropEdit,item=get(edit.id);
 if(item){
  if(cancel)item.crop=edit.before;
  else if(ArchiCrop.changed(edit.before,item.crop))remember(edit.id,edit.before);
  const box=findFrame(edit.id),r=rendered?.frames.find(f=>f.id===edit.id);
  if(box&&r)paintImage(box,item,r);
 }
 cropEdit=null;
 for(const box of $('photos').querySelectorAll('.crop-active'))box.classList.remove('crop-active');
 selectCanvas(activeId);updateCanvasControls();updateQuality();resize();
}
function applyCrop(next){
 const c=cropContext();if(!c)return;
 c.item.crop=ArchiCrop.normalize(next);paintImage(c.box,c.item,c.r);updateCropUI();updateQuality();
}
function changeZoom(zoom,px,py){
 const c=cropContext();if(!c)return;
 applyCrop(ArchiCrop.zoomAt(c.r,c.item,imageFit(c.item),c.item.crop,zoom,px,py));
}
function remember(cropId=null,previousCrop=null){
 if(!rendered)return;
 history.push({manual:manual?{w:manual.w,h:manual.h,frames:ArchiCanvas.clone(manual.frames)}:null,order:state.selected.slice(),activeId,crops:state.images.map(i=>[i.id,ArchiCrop.normalize(i.id===cropId?previousCrop:i.crop)])});
 if(history.length>30)history.shift();
}
// Removing a canvas image changes selection, not the underlying gallery.
function removeCanvasImage(){
 if(!activeId||!state.selected.includes(activeId)||cropEdit||gesture)return false;
 remember();
 state.selected=state.selected.filter(id=>id!==activeId);
 manual=null;activeId=null;lastTap=null;
 render();
 msg('Image removed from board · Undo to restore');
 return true;
}
function updateCanvasControls(){
 $('undoCanvas').disabled=!history.length||Boolean(cropEdit);$('resetCanvas').disabled=!manual||Boolean(cropEdit);$('cropCanvas').disabled=!activeId;$('removeCanvas').disabled=!activeId||Boolean(cropEdit);
}
function findFrame(id){return [...$('photos').querySelectorAll('.frame')].find(x=>x.dataset.id===id);}
function selectCanvas(id){
 if(cropEdit&&id!==cropEdit.id)finishCrop(false);
 activeId=id;
 for(const f of $('photos').querySelectorAll('.frame'))f.classList.toggle('canvas-active',f.dataset.id===id);
 const r=rendered?.frames.find(f=>f.id===id);
 $('canvasHint').textContent=r?`Selected: ${Math.round(r.w)} × ${Math.round(r.h)} mm · drag to swap · resize handles · double-click to crop · Delete to remove`:'Click a photo to select it. Drag to swap, resize with handles, or double-click to crop.';
 updateCropUI();updateCanvasControls();
}
function drawFrames(frames){
 for(const r of frames){const box=findFrame(r.id);if(box){Object.assign(box.style,{left:r.x+'mm',top:r.y+'mm',width:r.w+'mm',height:r.h+'mm'});paintImage(box,get(r.id),r);}}
}
function beginGesture(e){
 if(e.button!==0||gesture||!rendered)return;
 const box=e.target.closest('.frame');if(!box){selectCanvas(null);return;}
 const id=box.dataset.id;box.focus({preventScroll:true});selectCanvas(id);
 const region=$('photos'),bounds=region.getBoundingClientRect();
 const edge=e.target.closest('.resize-handle')?.dataset.edge;
 gesture={id,edge,crop:Boolean(cropEdit?.id===id),cropStart:ArchiCrop.normalize(get(id).crop),pointer:e.pointerId,x:e.clientX,y:e.clientY,sx:rendered.w/bounds.width,sy:rendered.h/bounds.height,base:ArchiCanvas.clone(rendered.frames),frames:ArchiCanvas.clone(rendered.frames),target:null,moved:false};
 region.setPointerCapture(e.pointerId);e.preventDefault();
}
function moveGesture(e){
 const g=gesture;if(!g||e.pointerId!==g.pointer)return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(!g.moved&&Math.hypot(dx,dy)<3)return;
 g.moved=true;
 if(g.crop){
  const c=cropContext();if(c)applyCrop(ArchiCrop.pan(c.r,c.item,imageFit(c.item),g.cropStart,dx*g.sx,dy*g.sy));
 }else if(g.edge){
  const mm=n=>Math.round(n*2)/2;
  g.frames=ArchiCanvas.resize(g.base,g.id,g.edge,mm(dx*g.sx),mm(dy*g.sy),rendered.w,rendered.h);
  drawFrames(g.frames);
  const r=g.frames.find(f=>f.id===g.id);$('canvasHint').textContent=`Resizing: ${Math.round(r.w)} × ${Math.round(r.h)} mm`;
 }else{
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.frame');
  g.target=target&&target.dataset.id!==g.id?target.dataset.id:null;
  for(const f of $('photos').querySelectorAll('.frame')){f.classList.toggle('canvas-target',f.dataset.id===g.target);f.classList.toggle('canvas-dragging',f.dataset.id===g.id);}
 }
}
function endGesture(e,cancel=false){
 const g=gesture;if(!g||e.pointerId!==g.pointer)return;
 gesture=null;const region=$('photos');if(region.hasPointerCapture(e.pointerId))region.releasePointerCapture(e.pointerId);
 if(g.crop){if(cancel)applyCrop(g.cropStart);return;}
 if(!cancel&&g.moved&&g.edge&&ArchiCanvas.changed(g.base,g.frames)){
  remember();manual={w:rendered.w,h:rendered.h,frames:g.frames};render();return;
 }
 if(!cancel&&g.moved&&!g.edge&&g.target){
  remember();manual={w:rendered.w,h:rendered.h,frames:ArchiCanvas.swap(g.base,g.id,g.target)};
  state.selected=state.selected.map(id=>id===g.id?g.target:id===g.target?g.id:id);render();return;
 }
 drawFrames(g.base);
 for(const f of region.querySelectorAll('.frame'))f.classList.remove('canvas-target','canvas-dragging');
 selectCanvas(activeId);
 // Pointer capture can retarget native click/dblclick; recognize two stationary taps ourselves.
 if(!cancel&&!g.moved&&!g.edge){
  const now=performance.now();
  if(lastTap?.id===g.id&&now-lastTap.time<380&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<12){lastTap=null;startCrop(g.id);}
  else lastTap={id:g.id,time:now,x:e.clientX,y:e.clientY};
 }else lastTap=null;
}
const photoRegion=$('photos');
$('removeCanvas').onclick=removeCanvasImage;
$('cropCanvas').onclick=()=>cropEdit?finishCrop(false):startCrop();
$('cropZoom').oninput=e=>changeZoom(Number(e.target.value)/100);
$('cropMinus').onclick=()=>{const c=cropContext();if(c)changeZoom(ArchiCrop.normalize(c.item.crop).zoom-.25);};
$('cropPlus').onclick=()=>{const c=cropContext();if(c)changeZoom(ArchiCrop.normalize(c.item.crop).zoom+.25);};
$('cropReset').onclick=()=>applyCrop(ArchiCrop.normalize());
$('cropCancel').onclick=()=>finishCrop(true);
$('cropDone').onclick=()=>finishCrop(false);
photoRegion.addEventListener('dblclick',e=>{const box=e.target.closest('.frame');if(box)startCrop(box.dataset.id);});
photoRegion.addEventListener('wheel',e=>{
 const c=cropContext();if(!c||!c.box.contains(e.target))return;
 e.preventDefault();const bounds=c.box.getBoundingClientRect();
 const x=(e.clientX-bounds.left)/bounds.width*c.r.w,y=(e.clientY-bounds.top)/bounds.height*c.r.h;
 const factor=Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.003);
 changeZoom(ArchiCrop.normalize(c.item.crop).zoom*factor,x,y);
},{passive:false});
function onCanvasKeydown(e){
 if(e.key==='Escape'&&cropEdit&&!gesture){e.preventDefault();finishCrop(true);return;}
 if(e.defaultPrevented||e.isComposing||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 if(e.key!=='Delete'&&e.key!=='Backspace')return;
 const target=e.target;
 if(!target||target.closest?.('input,textarea,select,[contenteditable],dialog[open]'))return;
 // Only delete when the canvas or its editing toolbar has focus.
 if(!photoRegion.contains(target)&&!target.closest?.('.canvas-actions'))return;
 if(removeCanvasImage())e.preventDefault();
}
document.addEventListener('keydown',onCanvasKeydown);

photoRegion.addEventListener('pointerdown',beginGesture);
photoRegion.addEventListener('pointermove',moveGesture);
photoRegion.addEventListener('pointerup',e=>{moveGesture(e);endGesture(e);});
photoRegion.addEventListener('pointercancel',e=>endGesture(e,true));
photoRegion.addEventListener('lostpointercapture',e=>endGesture(e,true));
photoRegion.addEventListener('focusin',e=>{const f=e.target.closest('.frame');if(f)selectCanvas(f.dataset.id);});
$('undoCanvas').onclick=()=>{
 const previous=history.pop();if(!previous)return;
 manual=previous.manual;state.selected=previous.order;activeId=previous.activeId;for(const [id,crop] of previous.crops||[]){const item=get(id);if(item)item.crop=crop;}render();
};
$('resetCanvas').onclick=()=>{if(!manual)return;remember();manual=null;render();};
function loadImage(src,alt,credit){
 const item={id:'img'+(++serial),src,alt,credit,width:0,height:0};
 return new Promise(resolve=>{const img=new Image();img.onload=()=>{item.width=img.naturalWidth;item.height=img.naturalHeight;resolve(item);};img.onerror=()=>{item.failed=true;resolve(item);};img.src=src;});
}
async function loadFiles(files){
 const selected=Array.from(files).filter(f=>f.type.startsWith('image/'));msg('Loading local images…');
 const added=await Promise.all(selected.map(f=>loadImage(URL.createObjectURL(f),f.name)));
 state.images.push(...added.filter(i=>!i.failed));if(!state.selected.length)autoSelect();else render();
 msg(`${added.filter(i=>!i.failed).length} image(s) imported`);
}
fields.forEach(f=>$(f).addEventListener('input',renderBoard));
$('layout').onchange=e=>setLayout(e.target.value);$('footerMode').onchange=e=>{state.footer=e.target.value;render();};$('margin').onchange=e=>{state.margin=Number(e.target.value);render();};$('qrSize').onchange=e=>{state.qrSize=Number(e.target.value);render();};$('fit').onchange=e=>{state.fit=e.target.value;renderBoard();};
$('files').onchange=e=>{loadFiles(e.target.files);e.target.value='';};
$('auto').onclick=autoSelect;$('clear').onclick=()=>{finishCrop(false);state.selected=[];resetManual();render();};
$('print').onclick=async()=>{finishCrop(false);if(state.format==='custom'&&!ArchiLayout.validCustom($('sideA').valueAsNumber,$('sideB').valueAsNumber)){msg('Correct custom paper dimensions before printing');return;}if(!state.selected.length){msg('Select at least one photo first');return;}if($('url').value&&!$('qr-box').childElementCount){msg('Correct or clear the source URL first');return;}if(state.footerOverflow){msg('Project details overflow — use Extended footer or shorter text');return;}await Promise.all([...$('photos').querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));syncPrintTitle();window.print();};
render();
