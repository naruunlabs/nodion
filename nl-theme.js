/* 나른랩스 · 기념일 테마 (2026-12-14 · 완수님: 지금 디자인은 그대로 두고 특정 날에 분위기만 갈아입힌다)
   킥마스터 · 품새마스터 · 점프마스터가 이 파일 하나를 같이 쓴다.

   ◆ 켜지는 때: 아래 THEMES 의 from~to(월일) 동안 저절로. 끝나면 저절로 평소 화면.
     그 전에 미리 보기 = 주소 끝에 ?theme=xmas · 관장님이 끄기 = 설정 창 '기념일 꾸미기'
   ◆ 지키는 것: 자리 · 글씨 크기 · 시작/중지 색 · 청/홍 색 · 판정은 안 건드린다.
     가운데(아이 자리)에는 아무것도 안 놓고, 진행 중에는 큰 장식과 눈을 숨긴다.
   ◆ 여기서 탈이 나도 프로그램은 그대로 돈다(전부 try 안 · 그림만 더하는 파일).
   ◆ 새 테마를 만들 때: THEMES 에 한 묶음을 더한다. 음력 명절은 해마다 날짜를 적는다(dates). */
(function(){
  'use strict';
  var me=document.currentScript, app=(me&&me.getAttribute('data-app'))||'';
  var svg=function(w,h,s){ return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">'+s+'</svg>'); };

  function pine(){
    var d='',x; for(x=0;x<=120;x+=5) d+='M'+x+' 7l-5 '+(9+(x*7)%5)+'M'+x+' 7l5 '+(10+(x*5)%6)+'M'+x+' 8l-1-9';
    var b=function(cx,c){ return '<circle cx="'+cx+'" cy="21" r="7" fill="'+c+'"/><circle cx="'+(cx-2)+'" cy="18.5" r="2" fill="#fff" opacity=".8"/>'; };
    return '<path d="'+d+'" stroke="#0f4a30" stroke-width="3.6"/><path d="'+d+'" transform="translate(2 1)" stroke="#2f9160" stroke-width="1.7"/>'+b(20,'#e3483f')+b(60,'#f2b927')+b(100,'#4fb4ee');
  }
  /* 격파물 = 선물 상자 (송판과 같은 입체 느낌 · 흰 테두리) */
  var GIFT='<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#f4525a"/><stop offset="1" stop-color="#b3141f"/></linearGradient><linearGradient id="b" x2="0" y2="1"><stop stop-color="#ffe89a"/><stop offset="1" stop-color="#e6a21a"/></linearGradient></defs>'
    +'<g stroke="#fff" stroke-width="12" stroke-linejoin="round" fill="#fff"><path d="M24 92h252v46H24zM38 138h224v118H38z"/><path d="M150 90C112 96 66 82 74 48s62-18 76 42c14-60 68-76 76-42s-38 48-76 42z"/></g>'
    +'<path fill="url(#a)" d="M38 138h224v118H38z"/><path fill="#8f0f18" d="M38 138h224v14H38z" opacity=".55"/><path fill="url(#a)" d="M24 92h252v46H24z"/><path fill="#fff" opacity=".35" d="M30 97h240v7H30z"/>'
    +'<path fill="url(#b)" d="M130 92h40v164h-40z"/><path fill="#fff" opacity=".4" d="M135 97h7v154h-7z"/>'
    +'<g fill="url(#b)" stroke="#b97a08" stroke-width="3"><path d="M150 90C112 96 66 82 74 48s62-18 76 42z"/><path d="M150 90c38 6 84-8 76-42s-62-18-76 42z"/><circle cx="150" cy="88" r="15"/></g>'
    +'<g fill="none" stroke="#b97a08" stroke-width="4" stroke-linecap="round"><path d="M134 80q-22-26-42-26M166 80q22-26 42-26"/></g>';
  var TREE='<path fill="#6b4a2b" d="M98 206h24v30H98z"/><path fill="#1f7a4d" d="m110 14 54 74h-22l42 58h-26l44 62H18l44-62H36l42-58H56z"/><path fill="#15603b" d="m110 14 54 74h-22l42 58h-26l44 62h-92z" opacity=".7"/>'
    +'<g fill="none" stroke="#fff3cf" stroke-width="5" stroke-linecap="round"><path d="M72 88q38 18 74-4"/><path d="M52 146q58 24 114-6"/><path d="M34 198q76 22 150-2"/></g>'
    +'<path fill="#ffce3a" stroke="#fff" stroke-width="3" d="m110 0 7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2z"/>'
    +'<g stroke="#fff" stroke-width="2"><circle cx="92" cy="112" r="8" fill="#e3483f"/><circle cx="136" cy="122" r="8" fill="#f2b927"/><circle cx="76" cy="176" r="8" fill="#4fb4ee"/><circle cx="122" cy="178" r="8" fill="#e3483f"/><circle cx="164" cy="180" r="8" fill="#f2b927"/></g>'
    +'<g><path fill="#b3202c" d="M186 190h52v46h-52z"/><path fill="#f7f1e4" d="M207 190h10v46h-10z"/><path d="M212 190q-20-2-17-14t17 14q14-26 18-14t-18 14z" fill="none" stroke="#f7f1e4" stroke-width="5"/><path fill="#2f62b5" d="M4 202h48v34H4z"/><path fill="#f2b927" d="M4 214h48v8H4z"/></g>';

  var THEMES={
    xmas:{ name:'크리스마스', from:1201, to:1231, hello:'메리 크리스마스!', accent:'#b3202c', line:'#f7f1e4',
      edge:svg(120,34,pine()), corner:svg(242,238,TREE), fall:'snow',
      trim:svg(24,10,'<path fill="#f7f1e4" d="M0 0h24v10H0z"/><path fill="#1f7a4d" d="m6 1 4 4-4 4-4-4z"/><path fill="#c3303a" d="m18 1 4 4-4 4-4-4z"/>'),
      target:{src:svg(300,268,GIFT), ratio:268/300, bits:['#e23b44','#ffd75a','#f7f1e4','#2f9160']} }
  };

  var OFF='nl_theme_off', api=window.NLTheme={id:null, target:null, themes:THEMES}, box=null;
  var off=function(){ try{ return localStorage.getItem(OFF)==='1'; }catch(e){ return false; } };
  function pick(d){
    var q=null; try{ q=new URLSearchParams(location.search).get('theme'); }catch(e){}
    if(q) return THEMES[q]?q:null;                       // 미리 보기 (?theme=off 면 평소 화면)
    if(off()) return null;
    d=d||new Date(); var md=(d.getMonth()+1)*100+d.getDate(), ymd=d.getFullYear()*10000+md, k, t;
    for(k in THEMES){ t=THEMES[k];
      if(t.dates ? t.dates.some(function(r){ return ymd>=r[0]&&ymd<=r[1]; }) : (md>=t.from&&md<=t.to)) return k; }
    return null;
  }
  api.pick=pick;

  function css(t){
    return '#nlTheme{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}'
      +'#nlTheme .e{position:absolute;left:0;right:0;top:0;height:clamp(14px,2.5vh,22px);background:url("'+t.edge+'") 0 0/auto 100% repeat-x}'
      +'#nlTheme .c{position:absolute;right:14px;bottom:54px;height:min(25vh,210px);transition:opacity .4s}'
      +'#nlTheme .f{position:absolute;top:-4%;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(70,100,140,.35);animation:nlFall linear infinite}'
      +'@keyframes nlFall{from{transform:translate3d(0,0,0)}50%{transform:translate3d(14px,54vh,0)}to{transform:translate3d(-6px,108vh,0)}}'
      +'#nlTheme.play .c{opacity:0}#nlTheme.play .f{display:none}'
      +'@media (max-height:560px),(max-width:900px){#nlTheme .c{display:none}}'
      +'@media (prefers-reduced-motion:reduce){#nlTheme .f{display:none}}'
      +'body.nl-theme .choice.on,body.nl-theme .choice[aria-pressed="true"],html body.nl-theme.hud-v21.akm-ui .game-btn#m_drillhome.active,html body.nl-theme.hud-v21.akm-ui .game-btn#m_balloon.active,html body.nl-theme.hud-v21.akm-ui .game-btn#m_speed.active,html body.nl-theme.hud-v21.akm-ui .game-btn#m_sparring.active,html body.nl-theme.hud-v21.akm-ui .game-btn#m_group.active{background:url("'+t.trim+'") 0 100%/auto 7px repeat-x,linear-gradient(90deg,'+t.accent+' 45%,rgba(0,0,0,.25)) !important;border-left-color:'+t.line+' !important}'
      +'html body.nl-theme.hud-v21.akm-ui #modeBadge::before,html body.nl-theme.hud-v21.akm-ui #modeBadge::after{background:url("'+t.trim+'") 0 50%/auto 9px repeat-x !important;height:9px !important;box-shadow:none !important}'
      +'body.nl-theme #drillResult.final-result::before,body.nl-theme #p2ResultKicker::before,body.nl-theme #mResult .m-box::before,body.nl-theme #result::before{content:"'+t.hello+'";display:block;box-sizing:border-box;width:fit-content;margin:0 auto 12px;padding:7px 18px 14px;font-size:clamp(17px,2.6vh,24px);font-weight:900;line-height:1.2;text-align:center;color:#fff;background:url("'+t.trim+'") 0 100%/auto 7px repeat-x,'+t.accent+'}';
  }
  function playing(){
    if(app==='kick') return document.body.classList.contains('playing-ui');
    var l=document.getElementById('lobby'); return !!(l && l.hidden);
  }
  function apply(){
    var id=pick(), t=THEMES[id]||null;
    if(id!==api.id){
      api.id=id; api.target=null;
      var st=document.getElementById('nlThemeCss'); if(st) st.remove();
      if(box){ box.remove(); box=null; }
      document.body.classList.toggle('nl-theme',!!t);
      if(t){
        st=document.createElement('style'); st.id='nlThemeCss'; st.textContent=css(t); document.head.appendChild(st);
        box=document.createElement('div'); box.id='nlTheme'; box.setAttribute('aria-hidden','true');
        var h='<div class="e"></div><img class="c" alt="" src="'+t.corner+'">', i, n=24;
        if(t.fall) for(i=0;i<n;i++){ var s=6+i*5%8, side=i%3 ? 82+i*37%17 : 21+i*13%8, sec=9+i*5%8;
          h+='<i class="f" style="left:'+side+'%;width:'+s+'px;height:'+s+'px;animation-duration:'+sec+'s;animation-delay:-'+(i*3.7%sec).toFixed(1)+'s"></i>'; }
        box.innerHTML=h;
        (document.getElementById('camWrap')||document.getElementById('stage')||document.body).appendChild(box);
        var im=new Image(); im.onload=function(){ if(api.id===id) api.target={src:t.target.src,ratio:t.target.ratio,bits:t.target.bits,ready:true}; }; im.src=t.target.src;
      }
      row();
    }
    if(box) box.classList.toggle('play',playing());
  }
  /* 설정 창 한 줄 — 각 프로그램의 설정 모양을 그대로 쓴다 */
  function row(){
    var el=document.getElementById('nlThemeRow'), help='크리스마스 같은 날에 화면 장식'+(app==='kick'?'과 격파물이':'이')+' 잠깐 바뀝니다. 점수에는 영향이 없습니다.';
    if(!el){
      el=document.createElement('div'); el.id='nlThemeRow';
      var sw=function(c){ return '<button type="button" class="'+c+'" data-th="1">켜기</button><button type="button" class="'+c+'" data-th="0">끄기</button>'; }, at;
      if(app==='kick'){ at=document.getElementById('setPane_view'); if(!at) return;
        el.innerHTML='<hr class="settings-divider"><div class="settings-section"><div class="settings-row"><div class="settings-label">기념일 꾸미기</div><button type="button" class="akm-sw" data-th="t" aria-label="기념일 꾸미기"></button></div><div class="settings-hint">'+help+'</div></div>'; at.appendChild(el); }
      else if(app==='poomsae'){ at=document.getElementById('segCam'); if(!at) return;
        el.innerHTML='<hr class="set-div"><div class="set-label"><span>기념일 꾸미기</span></div><div class="seg c2">'+sw('')+'</div><div class="set-help">'+help+'</div>'; at.parentNode.insertBefore(el,at.nextSibling); }
      else { at=document.getElementById('volModal'); if(!at) return;
        el.innerHTML='<hr class="m-div"><div class="m-label"><span>기념일 꾸미기</span></div><div class="m-row">'+sw('m-act')+'</div><div class="m-help">'+help+'</div>'; at.parentNode.insertBefore(el,at.nextSibling); }
      el.addEventListener('click',function(ev){ var b=ev.target.closest('[data-th]'); if(!b) return;
        var v=b.getAttribute('data-th'), o=v==='t'?!off():v==='0'; try{ o?localStorage.setItem(OFF,'1'):localStorage.removeItem(OFF); }catch(e){} safe(); row(); });
    }
    el.querySelectorAll('[data-th]').forEach(function(b){ var v=b.getAttribute('data-th'), on=v==='t'?!off():(v==='0')===off();
      b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
  }
  function safe(){ try{ apply(); }catch(e){ try{ console.warn('[테마]',e&&e.message); }catch(_){} } }
  function start(){ safe(); try{ row(); }catch(e){} setInterval(safe,500); }
  if(document.body) start(); else document.addEventListener('DOMContentLoaded',start);
})();
