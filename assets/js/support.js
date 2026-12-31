/* DeutschSahla — the support block's one configuration point.
   The site has no backend and no payment gateway, so nothing on the page charges
   a card. PAY_LINK is the single line to fill when a payment provider is chosen:
   put its URL there and the support page shows one more button under the amounts.
   Leave it empty and the only route is WhatsApp. No other file needs touching. */
export const PAY_LINK='';

/* the site's WhatsApp channel (the owner's own): the contact page and the footer
   both point at it, so the address lives here and nowhere else */
export const CHANNEL_URL='https://whatsapp.com/channel/0029VbEfhTfGZNCvfFH42X2v';

/* suggested amounts, in dirhams */
export const SUPPORT_AMOUNTS=[50,100,200];

/* the WhatsApp message for one amount, or a general one when no amount is given */
export function waSupport(number,amount){
  const n=Number(amount);
  const amt=Number.isFinite(n)&&n>0?Math.round(n):0;
  const text=amt
    ?`السلام عليكم، أريد أن أدعم DeutschSahla بمبلغ ${amt} درهم. كيف نتفق على الدفع؟`
    :'السلام عليكم، أريد أن أدعم DeutschSahla. كيف نتفق على الدفع؟';
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
