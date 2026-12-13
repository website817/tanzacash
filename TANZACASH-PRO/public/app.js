const toast = message => {
 const el=document.getElementById('toast'); el.textContent=message; el.classList.add('show');
 clearTimeout(window.toastTimer); window.toastTimer=setTimeout(()=>el.classList.remove('show'),2800);
};
const translations = {
 sw: {
  ".announcement":"🇹🇿 Imetengenezwa kwa Tanzania • Bei zote zinaonyeshwa kwa Shilingi za Tanzania (TZS)",
  ".header nav a:nth-child(1)":"Chaguo za mikopo",".header nav a:nth-child(2)":"Jinsi inavyofanya kazi",".header nav a:nth-child(3)":"Kwa nini TanzaCash",".header nav a:nth-child(4)":"Maswali",
  ".sign-in":"Ingia ↗",".eyebrow":"NJIA BORA YA KUPANGA MAISHA YAKO",
  ".hero h1":"Hatua yako<br>ijayo <span>inaanzia hapa.</span>",
  ".hero-copy>p":"Chunguza chaguo za fedha zinazozingatia malengo yako ya maisha. Taarifa zilizo wazi, hatua rahisi na huduma ya kidijitali iliyoundwa kwa Tanzania.",
  ".hero .btn-green":"Chunguza chaguo za mkopo →",".text-link":"▶ Jifunze jinsi inavyofanya kazi",
  ".hero-assurance":"✓ Taarifa zilizo wazi　 ✓ Bei kwa TZS　 ✓ Imeundwa kwa simu",
  ".section-heading .eyebrow":"CHUNGUZA CHAGUO ZAKO",
  ".section-heading h2":"Fedha kwa ajili ya<br><em>mambo muhimu kwako.</em>",
  ".section-heading>p":"Chagua aina inayolingana na lengo lako. Upatikanaji wa bidhaa na masharti ya mwisho hutegemea vibali husika.",
  ".personal h3":"Fedha binafsi",".personal>p":"Kwa mipango ya maisha, mahitaji ya kila siku na hatua muhimu.",
  ".business h3":"Fedha za biashara",".business>p":"Kwa wajasiriamali walio tayari kuwekeza katika hatua inayofuata.",
  ".emergency h3":"Fedha za dharura",".emergency>p":"Kwa gharama zisizotarajiwa zinazohitaji mipango makini.",
  ".feature-copy h2":"Maamuzi mazuri<br>huanza na <em>uwazi.</em>",
  ".feature-copy>p":"Bidhaa za kifedha zinapaswa kueleweka kwa urahisi. Dhana ya jukwaa letu inaweka taarifa zilizo wazi, maamuzi yenye uwajibikaji na taarifa muhimu katikati ya huduma.",
  ".how-section .center-heading h2":"Hatua tatu. <em>Njia moja iliyo wazi.</em>",
  ".how-section .center-heading>p":"Mfano wa jinsi huduma ya mikopo iliyoidhinishwa kikamilifu inavyoweza kufanya kazi.",
  ".calculator-copy h2":"Panga kiasi<br>unachohitaji.",
  ".calculator-copy>p":"Tumia kikokotoo hiki kuangalia kiasi. Hakikokotoi riba, hakiidhinishi mkopo wala kutuma maombi.",
  ".faq-section .center-heading h2":"Maswali yanayoulizwa mara kwa mara.",
  ".cta-section h2":"Fanya hatua yako<br><em>ijayo kwa uhakika.</em>",
  ".cta-section p":"Chunguza mfano wa jukwaa na ujifunze kuhusu huduma za kifedha za kidijitali zenye uwajibikaji.",
  ".cta-section .btn":"Chunguza jukwaa →"
 }
};
function applyLanguage(){
 const lang=localStorage.getItem('tanzacash-language')||'en';
 document.documentElement.lang=lang;
 if(lang==='sw'){
  Object.entries(translations.sw).forEach(([selector,value])=>{
   const el=document.querySelector(selector); if(el) el.innerHTML=value;
  });
  const faq=[...document.querySelectorAll('.faq-list summary')];
  const questions=['Je, TANZACASH inatoa mikopo kwa sasa?','Jukwaa linatumia sarafu gani?','Je, ninaweza kulipa kwa pesa za simu?','Maombi halisi yatafunguliwa lini?'];
  faq.forEach((el,i)=>{if(questions[i]) el.innerHTML=questions[i]+'<span>＋</span>';});
  const answers=[
   'Hapana. Hii ni tovuti ya majaribio tu. Haitoi mikopo, haipokei maombi ya mikopo wala makusanyo ya marejesho.',
   'Jukwaa limeundwa kwa Tanzania na linaonyesha kiasi kwa Shilingi za Tanzania (TZS).',
   'Huduma za malipo ya simu hazijawashwa katika toleo hili la majaribio. Njia za malipo zitathibitishwa baada ya kuunganishwa rasmi na kupata vibali vinavyohitajika.',
   'Baada tu ya mwendeshaji kupata vibali vyote vinavyohitajika na kukamilisha masharti ya ulinzi wa wateja, faragha na usalama.'
  ];
  document.querySelectorAll('.faq-list details p').forEach((el,i)=>{if(answers[i])el.textContent=answers[i];});
  const howTitles=['Fungua akaunti yako','Kagua chaguo zako','Fuatilia maendeleo'];
  const howText=['Fungua akaunti na ukamilishe uthibitishaji wa utambulisho na ridhaa.','Elewa vigezo, gharama zote, ada na tarehe za marejesho.','Angalia taarifa za maombi na weka taarifa muhimu za akaunti pamoja.'];
  document.querySelectorAll('.step h3').forEach((el,i)=>{if(howTitles[i])el.textContent=howTitles[i];});
  document.querySelectorAll('.step p').forEach((el,i)=>{if(howText[i])el.textContent=howText[i];});
 }
}
applyLanguage();
document.getElementById('menuToggle').addEventListener('click',()=>document.getElementById('nav').classList.toggle('open'));
document.querySelectorAll('#nav a').forEach(a=>a.addEventListener('click',()=>document.getElementById('nav').classList.remove('open')));
document.getElementById('signInBtn').addEventListener('click',()=>toast('Ingia kwa wateja itawezeshwa baada ya kuweka usalama wa akaunti.'));
document.getElementById('languageBtn').addEventListener('click',()=>toast('Badilisha lugha kupitia dashibodi ya msimamizi.'));
document.querySelectorAll('[data-choice]').forEach(button=>button.addEventListener('click',()=>toast(`${button.dataset.choice}: maelezo haya ni ya mfano tu.`)));
const slider=document.getElementById('amountRange'); const fmt=n=>Number(n).toLocaleString('en-TZ');
function updateAmount(){
 const amount=Number(slider.value), fee=Math.round(amount*.15);
 document.getElementById('amountText').textContent=`TZS ${fmt(amount)}`;
 document.getElementById('amountBig').innerHTML=`${fmt(amount)} <small>TZS</small>`;
 document.getElementById('feeValue').textContent=`TZS ${fmt(fee)}`;
 document.getElementById('netValue').textContent=`TZS ${fmt(amount-fee)}`;
 document.getElementById('separateValue').textContent=`TZS ${fmt(amount+fee)} total`;
}
slider.addEventListener('input',updateAmount); updateAmount();
document.querySelectorAll('.faq-list details').forEach(item=>item.addEventListener('toggle',()=>{item.querySelector('summary span').textContent=item.open?'−':'＋';}));
