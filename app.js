import { db } from './firebase.js';
import {addDoc,collection,doc,getDoc,onSnapshot,orderBy,query,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.2.1/firebase-firestore.js';
const defaults={brandName:'YUZY FILMS',about:'Yuzy Production crafts luxury photography and film for weddings, editorial, and brands who want their story told with light, patience, and grain.',email:'yuzyfilm@gmail.com',whatsapp:'+971 56 428 3096',facebook:'https://www.facebook.com/profile.php?id=100027649630170',instagram:'https://www.instagram.com/it_s_me_yasas/?hl=en',tiktok:'https://www.tiktok.com/@yasasanjana578?lang=en',heroEyebrow:'Photographer · Filmmaker · Reels',heroTitle:'Cinematic',heroAccent:'memories,',heroEnding:'forever framed.',heroImage:'',aboutImage:''};
const defaultServices=[['📷','Photography','Editorial, portrait, wedding and event coverage.'],['🎥','Videography','Documentary-style motion for brands and couples.'],['🎞','Films','Cinematic short films with a full production workflow.'],['✨','Pre Shoot','Engagement and pre-wedding storytelling.'],['🏅','Commercial Shoots','Product, hospitality, fashion and campaign work.'],['▣','Social Media Content','Reels, verticals and campaign content kits.'],['✂','Editing','Cut, sound, motion graphics and final delivery.'],['◉','Color Grading','Signature filmic color grades and finishing.']].map((x,i)=>({id:String(i),icon:x[0],title:x[1],description:x[2]}));
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
let projects=[], services=[], observer, activeProject=null, activeMediaIndex=0, historyData={baselineProjects:0,yearsExperience:0,happyClients:0,countriesCovered:0,labelProjects:'Projects completed',labelExperience:'Years experience',labelClients:'Happy clients',labelReach:'Locations covered',historyIntro:'A growing archive of stories created with care, craft and cinematic detail.'};
function applySettings(s){s={...defaults,...s};$('#brandName').textContent=s.brandName;$('#heroAbout').textContent=s.about;$('#aboutText').textContent=s.about;$('#heroEyebrow').textContent=s.heroEyebrow;$('#heroTitle').textContent=s.heroTitle;$('#heroAccent').textContent=s.heroAccent;$('#heroEnding').textContent=s.heroEnding;if(s.heroImage)$('#heroMedia').style.backgroundImage=`url("${s.heroImage.replace(/"/g,'')}")`;if(s.aboutImage)$('#aboutImage').style.backgroundImage=`url("${s.aboutImage.replace(/"/g,'')}")`;$('#emailLink').textContent='✉ '+s.email;$('#emailLink').href='mailto:'+s.email;const d=s.whatsapp.replace(/\D/g,'');$('#phoneLink').textContent='◉ '+s.whatsapp;$('#phoneLink').href='https://wa.me/'+d;$('#whatsappLink').href='https://wa.me/'+d;$('#facebookLink').href=s.facebook||'#';$('#instagramLink').href=s.instagram||'#';$('#tiktokLink').href=s.tiktok||'#'}
function projectImages(p){return Array.isArray(p.images)&&p.images.length?p.images:(p.image?[p.image]:[])}
function renderFilters(){const cats=['All',...new Set(projects.map(p=>p.category).filter(Boolean))];$('#filters').innerHTML=cats.map((c,i)=>`<button class="filter-btn ${i?'':'active'}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');document.querySelectorAll('.filter-btn').forEach(b=>b.onclick=()=>{document.querySelectorAll('.filter-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');renderGallery(b.dataset.cat)})}
function renderGallery(cat='All'){const list=projects.filter(p=>cat==='All'||p.category===cat);$('#gallery').innerHTML=list.map((p,i)=>{const imgs=projectImages(p);return `<article class="work-card reveal" style="--i:${i}" data-id="${p.id}"><img loading="lazy" src="${esc(imgs[0]||'')}" alt="${esc(p.title)}"><div class="media-count">${imgs.length>1?`${imgs.length} PHOTOS`:''}${p.video||p.videoFile?`${imgs.length>1?' · ':''}VIDEO`:''}</div><div class="work-overlay"><span>${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.description||'')}</p></div></article>`}).join('')||'<div class="empty-portfolio"><span>PORTFOLIO</span><h3>New stories are being prepared.</h3><p>Projects added from the admin page will appear here automatically.</p></div>';observe();document.querySelectorAll('.work-card').forEach(c=>c.onclick=()=>openProject(projects.find(p=>String(p.id)===c.dataset.id)))}
function renderServices(items){services=items;$('#servicesGrid').innerHTML=items.map((s,i)=>{const related=projects.filter(p=>(p.service||'').toLowerCase()===String(s.title||'').toLowerCase());return `<article class="service reveal" style="--i:${i}"><div class="service-icon">${esc(s.icon||'✦')}</div><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p>${related.length?`<div class="service-work numbered-work"><div>${related.map((p,n)=>`<button data-project="${p.id}" aria-label="Open ${esc(p.title)}"><b>${String(n+1).padStart(2,'0')}</b><span>${esc(p.title)}</span></button>`).join('')}</div></div>`:''}</article>`}).join('');observe();document.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>openProject(projects.find(p=>p.id===b.dataset.project)))}

function renderHistory(){const h=historyData||{},total=(Number(h.baselineProjects)||0)+projects.length;$('#statProjects').textContent=total+'+';$('#statExperience').textContent=(Number(h.yearsExperience)||0)+'+';$('#statClients').textContent=(Number(h.happyClients)||0)+'+';$('#statReach').textContent=(Number(h.countriesCovered)||0)+'+';$('#labelProjects').textContent=h.labelProjects||'Projects completed';$('#labelExperience').textContent=h.labelExperience||'Years experience';$('#labelClients').textContent=h.labelClients||'Happy clients';$('#labelReach').textContent=h.labelReach||'Locations covered';$('#historyIntro').textContent=h.historyIntro||''}

function mediaList(p){return [...projectImages(p).map(url=>({type:'image',url})),...(p.videoFile?[{type:'video',url:p.videoFile}]:[])]}
function showMedia(i){const list=mediaList(activeProject);if(!list.length)return;activeMediaIndex=(i+list.length)%list.length;const item=list[activeMediaIndex],img=$('#lightboxImg'),vid=$('#lightboxVideoFile');if(item.type==='video'){img.hidden=true;vid.hidden=false;vid.src=item.url}else{vid.pause();vid.hidden=true;vid.removeAttribute('src');img.hidden=false;img.src=item.url}document.querySelectorAll('.lightbox-thumbs button').forEach((b,n)=>b.classList.toggle('active',n===activeMediaIndex))}
function openProject(p){if(!p)return;activeProject=p;activeMediaIndex=0;$('#lightboxTitle').textContent=p.title||'';$('#lightboxCategory').textContent=p.category||'';$('#lightboxDescription').textContent=p.description||'';const ext=$('#lightboxVideo');ext.hidden=!p.video;if(p.video)ext.href=p.video;const list=mediaList(p);$('#lightboxThumbs').innerHTML=list.map((m,i)=>`<button data-media="${i}" class="${i?'':'active'}">${m.type==='video'?'▶':`<img src="${esc(m.url)}" alt="">`}</button>`).join('');document.querySelectorAll('[data-media]').forEach(b=>b.onclick=e=>{e.stopPropagation();showMedia(+b.dataset.media)});showMedia(0);$('#lightbox').classList.add('open');document.body.style.overflow='hidden'}
function observe(){if(!observer)observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');observer.unobserve(e.target)}}),{threshold:.08});document.querySelectorAll('.reveal:not(.in)').forEach(x=>observer.observe(x))}
function friendlyError(err){if(err?.code==='permission-denied')return 'Firebase rules blocked this action.';if(err?.code==='not-found')return 'The Firestore database could not be found.';if(err?.code==='unavailable')return 'Firebase is temporarily unavailable.';return err?.message||'Something went wrong.'}
async function loadSettings(){try{const snap=await getDoc(doc(db,'site','settings'));applySettings(snap.exists()?snap.data():{})}catch(e){console.error(e);applySettings({})}}
function startRealtimeContent(){onSnapshot(doc(db,'site','history'),snap=>{historyData={...historyData,...(snap.exists()?snap.data():{})};renderHistory()});onSnapshot(query(collection(db,'projects'),orderBy('createdAt','desc')),snap=>{projects=snap.docs.map(d=>({id:d.id,...d.data()})).filter(x=>projectImages(x).length);renderFilters();renderGallery();renderServices(services.length?services:defaultServices);renderHistory()},err=>{console.error(err);projects=[];renderFilters();renderGallery()});onSnapshot(query(collection(db,'services'),orderBy('createdAt','desc')),snap=>renderServices((services=snap.docs.map(d=>({id:d.id,...d.data()}))).length?services:defaultServices),()=>renderServices(defaultServices))}
function setTheme(t){document.body.classList.toggle('light',t==='light');$('#themeToggle').textContent=t==='light'?'☾':'☼';localStorage.setItem('yuzy-theme',t)}setTheme(localStorage.getItem('yuzy-theme')||'dark');$('#themeToggle').onclick=()=>setTheme(document.body.classList.contains('light')?'dark':'light');$('#menuBtn').onclick=()=>$('#nav').classList.toggle('open');document.querySelectorAll('#nav a').forEach(a=>a.onclick=()=>$('#nav').classList.remove('open'));$('#needLocation').onchange=e=>$('#locationFields').classList.toggle('show',e.target.checked);
const close=()=>{$('#lightboxVideoFile').pause();$('#lightbox').classList.remove('open');document.body.style.overflow=''};$('#lightboxClose').onclick=close;$('#lightboxPrev').onclick=e=>{e.stopPropagation();showMedia(activeMediaIndex-1)};$('#lightboxNext').onclick=e=>{e.stopPropagation();showMedia(activeMediaIndex+1)};$('#lightbox').onclick=e=>{if(e.target.id==='lightbox')close()};document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if($('#lightbox').classList.contains('open')&&e.key==='ArrowRight')showMedia(activeMediaIndex+1);if($('#lightbox').classList.contains('open')&&e.key==='ArrowLeft')showMedia(activeMediaIndex-1)});
$('#bookingForm').onsubmit=async e=>{
  e.preventDefault();
  const f=e.currentTarget,b=f.querySelector('[type=submit]'),m=$('#submitMsg');
  if(b.disabled)return;

  let waWindow=null;
  try{waWindow=window.open('about:blank','yuzyBookingWhatsApp')}catch(_){}

  b.disabled=true;
  b.classList.add('is-sending');
  b.innerHTML='<span class="send-cam">▣</span><span>SENDING BOOKING</span><i></i><i></i><i></i>';
  m.className='submit-msg sending';
  m.innerHTML='<span class="sending-orbit"><b>◉</b><i></i><i></i><i></i></span><span>Securing your booking request…</span>';

  const data=Object.fromEntries(new FormData(f));
  const localPhone=String(data.phone||'').replace(/\D/g,'').replace(/^0+/,'');
  data.whatsappNumber=String(data.countryCode||'94').replace(/\D/g,'')+localPhone;
  data.requiresLocation=$('#needLocation').checked;
  data.status='pending';
  data.createdAt=serverTimestamp();
  data.createdAtClient=new Date().toISOString();
  data.source='website';
  if(!data.requiresLocation){data.location='';data.city='';data.mapLink=''}

  try{
    const saved=await addDoc(collection(db,'bookings'),data);
    const ref=saved.id.slice(0,8).toUpperCase();
    const lines=[
      'Hello YUZY Films,',
      '',
      'I just submitted a new booking request.',
      '',
      `Booking reference: ${ref}`,
      `Name: ${data.name||'-'}`,
      `Shoot type: ${data.shootType||'-'}`,
      `Preferred date: ${data.date||'Flexible'}`,
      `Budget: ${data.budget||'Not decided'}`,
      `My WhatsApp: +${data.whatsappNumber}`,
      data.requiresLocation?`Location: ${(data.location||'')} ${(data.city||'')}`.trim():'',
      '',
      `Story: ${data.story||'-'}`
    ].filter(Boolean).join('\n');
    const waUrl='https://wa.me/971564283096?text='+encodeURIComponent(lines);

    f.reset();
    $('#locationFields').classList.remove('show');
    m.className='submit-msg success';
    m.innerHTML=`<strong>Booking received.</strong><span>Reference: ${ref}. Opening WhatsApp to YUZY Films…</span>`;

    if(waWindow){
      waWindow.location.href=waUrl;
      waWindow.focus();
    }else{
      window.open(waUrl,'_blank','noopener');
    }
  }catch(err){
    if(waWindow && !waWindow.closed)waWindow.close();
    m.className='submit-msg error';
    m.textContent='Booking failed: '+friendlyError(err);
  }finally{
    b.disabled=false;
    b.classList.remove('is-sending');
    b.innerHTML='BOOK NOW ↗';
  }
};
window.addEventListener('load',()=>setTimeout(()=>{const l=$('#loader');l?.classList.add('loader-exit');setTimeout(()=>l?.remove(),700)},400));$('#year').textContent=new Date().getFullYear();applySettings({});renderServices(defaultServices);renderFilters();renderGallery();renderHistory();loadSettings();startRealtimeContent();observe();

// Hide individual broken images without breaking the layout.
window.addEventListener('error', (event) => {
  const target = event.target;
  if (target && target.tagName === 'IMG' && target.closest('.work-card')) {
    target.style.opacity = '0';
  }
}, true);
