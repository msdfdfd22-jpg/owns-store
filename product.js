let selectedPrice=24, selectedName='1 day', quantity=1;
const priceValue=document.getElementById('priceValue');
document.querySelectorAll('.plan:not(.unavailable)').forEach(plan=>plan.addEventListener('click',()=>{
  document.querySelectorAll('.plan').forEach(p=>p.classList.remove('selected'));
  plan.classList.add('selected');selectedPrice=Number(plan.dataset.price);selectedName=plan.dataset.name;
  priceValue.textContent=selectedPrice+' SAR';
}));
const quantityText=document.getElementById('quantity');
document.getElementById('minus').addEventListener('click',()=>{quantity=Math.max(1,quantity-1);quantityText.textContent=quantity});
document.getElementById('plus').addEventListener('click',()=>{quantity=Math.min(99,quantity+1);quantityText.textContent=quantity});
const notify=()=>alert(`Rob Run order — ${selectedName} — ${quantity} × ${selectedPrice} SAR\nAdd your OWNS Discord invite link to connect orders.`);
document.getElementById('buyNow').addEventListener('click',notify);
document.getElementById('addCart').addEventListener('click',notify);

// Smooth entrance/reveal and a short exit transition when navigating between pages.
const revealTargets=document.querySelectorAll('.product-copy,.hero-visual,.gallery-wrap,.details,footer');
revealTargets.forEach((el,i)=>{el.classList.add('product-reveal');el.style.setProperty('--delay',`${i*90}ms`)});
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('shown');observer.unobserve(entry.target)}
  }),{threshold:.12});
  revealTargets.forEach(el=>observer.observe(el));
}else revealTargets.forEach(el=>el.classList.add('shown'));
document.querySelectorAll('a[href]').forEach(link=>{
  const href=link.getAttribute('href');
  if(!href||href.startsWith('#')||href.startsWith('mailto:')||href.startsWith('tel:')||link.target==='_blank')return;
  link.addEventListener('click',event=>{
    const target=new URL(link.href,location.href);
    if(target.origin!==location.origin)return;
    event.preventDefault();document.body.classList.add('page-leaving');
    window.setTimeout(()=>{location.href=link.href},220);
  });
});
