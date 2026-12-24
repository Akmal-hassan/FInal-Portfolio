const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
all('.line button').forEach(button=>{
  button.onclick=()=>{
    const open=button.getAttribute('aria-expanded')==='false';
    button.closest(".line").classList.toggle('collapsed',!open);
    button.closest(".line").onpointerleave=()=>button.closest(".line").classList.remove('collapsed');
    all('.line button').forEach(b=>b.setAttribute('aria-expanded',open&&b===button));
  };
});
all('.filters button').forEach((b,i)=>b.onclick=()=>{
  all('.filters button').forEach(el=>el.setAttribute('aria-pressed',el===b));
  all('.line').forEach(row=>row.hidden=!!i&&row.dataset.type!==b.textContent);
});
const stack=all('.skill').map(group=>[
  group.querySelector('h3').textContent, [...group.querySelectorAll('li')].map(li=>li.textContent)
]);
function ticker(el,items){
  const block = items.map(item=>'<strong>'+item+'</strong>').join('');
  el.innerHTML='<div>'+block+'</div><div aria-hidden="true">'+block+'</div>';
}
ticker($('.ribbon .track'),$('.ribbon .track').dataset.items.split('|'));
for (const group of [stack.slice(0,2),stack.slice(2)]) {
  const el = document.createElement('div');
  el.className='track';
  el.setAttribute('aria-hidden','true');
  $('.belts').append(el);
  ticker(el,group.flatMap(([type,items])=>items.map(item=>item+'<small>'+type+'</small>')));
}
const repeat=$('.interest-wheel ol').cloneNode(true);
repeat.setAttribute('aria-hidden','true');
$('.interest-wheel').append(repeat);
const email = $('.address').textContent;
const form=$('form');
form.brief.oninput=()=>form.brief.setCustomValidity('');
form.onsubmit=event=>{
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if(!data.brief.trim()){form.brief.setCustomValidity('Please describe your project.');form.reportValidity();return}
  const body=encodeURIComponent(`Hi Akmal, I’m ${data.name.trim()}.\nProject type: ${data.kind}\nBudget: ${data.budget}\n\n${data.brief.trim()}`);
  const wa=event.submitter?.value==='whatsapp';
  const link = wa?$('.wa').href+'?text='+body:'mailto:'+email+'?subject='+encodeURIComponent(data.kind+' inquiry from '+data.name.trim())+'&body='+body;
  $('.status').textContent=wa?'Review and send your draft in WhatsApp.':'Review and send your draft in your email app.';
  if(wa)window.open(link,'_blank','noopener,noreferrer');else location.href=link;
};
$('#copy').onclick=async function(){
  try{await navigator.clipboard.writeText(email);this.textContent='Copied'}
  catch{const r=document.createRange();r.selectNodeContents($('.address'));window.getSelection().removeAllRanges();window.getSelection().addRange(r);this.textContent='Select & copy'}
  setTimeout(()=>this.textContent='Copy',2200);
};
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',hour:'2-digit',minute:'2-digit'});
function tick(){$('time').textContent=clock.format(new Date())}
tick();setInterval(tick,15000);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(!location.hash&&!reduced.matches){
  const start=performance.now();
  function progress(now){
    let p=Math.min(100,Math.round((now-start)/7.4));
    $('.intro strong').textContent=p+'%';
    if(p<100)requestAnimationFrame(progress)
  }
  requestAnimationFrame(progress);
}else $('.intro').hidden=true;
const head=$('header'), menu=$('.menu');
function openMenu(open){head.classList.toggle('open',open);menu.setAttribute('aria-expanded',open)}
menu.onclick=()=>openMenu(!head.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))openMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('open')){openMenu(false);menu.focus()}});
const links=all('nav a');
const darkRanges=[['#journey','#stack'],['#interests','#faq']].map(pair=>pair.map($));
const themeColor = $('meta[name="theme-color"]');
function syncTheme(){
  // Switch the entire page as the next section enters the middle of the viewport.
  const trigger = innerHeight * .48;
  const dark = darkRanges.some(([start,end])=>start.getBoundingClientRect().top<=trigger &&
    end.getBoundingClientRect().top>trigger);
  if (document.body.classList.contains('dark') === dark) return;
  document.body.classList.toggle('dark',dark);
  themeColor.content = dark ? '#0e0e11' : '#f3efe7';
}
new ResizeObserver(syncTheme).observe($('main'));
window.addEventListener('resize',syncTheme);
window.addEventListener('pageshow',syncTheme);
let lastY=0;
function onScroll(){
  syncTheme();
  const y=window.scrollY;
  head.classList.toggle('scrolled',y>35);
  if(Math.abs(y-lastY)>4){
    head.classList.toggle('hide',y>100&&y>lastY&&!head.classList.contains('open'));
    lastY=y;
  }
  $('.chat').classList.toggle('visible',y>window.innerHeight*.77&&$('#contact').getBoundingClientRect().top>innerHeight*.65);
  links.forEach(a=>{
    const bounds=$(a.hash).getBoundingClientRect();
    a.classList.toggle('active',bounds.top<innerHeight*.4&&bounds.bottom>innerHeight*.4);
  });
}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting){e.target.classList.add('reveal');observer.unobserve(e.target)}
}),{threshold:.07});
all('h2,.statement,.line,.projects article,.skill,.education article,.education li,.interest-wheel').forEach(el=>observer.observe(el));

const countObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const number=entry.target;
    countObserver.unobserve(number);
    if(reduced.matches)continue;
    const limit=Number(number.dataset.count), start=performance.now();
    function count(now){
      const progress=Math.min(1,Math.max(0,(now-start)/1450));
      const suffix=number.nextElementSibling;
      const value=Math.max(suffix?1:0,Math.floor(limit*(1-(1-progress)**2)));
      number.textContent=value;
      if(suffix)suffix.textContent=['th','st','nd','rd'][value];
      if(progress<1)requestAnimationFrame(count);
    }
    count(start);
  }
},{threshold:.3});
all('[data-count]').forEach(el=>countObserver.observe(el));

links.forEach(link=>{
  const label=link.textContent;
  link.innerHTML='<span class="roll"><span>'+label+'</span><span aria-hidden="true">'+label+'</span></span>';
});
const pointer=document.createElement('div');
pointer.className='pointer';
pointer.setAttribute('aria-hidden','true');
document.body.append(pointer);
const fine=matchMedia('(any-pointer:fine)');
let px=0,py=0,tx=0,ty=0,moving=false;
function follow(){
  px+=(tx-px)*.32;
  py+=(ty-py)*.32;
  pointer.style.transform='translate3d('+px+'px,'+py+'px,0)';
  moving=Math.abs(tx-px)+Math.abs(ty-py)>.2;
  if(moving)requestAnimationFrame(follow);
}
function hidePointer(){pointer.classList.remove('show')}
window.addEventListener('blur',hidePointer);
window.addEventListener('scroll',()=>pointer.classList.remove('big'),{passive:true});
document.documentElement.addEventListener('pointerleave',hidePointer);
document.addEventListener('pointermove',event=>{
  if(reduced.matches||!fine.matches||event.pointerType==='touch')return hidePointer();
  tx=event.clientX;ty=event.clientY;
  if(!pointer.classList.contains('show')){px=tx;py=ty;pointer.classList.add('show')}
  pointer.classList.toggle('big',!!event.target.closest('a,button,summary,.choices label,.portrait,.projects article,.belts strong'));
  if(!moving)follow();
},{passive:true});
function titleFit(){
  const w=$('h1').clientWidth;
  for(const [s,ratio] of [['.first',.768],['.last',.196]]){
    const el=$(s);
    el.style.transform='scaleX('+(w*ratio/el.offsetWidth)+')';
  }
}
titleFit();document.fonts.ready.then(titleFit);window.addEventListener('resize',titleFit);
