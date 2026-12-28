let selectedPrice=24, selectedName='يوم واحد', quantity=1;
const priceValue=document.getElementById('priceValue');
document.querySelectorAll('.plan:not(.unavailable)').forEach(plan=>plan.addEventListener('click',()=>{
  document.querySelectorAll('.plan').forEach(p=>p.classList.remove('selected'));
  plan.classList.add('selected');selectedPrice=Number(plan.dataset.price);selectedName=plan.dataset.name;
  priceValue.textContent=selectedPrice+' ر.س';
}));
const quantityText=document.getElementById('quantity');
document.getElementById('minus').addEventListener('click',()=>{quantity=Math.max(1,quantity-1);quantityText.textContent=quantity});
document.getElementById('plus').addEventListener('click',()=>{quantity=Math.min(99,quantity+1);quantityText.textContent=quantity});
const notify=()=>alert(`طلب Rob Run — ${selectedName} — ${quantity} × ${selectedPrice} ر.س\nأضف رابط Discord الخاص بـ OWNS لربط الطلبات.`);
document.getElementById('buyNow').addEventListener('click',notify);
document.getElementById('addCart').addEventListener('click',notify);
