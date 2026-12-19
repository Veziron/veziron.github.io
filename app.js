const $=s=>document.querySelector(s)
$('#gallery').innerHTML=[works[2],works[1],works[0],...works.slice(3)].map(([img,url,name,desc])=>`<a href="${url}.html"><img loading="lazy" src="t${img}.webp" alt="${name}"><h3>${name} →</h3><p>${desc}</p></a>`).join('')
let pos=0
document.querySelectorAll('article .line button').forEach((b,i)=>b.onclick=()=>{
pos=(pos+(i?1:-1)+works.length)%works.length
const [img,url,name]=works[pos]
resetStage()
$('#feature img').src='t'+img+'.webp'
$('#feature img').alt=name
$('#caption').textContent=name+' →'
$('#feature').href=$('#caption').href=url+'.html'
})
const services=[['Логотип','Знак и написание названия для сайта, соцсетей и печати.'],['Фирменный стиль','Логотип, цвета, шрифты и примеры оформления на ваших носителях.'],['Полиграфия и принты','Меню, визитки, буклеты или графика для одежды.'],['Дизайн для соцсетей','Оформление профиля, публикаций и рекламных акций.'],['Анимация логотипа','Короткая заставка для роликов и презентаций.']]
const pick=$('select'),msg=$('textarea'),ref=works.find(w=>w[1]===new URLSearchParams(location.search).get('ref'))
pick.add(new Option('Нужна консультация'))
services.forEach(([s,d],i)=>{
pick.add(new Option(s))
let a=document.createElement('a')
a.href='#contact';a.className='row';a.innerHTML=`<h3>${s}</h3><p>${d}</p><b>→</b>`
a.onclick=()=>{pick.selectedIndex=i+1;fill()}
$('#options').append(a)
})
let intro=''
function fill(){
let next='Данил, здравствуйте! '+(pick.selectedIndex?'Интересует услуга «'+pick.value+'».': 'Хочу обсудить дизайн.')+(ref?' Понравился проект «'+ref[2]+'».':'')
msg.value=intro?(msg.value.startsWith(intro)?next+msg.value.slice(intro.length):next+'\n'+msg.value):next+'\nМой бизнес — …\nЗадача — …\nКогда нужно — …\nПодскажите стоимость и сроки.'
intro=next;msg.oninput()
}
msg.oninput=()=>{$('#email').href='mailto:Revlos.dx@gmail.com?body='+encodeURIComponent(msg.value);$('#copy').textContent='Скопировать текст'}
pick.onchange=fill;fill()
$('#copy').onclick=async e=>{try{await navigator.clipboard.writeText(msg.value)}catch{msg.select();if(!document.execCommand('copy')){e.target.textContent='Скопируйте выделенный текст';return}}e.target.textContent='Скопировано ✓'}
const stage=$('.stage'),seal=$('.seal'),sign=$('.sign'),cover=$('#feature img')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function resetStage(){
  sign.getAnimations().forEach(a=>a.cancel())
  stage.classList.remove('show')
  seal.hidden=sign.hidden=pos!==0
  seal.setAttribute('aria-label','Показать логотип Synergy')
  if(!reduced.matches)cover.animate([{opacity:.25,transform:'scale(1.06)'},{opacity:1,transform:'scale(1)'}],{duration:500,easing:'ease-out'})
}
seal.onclick=()=>{
 sign.getAnimations().forEach(a=>a.cancel())
 const active=stage.classList.toggle('show')
 seal.setAttribute('aria-label',active?'Показать визитки Synergy':'Показать логотип Synergy')
}
if(!reduced.matches)sign.animate([{clipPath:'circle(105% at 50% 50%)'},{clipPath:'circle(100% at 50% 50%)',offset:.32},{clipPath:'circle(0% at 50% 50%)'}],{duration:1650,easing:'cubic-bezier(.7,0,.2,1)'})
