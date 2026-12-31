/* emi.atmet · Bewegungssystem „Eine Linie, die zur Ruhe kommt".
   Ein Takt für alles: 4 s ein, 6 s aus. Keine Bibliothek, keine Anfragen, kein Speicher. */
(function(){
  'use strict';
  var root=document.documentElement, still=false;
  var reduziert=window.matchMedia('(prefers-reduced-motion: reduce)');
  var NS='http://www.w3.org/2000/svg', EIN=4, AUS=6, ZUG=EIN+AUS;
  function weich(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
  function atem(t){t=t%ZUG;return t<EIN?weich(t/EIN):1-weich((t-EIN)/AUS);}   /* 0 leer … 1 voll */

  /* --- Die Linie. ruhe=0: flach, hastig, unregelmäßig · ruhe=1: ein langer Schwung --- */
  function hoehe(u,ruhe,voll,wellen){                     /* u 0…1 entlang der Breite, Ergebnis -1…1 */
    var x=u*wellen*2*Math.PI;
    var unruhig=.34*Math.sin(x*4.7+.6)*(.6+.4*Math.sin(x*1.3+1))+.2*Math.sin(x*7.9+2.1)*(.5+.5*Math.sin(x*2.3));
    var ruhig=Math.sin(x-.4)*(.5+.5*voll);
    return unruhig*(1-ruhe)+ruhig*ruhe;
  }
  function pfad(b,h,ruheBei,voll){
    var wellen=Math.max(1.5,Math.min(3.5,b/420)), n=Math.max(60,Math.round(b/5)), d='', m=h/2, a=h*.42;
    for(var i=0;i<=n;i++){
      var u=i/n, rand=weich(Math.min(u,1-u)*7);
      d+=(i?'L':'M')+(u*b).toFixed(1)+' '+(m-a*rand*hoehe(u,ruheBei(u),voll,wellen)).toFixed(2);
    }
    return d;
  }
  function eins(){return 1;}

  var linien=[].slice.call(document.querySelectorAll('.linie')).map(function(svg){
    var o={svg:svg,path:svg.querySelector('path'),art:svg.getAttribute('data-linie'),sicht:false,b:0,h:0,p:.5};
    return o;
  });
  function mass(o){
    var r=o.svg.getBoundingClientRect(); if(!r.width)return;
    o.b=r.width;o.h=r.height;o.svg.setAttribute('viewBox','0 0 '+r.width.toFixed(1)+' '+r.height.toFixed(1));
  }
  function male(o,t){
    if(!o.b)return;
    if(o.art==='wandel'){                                 /* Die Ruhe wandert von links nach rechts durch die Linie */
      var front=o.p*1.5-.25;
      o.path.setAttribute('d',pfad(o.b,o.h,function(u){return weich((front-u)/.3+.5);},.8));
    }else o.path.setAttribute('d',pfad(o.b,o.h,eins,atem(t)));
  }

  /* --- Scroll-Fortschritt: data-weg="a,b" = Oberkante des Elements bei a·Fensterhöhe … b·Fensterhöhe --- */
  var wege=[].slice.call(document.querySelectorAll('[data-weg]')).map(function(el){
    var w=el.getAttribute('data-weg').split(',').map(Number);
    return {el:el,a:w[0],b:w[1],linie:null,alt:-1};
  });
  wege.forEach(function(w){linien.forEach(function(l){if(l.svg===w.el)w.linie=l;});});
  function scrollen(){
    var vh=window.innerHeight;
    var ende=window.scrollY+vh>=root.scrollHeight-4;
    wege.map(function(w){return w.el.getBoundingClientRect();}).forEach(function(r,i){
      var w=wege[i], p=(w.a*vh-r.top)/((w.a-w.b)*vh+0.001);
      p=ende&&r.top<vh?1:p<0?0:p>1?1:p; p=Math.round(p*500)/500;
      if(p===w.alt)return; w.alt=p;
      if(w.linie){w.linie.p=p;male(w.linie,0);}
      else w.el.style.setProperty('--p',p);
    });
  }

  function fertig(){                                      /* Endzustand ohne Bewegung */
    linien.forEach(function(o){mass(o);o.p=.5;male(o,EIN);});
    wege.forEach(function(w){if(!w.linie)w.el.style.setProperty('--p',1);});
  }

  var laeuft=false, warte=false, t0=performance.now(), letzte=0, angehalten=0;
  function takt(jetzt){
    var lebt=linien.filter(function(o){return o.sicht&&o.art!=='wandel';});
    if(still||reduziert.matches||!lebt.length||document.hidden){laeuft=false;return;}
    if(jetzt-letzte>31){letzte=jetzt;var t=(jetzt-t0)/1000;lebt.forEach(function(o){male(o,t);});}
    requestAnimationFrame(takt);
  }
  function los(){if(!laeuft&&!still&&!reduziert.matches){laeuft=true;requestAnimationFrame(takt);}}

  if(reduziert.matches||!('IntersectionObserver' in window)){fertig();}
  else{
    linien.forEach(function(o){mass(o);male(o,0);});
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      linien.forEach(function(o){if(o.svg===e.target)o.sicht=e.isIntersecting;});
      if(e.target.classList.contains('bogen'))e.target.classList.toggle('lebt',e.isIntersecting&&e.target.hasAttribute('data-lebt'));
    });los();},{rootMargin:'80px'});
    linien.forEach(function(o){io.observe(o.svg);});
    [].forEach.call(document.querySelectorAll('.bogen[data-lebt]'),function(b){io.observe(b);});
    window.addEventListener('scroll',function(){
      if(still||warte)return;warte=true;requestAnimationFrame(function(){warte=false;scrollen();});
    },{passive:true});
    scrollen();
  }
  document.addEventListener('visibilitychange',los);
  var letzteBreite=window.innerWidth;
  window.addEventListener('resize',function(){            /* Handy: Adressleiste ändert nur die Höhe */
    if(window.innerWidth!==letzteBreite){letzteBreite=window.innerWidth;linien.forEach(function(o){mass(o);male(o,EIN);});}
    if(!still&&!reduziert.matches)scrollen();
  },{passive:true});
  if(reduziert.addEventListener)reduziert.addEventListener('change',function(){if(reduziert.matches)fertig();else{scrollen();los();}});

  /* --- Bewegung anhalten --- */
  var schalter=[].slice.call(document.querySelectorAll('.atem-schalter'));
  schalter.forEach(function(s){s.addEventListener('click',function(){
    still=!still;root.classList.toggle('atem-still',still);
    schalter.forEach(function(x){x.setAttribute('aria-pressed',still);x.querySelector('span').textContent=still?'Bewegung wieder an':'Bewegung anhalten';});
    if(still){angehalten=performance.now();wege.forEach(function(w){w.alt=-1;if(!w.linie)w.el.style.setProperty('--p',1);else{w.linie.p=1;male(w.linie,0);}});}
    else{t0+=performance.now()-angehalten;scrollen();los();}
  });});

  /* --- Ein Atemzug zum Mitmachen: startet nur auf Knopfdruck, endet von selbst, jederzeit abbrechbar --- */
  [].forEach.call(document.querySelectorAll('.mit'),function(m){
    var knopf=m.querySelector('button'), wort=m.querySelector('.mit-wort'), bogen=document.getElementById(m.getAttribute('data-bogen'));
    var ringe=bogen?[].slice.call(bogen.querySelectorAll('.ring')):[], uhren=[], anim=[], aktiv=false;
    var start=knopf.textContent, ruheText=wort.textContent;
    function sag(s){wort.textContent=s;}
    function schluss(text,beschriftung){
      uhren.forEach(clearTimeout);uhren=[];anim.forEach(function(a){a.cancel();});anim=[];aktiv=false;
      m.classList.remove('an');knopf.textContent=beschriftung;sag(text);
    }
    knopf.addEventListener('click',function(){
      if(aktiv){schluss(ruheText,start);return;}
      aktiv=true;m.classList.add('an');knopf.textContent=m.getAttribute('data-stopp');sag(m.getAttribute('data-ein'));
      if(!reduziert.matches)ringe.forEach(function(r,i){
        if(!r.animate)return;var w=[1.06,1.13,1.2][i],o=[.85,.55,.32][i];
        anim.push(r.animate([{transform:'scale(1)',opacity:0,easing:'cubic-bezier(.42,0,.4,1)'},{transform:'scale('+w+')',opacity:o,offset:EIN/ZUG,easing:'cubic-bezier(.42,0,.4,1)'},{transform:'scale(1)',opacity:0}],{duration:ZUG*1000,delay:i*90}));
      });
      uhren.push(setTimeout(function(){sag(m.getAttribute('data-aus'));},EIN*1000));
      uhren.push(setTimeout(function(){schluss(m.getAttribute('data-ende'),m.getAttribute('data-nochmal'));},ZUG*1000+200));
    });
  });
})();
