/* Tam 3 saniye: kronometreyi 3,00'da durdurma modu. Kayıt: zao_uc */
(function(){
'use strict';
var $=function(i){return document.getElementById(i)}, K='zao_uc', HEDEF=3000, S={n:0,acik:null,kapali:null,kapat:0};
try{ Object.assign(S, JSON.parse(localStorage.getItem(K))||{}); }catch(e){}
var t0=0, raf=0, bekle=0;
function yaz(ms){ $('ucSaat').textContent=(Math.floor(ms/10+.0001)/100).toFixed(2).replace('.',','); }
function rekor(){ var r=S.kapat?S.kapali:S.acik; $('ucRekor').textContent=r==null?'':(r===0?'Rekorun: tam 3,00':'Rekorun: '+(r/1000).toFixed(2).replace('.',',')+' sn fark'); }
function mod(){ $('ucKapat').textContent=S.kapat?'Saati aç':'Saati kapat, zorlaştır'; rekor(); }
function kayit(){ try{ localStorage.setItem(K,JSON.stringify(S)); }catch(e){} }
function don(){ if(!t0)return; var g=performance.now()-t0; if(!S.kapat) yaz(g); if(g>15000){ t0=0; $('uc').classList.remove('gizli'); $('ucSoz').textContent='Çok geçti. Yeniden dene.'; $('ucBas').textContent='BAŞLA'; $('ucKapat').disabled=false; yaz(0); return; } raf=requestAnimationFrame(don); }
function bas(ts){
  if(bekle && ts<bekle) return;
  if(!t0){ t0=ts; yaz(0); $('uc').classList.toggle('gizli',!!S.kapat); $('uc').classList.remove('tam'); $('ucSoz').textContent=S.kapat?'İçinden say.':'3,00 olunca bas.'; $('ucBas').textContent='DUR'; $('ucKapat').disabled=true; raf=requestAnimationFrame(don); return; }
  var g=Math.floor((ts-t0)/10+.0001)*10, f=g-HEDEF, a=Math.abs(f), k=S.kapat?'kapali':'acik', yeni=S[k]==null||a<S[k]; t0=0; cancelAnimationFrame(raf); bekle=ts+350; S.n++; if(yeni) S[k]=a; kayit();
  $('uc').classList.remove('gizli'); $('uc').classList.toggle('tam',a===0); yaz(g); var y=(a/1000).toFixed(2).replace('.',',');
  $('ucSoz').textContent=a===0?'Tam 3 saniye!':y+' sn '+(f<0?'erken':'geç')+' bastın.'+(yeni&&S.n>1?' Yeni rekor.':''); $('ucBas').textContent='BİR DAHA'; $('ucKapat').disabled=false; rekor(); if(a===0&&navigator.vibrate) navigator.vibrate(60);
}
function ac(){ document.querySelectorAll('.screen').forEach(function(s){ s.classList.toggle('active',s.id==='uc'); }); scrollTo(0,0); mod(); }
function kapat(){ t0=0; cancelAnimationFrame(raf); $('uc').classList.remove('gizli','tam'); yaz(0); $('ucSoz').textContent='Tam 3 saniyede durdur.'; $('ucBas').textContent='BAŞLA'; $('ucKapat').disabled=false; $('homeBtn').click(); if(location.hash==='#3') history.replaceState(null,'',location.pathname+location.search); }
$('ucAc').onclick=ac; $('ucCik').onclick=kapat; $('ucKapat').onclick=function(){ S.kapat=S.kapat?0:1; kayit(); mod(); };
$('ucBas').addEventListener('pointerdown',function(e){ e.preventDefault(); bas(e.timeStamp); });
$('ucBas').addEventListener('click',function(e){ if(e.detail===0) bas(e.timeStamp); });
if(location.hash==='#3') ac();
})();
