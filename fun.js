/* little coin burst when someone claims */
document.addEventListener('click',e=>{const a=e.target.closest('[data-claim]');if(!a||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const r=a.getBoundingClientRect();for(let i=0;i<14;i++){const c=document.createElement('span');const s=8+Math.random()*10;
c.style.cssText=`position:fixed;left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;width:${s}px;height:${s}px;border-radius:50%;z-index:70;pointer-events:none;background:radial-gradient(circle at 35% 30%,#fff1a8,${i%3?'#ffc72c':'#8cf23a'} 55%,#b86b00);box-shadow:0 0 8px rgba(255,199,44,.8)`;
document.body.append(c);const dx=(Math.random()-.5)*180,dy=-60-Math.random()*120;c.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${dx}px,${dy}px)`,opacity:1,offset:.6},{transform:`translate(${dx*1.2}px,${dy+140}px)`,opacity:0}],{duration:900+Math.random()*300,easing:'cubic-bezier(.2,.7,.4,1)'}).onfinish=()=>c.remove();}});
