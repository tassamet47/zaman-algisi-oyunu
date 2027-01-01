(function(){
'use strict';
var D = window.DATA, KEY = 'zao_v2', MAXP = 6;
var $ = function(id){return document.getElementById(id)};
var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- kayıt ---------- */
function load(){
  try{ var s = JSON.parse(localStorage.getItem(KEY)); if(s && s.history && s.players && s.players.length) return s; }catch(e){}
  return {bestErr:null, bestScore:null, rounds:0, games:0, history:[], players:['Ben']};
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
var S = load();

/* ---------- yardımcılar ---------- */
function fmt(ms){ return (ms/1000).toFixed(2); }
function scoreOf(errMs, realMs){ return Math.round(100*Math.exp(-Math.abs(errMs)/(Math.max(realMs,5000)*0.12))); }
function rankOf(sc){ for(var i=0;i<D.ranks.length;i++) if(sc>=D.ranks[i].min) return D.ranks[i]; return D.ranks[D.ranks.length-1]; }
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function show(id){
  document.querySelectorAll('.screen').forEach(function(s){ s.classList.toggle('active', s.id===id); });
  window.scrollTo(0,0);
}
function dirText(errMs){ return errMs>0 ? 'fazla' : 'az'; }

/* ---------- parçacıklar ---------- */
var cv = $('fx'), cx = cv.getContext('2d'), parts = [], W=0, H=0, dpr = Math.min(window.devicePixelRatio||1, 2);
var ambient = 0, raf = 0;
function resize(){ W=innerWidth; H=innerHeight; cv.width=W*dpr; cv.height=H*dpr; cx.setTransform(dpr,0,0,dpr,0,0); }
addEventListener('resize', resize); resize();
var COLORS = ['#ff3366','#ffffff','#ff7a9c','#ffaa00','#6366f1','#00e5a0'];
function spawn(x,y,vx,vy,life,size,col){ parts.push({x:x,y:y,vx:vx,vy:vy,l:life,m:life,s:size,c:col}); }
function burst(n){
  if(reduce) n = Math.min(n, 30);
  var r = $('orb').getBoundingClientRect(), x = r.left+r.width/2, y = r.top+r.height/2;
  for(var i=0;i<n;i++){
    var a = Math.random()*6.283, sp = 2+Math.random()*9;
    spawn(x,y,Math.cos(a)*sp,Math.sin(a)*sp,50+Math.random()*50,2+Math.random()*5,COLORS[i%COLORS.length]);
  }
  startLoop();
}
function startLoop(){ if(!raf) raf = requestAnimationFrame(tick); }
var oncekiKare = 0;
function tick(n){
  raf = 0; var kt = oncekiKare && n ? Math.min(3, (n-oncekiKare)/16.667) : 1; oncekiKare = n || 0; // parçacıklar ekran hızından bağımsız
  cx.clearRect(0,0,W,H);
  if(ambient>0 && !reduce && parts.length < ambient*40 && Math.random() < kt){
    for(var k=0;k<ambient;k++){
      var side = Math.random();
      spawn(Math.random()*W, side<.5?H+10:-10, (Math.random()-.5)*(1+ambient), (side<.5?-1:1)*(.6+Math.random()*ambient*1.2), 120+Math.random()*120, 1+Math.random()*(2+ambient*2), COLORS[(Math.random()*COLORS.length)|0]);
    }
  }
  for(var i=parts.length-1;i>=0;i--){
    var p = parts[i]; p.x+=p.vx*kt; p.y+=p.vy*kt; p.vx*=Math.pow(.985,kt); p.l-=kt;
    if(p.l<=0){ parts.splice(i,1); continue; }
    cx.globalAlpha = Math.min(1,p.l/p.m*1.4);
    cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x,p.y,p.s,0,6.283); cx.fill();
  }
  cx.globalAlpha = 1;
  if(parts.length || ambient>0) raf = requestAnimationFrame(tick); else oncekiKare = 0;
}

/* ---------- ana ekran ---------- */
var counterT;
function heroCount(){
  var el = $('heroNum'), sec = 30; clearInterval(counterT);
  if(reduce){ el.textContent = sec; return; }
  var t0 = performance.now(), dur = 2200;
  counterT = setInterval(function(){
    var k = Math.min(1,(performance.now()-t0)/dur), e = 1-Math.pow(1-k,3);
    el.textContent = Math.round(sec*e);
    if(k>=1) clearInterval(counterT);
  }, 40);
}
function renderPlayers(){
  var ul = $('chips'); ul.innerHTML = '';
  S.players.forEach(function(n,i){
    var li = document.createElement('li'); li.className='chip';
    li.innerHTML = '<span>'+esc(n)+'</span>';
    if(S.players.length>1){
      var b = document.createElement('button'); b.type='button'; b.textContent='✕'; b.setAttribute('aria-label', n+' adlı oyuncuyu çıkar');
      b.onclick = function(){ S.players.splice(i,1); save(); renderPlayers(); };
      li.appendChild(b);
    }
    ul.appendChild(li);
  });
  $('startBtn').textContent = S.players.length>1 ? 'BAŞLA · '+S.players.length+' OYUNCU' : 'BAŞLA';
}
function addPlayer(e){
  e.preventDefault();
  var inp = $('nameIn'), n = inp.value.trim().replace(/\s+/g,' '), msg = $('addMsg');
  if(!n){ msg.textContent='Önce bir isim yaz.'; return; }
  if(S.players.length>=MAXP){ msg.textContent='En fazla '+MAXP+' oyuncu eklenebilir.'; return; }
  if(S.players.some(function(p){return p.toLocaleLowerCase('tr')===n.toLocaleLowerCase('tr');})){ msg.textContent='Bu isim zaten listede. Farklı bir isim yaz.'; return; }
  S.players.push(n); save(); inp.value=''; msg.textContent=n+' eklendi.'; renderPlayers(); inp.focus();
}
function renderStats(){
  var box = $('stats');
  if(!S.rounds){ box.hidden = true; return; }
  box.hidden = false;
  var g = $('statGrid');
  g.innerHTML = '<div class="st"><small>En yakın tahmin</small><b>'+(S.bestErr==null?'—':S.bestErr.toFixed(2)+' sn')+'</b></div>'+
    '<div class="st"><small>Oynanan tur</small><b>'+S.rounds+'</b></div>'+
    '<div class="st"><small>En iyi puan</small><b>'+(S.bestScore==null?'—':S.bestScore)+'</b></div>';
  var h = $('history'); h.innerHTML = '';
  S.history.slice(-5).reverse().forEach(function(r){
    var d = document.createElement('div'); d.className='h-row';
    d.innerHTML = r.w ? '<span>'+esc(r.d)+' · '+r.n+' oyuncu</span><span>🏆 <b>'+esc(r.w)+'</b></span>'
      : '<span>'+esc(r.d)+' · '+r.n+' tur</span><span>hata '+r.e+' sn · <b>'+r.s+'</b> puan</span>';
    h.appendChild(d);
  });
}

/* ---------- oyun ---------- */
var G = null; // {players[], rounds[], state, t0}
var lastStop = 0, noiseT = 0;
function startGame(){
  G = {players:S.players.slice(), rounds:[], state:'ready', t0:0, el:0};
  show('play'); setRound();
}
// Son turların yönü: hep az ya da hep çok söylüyorsa bir sonraki tura bilgi olarak taşınır
function egilim(){
  if(G.oda || G.players.length>1 || G.rounds.length<2) return '';
  var L = G.rounds.slice(-3), o = L.reduce(function(a,r){ return a+r.guesses[0].err/Math.max(r.el,1000); },0)/L.length, y = Math.round(Math.abs(o)*100);
  if(y<4) return 'Son turlarda tahminlerin dengede. Aynı hızda say.';
  return 'Son turlarda ortalama %'+y+(o<0?' az söyledin. Bu kez biraz fazla söyle.':' fazla söyledin. Bu kez biraz az söyle.');
}
function isabet(){ var n=0; for(var i=G.rounds.length-1;i>=0 && G.rounds[i].guesses[0].sc>=70;i--) n++; return n; }
function setRound(){
  G.state = 'ready';
  document.body.classList.remove('running');
  document.body.dataset.noise = 0; ambient = 0; clearInterval(noiseT);
  $('orb').className='orb idle';
  $('stage').classList.remove('rev');
  $('reveal').hidden = true; $('guess').hidden = true; $('prompt').hidden = false;
  $('finBtn').hidden = true;
  $('roundTag').textContent = 'Tur '+(G.rounds.length+1)+(G.players.length>1?' · '+G.players.length+' oyuncu':'');
  $('prompt').innerHTML = 'Süre <span class="big-t">sınırsız</span>BAŞLA\'ya bas, gözünü kapat ve zihninden say. İstediğin an DUR de.<small>'+(egilim() || D.tips[(G.rounds.length)%D.tips.length])+'</small>';
  var b = $('mainBtn'); b.textContent='BAŞLA'; b.classList.remove('now'); b.disabled=false;
}
function begin(){
  G.state='running'; G.t0 = performance.now();
  document.body.classList.add('running');
  $('prompt').innerHTML = 'Say…<small>Süre gizli. İstediğin an DUR de.</small>';
  var b = $('mainBtn'); b.textContent='DUR'; b.classList.add('now');
  noiseT = setInterval(function(){
    var s = (performance.now()-G.t0)/1000, n = s<15?0:(s<40?1:2);
    if(document.body.dataset.noise != n){ document.body.dataset.noise = n; ambient = n===0?0:(n===1?1:3); if(ambient) startLoop(); }
  }, 500);
}
function stop(){
  G.el = performance.now() - G.t0; lastStop = performance.now();
  G.state='guess'; clearInterval(noiseT);
  document.body.classList.remove('running'); document.body.dataset.noise = 0; ambient = 0;
  if(navigator.vibrate) try{ navigator.vibrate(40); }catch(e){}
  $('prompt').hidden = true;
  var rows = $('guessRows'); rows.innerHTML = '';
  (G.oda?['']:G.players).forEach(function(n,i){
    var r = document.createElement('div'); r.className='g-row';
    r.innerHTML = '<label for="gi'+i+'">'+(G.players.length>1&&!G.oda?esc(n):'Senin tahminin')+'</label><div class="g-in"><input id="gi'+i+'" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="'+(i===G.players.length-1?'done':'next')+'" placeholder="0"><span>sn</span></div>';
    rows.appendChild(r);
  });
  $('guessMsg').textContent = '';
  $('guess').hidden = false;
  var b = $('mainBtn'); b.classList.remove('now'); b.textContent=G.oda?'TAHMİNİ GÖNDER':'SONUCU GÖSTER'; b.disabled=false;
  setTimeout(function(){ var f=$('gi0'); if(f) f.focus({preventScroll:true}); }, 60);
}
function reveal(){
  var real = G.el, guesses = [], bad = null;
  G.players.forEach(function(n,i){
    var v = parseFloat($('gi'+i).value.replace(',','.'));
    if(!isFinite(v) || v<0 || v>86400){ if(bad==null) bad = i; return; }
    var err = v*1000 - real;
    guesses.push({name:n, g:v, err:err, sc:scoreOf(err, real)});
  });
  if(bad!=null){
    $('guessMsg').textContent = (G.players.length>1 ? G.players[bad]+' için ' : '')+'geçerli bir sayı yaz (örn. 24,5).';
    $('gi'+bad).focus(); return;
  }
  ac(real, guesses);
}
function ac(real, guesses){
  var min = Math.min.apply(null, guesses.map(function(x){return Math.abs(x.err);}));
  guesses.forEach(function(x){ x.win = Math.abs(Math.abs(x.err)-min) < 5; });
  G.rounds.push({el:real, guesses:guesses});
  G.state='reveal';
  var solo = guesses.length===1 && !G.oda, s = guesses[0];
  S.rounds++;
  var benim = G.oda ? (guesses.filter(function(x){return x.id===oda.ben && x.g!=null;})[0]||{err:Infinity}) : null, enIyi = G.oda ? Math.abs(benim.err) : min;
  if(isFinite(enIyi) && (S.bestErr==null || enIyi/1000 < S.bestErr)) S.bestErr = enIyi/1000;
  save();
  $('guess').hidden = true; $('stage').classList.add('rev');
  $('orb').className='orb burst';
  $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
  var best = Math.max.apply(null, guesses.map(function(x){return x.sc;}));
  burst(best>=80?90:50);
  if(!reduce){ document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); }
  if(navigator.vibrate) try{ navigator.vibrate(best>=80?[40,40,80]:60); }catch(e){}
  $('rvReal').textContent = (real/1000).toFixed(2)+' SN';
  var list = $('rvList'); list.innerHTML = '';
  if(solo){
    $('rvTop').innerHTML = 'SEN <span class="rv-you">'+s.g.toFixed(1).replace('.',',')+'</span> SANİYE DÜŞÜNDÜN,';
    $('rvDiff').textContent = Math.abs(s.err)<50 ? fmt(Math.abs(s.err))+' sn fark. İnanılmaz!' : fmt(Math.abs(s.err))+' sn '+dirText(s.err)+' söyledin';
    $('rvScore').textContent = s.sc; $('rvScoreBox').hidden = false; var is = isabet(); if(is>1) $('rvDiff').textContent += ' · üst üste '+is+' isabet';
  }else{
    $('rvTop').textContent = 'HERKES TAHMİNİNİ YAZDI,';
    var ws = guesses.filter(function(x){return x.win;}).map(function(x){return x.name;});
    $('rvDiff').textContent = ws.length>1 ? 'Berabere: '+ws.join(' & ') : '🏆 '+ws[0]+' kazandı';
    $('rvScoreBox').hidden = true;
    guesses.slice().sort(function(a,b){return Math.abs(a.err)-Math.abs(b.err);}).forEach(function(x){
      var d = document.createElement('div'); d.className='rv-row'+(x.win?' win':'');
      d.innerHTML = '<span>'+(x.win?'🏆 ':'')+esc(x.name)+'</span>'+(x.g==null?'<span>yazmadı</span><span></span>':'<span>'+x.g.toFixed(1).replace('.',',')+' sn</span><span>'+fmt(Math.abs(x.err))+' sn '+dirText(x.err)+'</span>');
      list.appendChild(d);
    });
  }
  $('reveal').hidden = false;
  var b = $('mainBtn'), misafir = G.oda && !oda.ev; b.disabled = misafir; b.textContent = misafir ? 'SONRAKİ TUR BEKLENİYOR' : 'SONRAKİ TUR';
  $('finBtn').hidden = misafir;
}
function finish(){
  var R = G.rounds, n = G.players.length, f = {rounds:R.length, players:G.players, solo:n===1 && !G.oda};
  var now = new Date(), dstr = now.getDate()+'.'+(now.getMonth()+1);
  if(G.oda && oda.ev){ oda.yolla('bitir'); }
  if(G.oda){ G.state='bitti'; oda.oyun(0); }
  if(f.solo){
    var avg = Math.round(R.reduce(function(a,r){return a+r.guesses[0].sc;},0)/R.length);
    var avgErr = R.reduce(function(a,r){return a+Math.abs(r.guesses[0].err);},0)/R.length;
    var rec = (S.bestScore==null || avg>S.bestScore) && S.games>0 && R.length>=1;
    if(S.bestScore==null || avg>S.bestScore) S.bestScore = avg;
    S.games++; S.history.push({d:dstr, n:R.length, s:avg, e:fmt(avgErr)});
    f.avg = avg; f.avgErr = avgErr; f.rec = rec;
    var rk = rankOf(avg);
    $('cardTop').textContent = 'ZAMAN ALGI PUANIN';
    $('resScore').textContent = avg; $('resTitle').textContent = rk.title; $('rankLine').textContent = rk.line;
    $('avgErr').textContent = fmt(avgErr)+' sn'; $('badge').hidden = !rec;
    var box = $('rounds'); box.innerHTML='';
    R.slice(-8).forEach(function(r,i){
      var x = r.guesses[0], d = document.createElement('div'); d.className='rd';
      d.innerHTML = '<span>Tur '+(R.length-Math.min(8,R.length)+i+1)+'</span><div class="bar"><i style="width:'+x.sc+'%"></i></div><span>'+(x.err<0?'−':'+')+fmt(Math.abs(x.err))+' sn</span>';
      box.appendChild(d);
    });
    $('soloRes').hidden = false; $('multiRes').hidden = true;
    $('resKicker').textContent = R.length+' tur tamam';
  }else{
    var st = G.players.map(function(nm,i){
      var w=0, te=0, k=0; R.forEach(function(r){ var x=G.oda?r.guesses.filter(function(q){return q.name===nm;})[0]:r.guesses[i]; if(!x) return; k++; if(x.win) w++; te+=Math.abs(x.err); });
      return {name:nm, wins:w, avgErr:te/Math.max(1,k)};
    }).sort(function(a,b){ return b.wins-a.wins || a.avgErr-b.avgErr; });
    var top = st.filter(function(x){ return x.wins===st[0].wins && Math.abs(x.avgErr-st[0].avgErr)<5; });
    f.board = st; f.winners = top.map(function(x){return x.name;});
    S.games++; S.history.push({d:dstr, n:n, w:f.winners.join(' & ')});
    $('cardTop').textContent = 'ZAMAN ALGISI KAPIŞMASI';
    $('mTitle').textContent = top.length>1 ? 'Berabere: '+f.winners.join(' & ') : st[0].name+' kazandı!';
    $('mLine').textContent = top.length>1 ? 'Zihinsel saatleriniz birbirine çok yakın.' : 'Zamanı en iyi hisseden o: ortalama '+fmt(st[0].avgErr)+' sn hata.';
    var bd = $('board'); bd.innerHTML='';
    st.forEach(function(x,i){
      var d = document.createElement('div'); d.className='b-row'+(top.indexOf(x)>=0?' win':'');
      d.innerHTML = '<span class="pos">'+(i+1)+'</span><span class="nm">'+esc(x.name)+'</span><span>'+x.wins+' tur</span><span>±'+fmt(x.avgErr)+' sn</span>';
      bd.appendChild(d);
    });
    $('soloRes').hidden = true; $('multiRes').hidden = false;
    $('resKicker').textContent = R.length+' tur · '+n+' oyuncu';
  }
  $('cardLvl').textContent = R.length+' tur';
  S.history = S.history.slice(-30); save();
  G.final = f;
  document.body.classList.remove('running'); ambient=0; clearInterval(noiseT);
  $('toast').textContent='';
  show('result');
  if(f.solo ? f.avg>=60 : true) setTimeout(function(){burst2()},300);
  renderStats();
}
function burst2(){ if(reduce) return; for(var i=0;i<80;i++){ var a=Math.random()*6.283, sp=2+Math.random()*7; spawn(W/2,H*0.3,Math.cos(a)*sp,Math.sin(a)*sp-2,60+Math.random()*50,2+Math.random()*4,COLORS[i%COLORS.length]); } startLoop(); }

/* ---------- paylaş ---------- */
function shareText(){
  var f = G.final, url = location.href.split('#')[0];
  if(f.solo) return '⏱️ Zaman Algı Puanım: '+f.avg+'/100 ('+rankOf(f.avg).title+')\n'+f.rounds+' turda kronometresiz süre tahmin ettim, ortalama hata '+fmt(f.avgErr)+' sn. Sen kaç sn hata yaparsın?\n'+url;
  return '⏱️ Zaman Algısı Kapışması: '+(f.winners.length>1?'Berabere ('+f.winners.join(' & ')+')':f.winners[0]+' kazandı')+'!\n'+f.board.map(function(x,i){return (i+1)+'. '+x.name+' · ±'+fmt(x.avgErr)+' sn';}).join('\n')+'\nSen kaç sn hata yaparsın?\n'+url;
}
function drawCard(){
  var c = document.createElement('canvas'); c.width=1080; c.height=1350; var x = c.getContext('2d'), f=G.final;
  x.fillStyle='#000'; x.fillRect(0,0,1080,1350);
  var g = x.createRadialGradient(540,430,20,540,430,520); g.addColorStop(0,'rgba(255,51,102,.55)'); g.addColorStop(1,'rgba(255,51,102,0)');
  x.fillStyle=g; x.fillRect(0,0,1080,1350);
  x.textAlign='center'; x.fillStyle='#ff7a9c'; x.font='700 34px "JetBrains Mono",monospace';
  x.fillText(f.solo?'ZAMAN ALGI PUANIM · '+f.rounds+' TUR':'ZAMAN ALGISI KAPIŞMASI · '+f.rounds+' TUR', 540, 130);
  if(f.solo){
    var og = x.createRadialGradient(480,340,10,540,420,200); og.addColorStop(0,'#fff'); og.addColorStop(.5,'#ff7a9c'); og.addColorStop(1,'#ff3366');
    x.fillStyle=og; x.beginPath(); x.arc(540,420,190,0,6.283); x.fill();
    x.fillStyle='#000'; x.font='700 190px "JetBrains Mono",monospace'; x.fillText(f.avg,540,485);
    x.fillStyle='#fff'; x.font='900 72px "Unbounded",sans-serif'; x.fillText(rankOf(f.avg).title,540,760);
    x.fillStyle='#a8a8b3'; x.font='500 36px "Space Grotesk",sans-serif'; x.fillText('Ortalama hata '+fmt(f.avgErr)+' sn',540,830);
    G.rounds.slice(-5).forEach(function(r,i){
      var q=r.guesses[0], y=920+i*70; x.textAlign='left'; x.fillStyle='#a8a8b3'; x.font='500 34px "JetBrains Mono",monospace'; x.fillText('Tur '+(G.rounds.length-Math.min(5,G.rounds.length)+i+1),170,y);
      x.fillStyle='#22222a'; x.fillRect(330,y-26,420,22); x.fillStyle='#ff3366'; x.fillRect(330,y-26,420*q.sc/100,22);
      x.textAlign='right'; x.fillStyle='#fff'; x.fillText((q.err<0?'−':'+')+fmt(Math.abs(q.err))+' sn',910,y);
    });
  }else{
    x.font='120px sans-serif'; x.fillText('🏆',540,330);
    x.fillStyle='#fff'; x.font='900 56px "Unbounded",sans-serif';
    x.fillText(f.winners.length>1?'Berabere!':f.winners[0].slice(0,14),540,470);
    x.fillStyle='#ff3366'; x.font='700 40px "Space Grotesk",sans-serif'; x.fillText(f.winners.length>1?f.winners.join(' & ').slice(0,30):'kazandı!',540,540);
    f.board.forEach(function(q,i){
      var y=680+i*82; x.textAlign='left'; x.fillStyle='#a8a8b3'; x.font='700 36px "JetBrains Mono",monospace'; x.fillText((i+1)+'.',130,y);
      x.fillStyle='#fff'; x.font='700 38px "Space Grotesk",sans-serif'; x.fillText(q.name,200,y);
      x.textAlign='right'; x.fillStyle='#ff7a9c'; x.font='500 34px "JetBrains Mono",monospace'; x.fillText('±'+fmt(q.avgErr)+' sn',950,y);
    });
  }
  x.textAlign='center'; x.fillStyle='#ff3366'; x.font='700 40px "Space Grotesk",sans-serif'; x.fillText('Sen kaç sn hata yaparsın?',540,1230);
  x.fillStyle='#8a8a96'; x.font='500 28px "JetBrains Mono",monospace'; x.fillText('hergun1site · Zaman Algısı Oyunu',540,1290);
  return c;
}
function toast(msg, wa){
  var t = $('toast'); t.textContent = msg;
  if(wa){ t.appendChild(document.createTextNode(' ')); var a=document.createElement('a'); a.href='https://wa.me/?text='+encodeURIComponent(wa); a.target='_blank'; a.rel='noopener'; a.textContent="WhatsApp'ta gönder"; a.style.color='#fff'; t.appendChild(a); }
}
function share(){
  var url = location.href.split('#')[0], txt = shareText().replace(url,'').trim();
  HG1X.share({ heading:'Sonucunu paylaş', title:'Zaman Algısı Oyunu', text:txt, url:url, filename:'zaman-algisi.png',
    image:function(){ var f=document.fonts&&document.fonts.ready||Promise.resolve(); return f.then(function(){ return new Promise(function(r){ drawCard().toBlob(r,'image/png'); }); }); } });
}
function download(){
  drawCard().toBlob(function(b){
    var a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='zaman-algisi-kartim.png';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
    toast('Kart indirildi.');
  });
}

/* ---------- olaylar ---------- */
/* ---------- uzaktan birlikte ---------- */
// Süreyi odayı kuran seçer, herkesin kendi telefonunda aynı uzunlukta akar: bağlantı gecikmesi kimseye avantaj vermez.
var oda = new Oda({ on:'zaman', max:12, isim:'Zaman Algısı', baslik:'Uzaktan birlikte', acik:'Odayı kur, linki gönder. Aynı süre herkesin telefonunda akar, en yakın tahmin kazanır.', davet:'Aynı süreyi hepiniz tahmin edeceksiniz. Adını yaz, gir.',
  renk:{zemin:'#211d27',yazi:'#ece7ea',ana:'#ff3366',anay:'#17141b',alan:'#332c3c',perde:'rgba(10,8,13,.72)',kose:'22px',font:"'Space Grotesk',system-ui,sans-serif",bas:"800 23px/1.2 'Unbounded','Space Grotesk',sans-serif"} });
var OT = null, oz = [], ses = null; // OT: kuranın tuttuğu tur {no, ms, T:{id:tahmin}}
function sonra(f,ms){ oz.push(setTimeout(f,ms)); } function sil(){ oz.forEach(clearTimeout); oz=[]; }
function bip(f){ try{ ses = ses || new (window.AudioContext||webkitAudioContext)(); ses.resume(); var o=ses.createOscillator(), g=ses.createGain(), t=ses.currentTime; o.frequency.value=f; g.gain.setValueAtTime(.18,t); g.gain.exponentialRampToValueAtTime(.001,t+.45); o.connect(g).connect(ses.destination); o.start(t); o.stop(t+.5); }catch(e){} }
function odaTurKur(){ var no = G && G.oda && G.state==='reveal' ? OT.no+1 : 1, ms = Math.round(4000+Math.pow(Math.random(),1.4)*26000); OT = {no:no, ms:ms, T:{}, kim:oda.varlar.map(function(o){return o.id;})}; oda.oyun(1); var v={no:no, ms:ms}; oda.yolla('tur',v); odaTur(v); }
function odaTur(v){
  sil(); oda.pencereKapat(); if(v.no===1 || !G || !G.oda) G = {oda:1, players:[], rounds:[], state:'ready', t0:0, el:0};
  G.no = v.no; G.ms = v.ms; show('play'); setRound(); G.state='say'; $('roundTag').textContent='Tur '+v.no+' · '+oda.varlar.length+' oyuncu';
  var b=$('mainBtn'); b.disabled=true; b.textContent='HAZIR OL';
  [3,2,1].forEach(function(k,i){ sonra(function(){ $('prompt').innerHTML='Süre başlıyor <span class="big-t">'+k+'</span><small>Gözünü kapat, içinden say. Ses gelince biter.</small>'; }, i*900); });
  sonra(function(){ bip(660); begin(); b.textContent='SAY…'; b.classList.remove('now'); b.disabled=true; $('prompt').innerHTML='Say…<small>Süre kendiliğinden bitecek, ses duyacaksın.</small>'; sonra(function(){ bip(440); stop(); G.el=v.ms; $('guessMsg').textContent='30 saniyen var.'; if(oda.ev) sonra(odaAc, 31000); sonra(function(){ if(G&&G.state==='guess') odaGonder(1); }, 30000); }, v.ms); }, 2700);
}
function odaGonder(zorla){ var v=parseFloat($('gi0').value.replace(',','.')); if(!isFinite(v)||v<0||v>86400){ if(!zorla){ $('guessMsg').textContent='Geçerli bir sayı yaz (örn. 24,5).'; $('gi0').focus(); return; } v=null; }
  G.state='bekle'; $('gi0').blur(); $('gi0').disabled=true; $('guessMsg').textContent='Tahminin gitti. Diğerleri bekleniyor.'; var b=$('mainBtn'); b.disabled=true; b.textContent='BEKLENİYOR'; var m={no:G.no,g:v}; if(oda.ev) odaTahmin(m,'h'); else oda.yolla('tahmin',m); }
function odaTahmin(m,id){ if(!OT||m.no!==OT.no||OT.acildi) return; OT.T[id]=typeof m.g==='number'&&isFinite(m.g)?m.g:null; odaBak(); }
function odaBak(){ if(OT && !OT.acildi && G && G.state==='bekle' && OT.kim.every(function(id){ return id in OT.T || !(oda.kisi(id)||{}).var; })) odaAc(); }
function odaAc(){ if(!OT||OT.acildi||!G||!G.oda) return; if(G.state==='guess') odaGonder(1); if(OT.acildi) return; OT.acildi=1; var L=OT.kim.map(function(id){ var o=oda.kisi(id); return o?[id,o.ad,OT.T[id]==null?null:OT.T[id]]:null; }).filter(Boolean); OT.son={no:OT.no,ms:OT.ms,L:L}; oda.yolla('ac',OT.son); odaGoster(OT.son); }
function odaGoster(v){ if(!G||!G.oda){ G={oda:1,players:[],rounds:[],state:'bekle',t0:0,el:0}; show('play'); setRound(); } sil(); clearInterval(noiseT); document.body.classList.remove('running'); $('prompt').hidden=true; G.no=v.no; v.L.forEach(function(x){ if(G.players.indexOf(x[1])<0) G.players.push(x[1]); }); ac(v.ms, v.L.map(function(x){ var e=x[2]==null?v.ms:x[2]*1000-v.ms; return {id:x[0],name:x[1],g:x[2],err:e,sc:scoreOf(e,v.ms)}; })); }
function odaCik(t){ sil(); OT=null; if(G&&G.oda){ ambient=0; clearInterval(noiseT); document.body.classList.remove('running'); document.body.dataset.noise=0; $('mainBtn').disabled=false; if(!$('result').classList.contains('active')){ G=null; show('home'); } } if(t) oda.bildir(t,4000); }
oda.dinle('basla', odaTurKur).dinle('tur', odaTur).dinle('tahmin', odaTahmin).dinle('ac', odaGoster).dinle('bitir', function(){ if(G&&G.oda&&G.rounds.length) finish(); })
  .dinle('cikti', function(id,o,tam){ oda.bildir(o.ad+(tam?' çıktı':' koptu, dönebilir')); odaBak(); }).dinle('geri', function(id){ if(OT&&OT.son&&OT.acildi&&oda.oyunda) oda.yolla('ac',OT.son,id); })
  .dinle('bitti', function(n){ odaCik(n==='ev'?'Odayı kuran çıktı':'Bağlantı kurulamadı'); });
$('odaBtn').onclick = function(){ oda.pencere(); }; if(Oda.link()) oda.pencere(Oda.link());
window.G = { ready:true, oda:oda, get g(){ return G; }, get OT(){ return OT; } };

$('startBtn').onclick = startGame;
$('againBtn').onclick = function(){ if(oda.kod) oda.pencere(); else startGame(); };
$('addForm').addEventListener('submit', addPlayer);
$('homeBtn').onclick = function(){ if(oda.kod) oda.kapat(); document.body.dataset.noise=0; show('home'); renderStats(); heroCount(); };
$('quitBtn').onclick = function(){ if(oda.kod){ sil(); OT=null; oda.kapat(); $('mainBtn').disabled=false; } ambient=0; clearInterval(noiseT); document.body.classList.remove('running'); document.body.dataset.noise=0; G=null; show('home'); };
$('shareBtn').onclick = share;
$('dlBtn').onclick = download;
$('finBtn').onclick = finish;
$('resetBtn').onclick = function(){ if(confirm('Tüm kayıtların silinsin mi?')){ S={bestErr:null,bestScore:null,rounds:0,games:0,history:[],players:S.players}; save(); renderStats(); } };
var mb = $('mainBtn');
mb.addEventListener('pointerdown', function(e){ if(G && !G.oda && G.state==='running'){ e.preventDefault(); stop(); } });
mb.addEventListener('click', function(){
  if(!G || performance.now()-lastStop<700) return;
  if(G.oda){ if(G.state==='guess') odaGonder(); else if(G.state==='reveal' && oda.ev) odaTurKur(); return; }
  if(G.state==='ready') begin();
  else if(G.state==='running') stop();
  else if(G.state==='guess') reveal();
  else if(G.state==='reveal') setRound();
});
$('guess').addEventListener('submit', function(e){ e.preventDefault(); });
$('guess').addEventListener('keydown', function(e){
  if(e.key!=='Enter') return; e.preventDefault();
  var ins = Array.prototype.slice.call(document.querySelectorAll('#guessRows input')), i = ins.indexOf(e.target);
  if(i>=0 && i<ins.length-1) ins[i+1].focus(); else if(G.oda) odaGonder(); else reveal();
});
document.addEventListener('keydown', function(e){
  if(e.code==='Space' && G && $('play').classList.contains('active') && G.state!=='guess' && ['BUTTON','INPUT','A'].indexOf(document.activeElement.tagName)<0){ e.preventDefault(); mb.click(); }
});

renderPlayers(); renderStats(); heroCount();
document.body.dataset.noise = 0;
})();
