import{b as l,r as $,a as h,f as m,c as i}from"./whatsappTemplates-build-20260617-status-hotfix-Dz8ohg9_.js";const _=window.location.hostname.includes("bistrojesusteama")?"5521998974951":"5521977149837",f=(e="")=>{const a=String(e||"").replace(/\D/g,"");return a.startsWith("55")&&(a.length===12||a.length===13)?a:a.length===10||a.length===11?`55${a}`:a},b=(e,a)=>{const t=f(e);if(!t)return null;const o=i(a),s=encodeURIComponent(o);return{phone:t,message:o,normal:`whatsapp://send?phone=${t}&text=${s}`,business:`whatsapp-business://send?phone=${t}&text=${s}`,web:`https://api.whatsapp.com/send?phone=${t}&text=${s}`,waMe:`https://wa.me/${t}?text=${s}`}},r=(e,a,t)=>{const o=e.order_items||[],s=l({order:e,items:o,store:t}),c=$("",s),p=h(o);let n=`*Cliente:* ${e.customer_name||"Cliente"}
`;return n+=`*WhatsApp:* ${e.customer_whatsapp||e.customer_phone||""}

`,p&&(n+=`*Itens do Pedido:*
${p}

`),n+=`*Resumo:*
`,n+=`Subtotal: R$ ${m(e.subtotal)}
`,(e.discount_amount||0)>0&&(n+=`Desconto: -R$ ${m(e.discount_amount)}
`),n+=`Taxa de Entrega: R$ ${m(e.delivery_fee)}
`,n+=`*Total: R$ ${m(e.total)}*

`,n+=`*Forma de Pagamento:* ${s.forma_pagamento}
`,e.payment_method==="money"&&e.change_for&&(n+=`Troco para: R$ ${m(e.change_for)}
`),e.order_type==="delivery"?(n+=`
*Endereco de Entrega:*
`,(e.street||e.number)&&(n+=`${e.street||""}, ${e.number||""}
`),e.complement&&(n+=`Complemento: ${e.complement}
`),e.neighborhood&&(n+=`Bairro: ${e.neighborhood}
`),e.reference&&(n+=`Referencia: ${e.reference}
`)):n+=`
*Retirada no local*
`,e.notes&&(n+=`
*Observacoes:* ${e.notes}
`),c&&(n+=`

${c}`),t!=null&&t.store_name&&(n+=`

${t.store_name}`),i(n)};export{_ as S,b,r as g};
