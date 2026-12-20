(function(root){
 'use strict';
 function projectFilename(title){
  // ArchDaily convention: Project name / Architecture firm.
  const project=String(title||'').split(/\s+\/\s+/u)[0]
   .normalize('NFKD').replace(/\p{M}/gu,'')
   .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu,'$1 $2')
   .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu,'$1 $2');
  const words=project.match(/[\p{L}\p{N}]+/gu)||[];
  const camel=words.map((word,i)=>{
   const w=word.toLowerCase();return i?w.charAt(0).toUpperCase()+w.slice(1):w;
  }).join('');
  return camel||'untitledProject';
 }
 root.ArchiFilename={projectFilename};
 if(typeof module!=='undefined')module.exports=root.ArchiFilename;
})(typeof globalThis!=='undefined'?globalThis:this);
