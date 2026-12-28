const modal=document.getElementById('productModal');
const open=()=>{modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.style.overflow='hidden'};
const close=()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.style.overflow=''};
document.getElementById('openProduct').addEventListener('click',open);
document.getElementById('openProduct2').addEventListener('click',open);
document.getElementById('closeProduct').addEventListener('click',close);
modal.addEventListener('click',e=>{if(e.target===modal)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
document.querySelectorAll('.plan:not(.disabled)').forEach(plan=>plan.addEventListener('click',()=>{
  document.querySelectorAll('.plan').forEach(p=>p.classList.remove('selected'));
  plan.classList.add('selected');
  document.getElementById('selectedPrice').textContent=plan.dataset.price+' ر.س';
}));
document.getElementById('discordLink').addEventListener('click',e=>{e.preventDefault();alert('أضف رابط دعوة Discord الحقيقي داخل app.js قبل النشر.')});
document.getElementById('orderLink').addEventListener('click',e=>{e.preventDefault();alert('هذه نسخة واجهة تجريبية. الطلب والدفع يحتاجان ربط Discord وخادماً خلفياً.')});
