/* DeutschSahla Premium offer. Keep the suggested prices in one place so the
   landing page and the membership page cannot drift apart. */
export const PREMIUM_PLANS=[
  {id:'monthly',label:'شهري',amount:49,unit:'شهر'},
  {id:'yearly',label:'سنوي',amount:399,unit:'سنة',badge:'وفّر 189 درهماً'}
];

/* the site's WhatsApp channel (the owner's own): the contact page and footer
   both point at it, so the address lives here and nowhere else */
export const CHANNEL_URL='https://whatsapp.com/channel/0029VbEfhTfGZNCvfFH42X2v';

/* A pre-launch enquiry only. The website does not collect card details or treat
   opening WhatsApp as a payment. A real checkout and entitlement API are needed
   before Premium can be sold and course content can be locked safely. */
export function premiumIntentUrl(number,planId,method){
  const plan=PREMIUM_PLANS.find(x=>x.id===planId)||PREMIUM_PLANS[0];
  const methodLabel=method==='cashplus'?'Cash Plus':'Mastercard';
  const text=`السلام عليكم، أريد الاستفسار عن DeutschSahla Premium. الخطة: ${plan.label} (${plan.amount} درهم/${plan.unit}). طريقة الدفع التي أفضلها: ${methodLabel}. أرسلوا لي خطوات الدفع والتفعيل عند جاهزية الاشتراك.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
