const options = [...document.querySelectorAll('.language-option')];
let selected = localStorage.getItem('tanzacash-language') || 'en';
function render(){
 options.forEach(btn => btn.classList.toggle('selected', btn.dataset.lang === selected));
 const sw = selected === 'sw';
 document.getElementById('languageStatus').textContent = `Current language: ${sw ? 'Kiswahili' : 'English'}`;
 document.getElementById('previewHeadline').textContent = sw ? 'Hatua yako inayofuata inaanza hapa.' : 'Your next move starts here.';
 document.getElementById('previewSub').textContent = sw ? 'Chunguza chaguo za fedha zilizoundwa kwa Tanzania.' : 'Explore finance options built for Tanzania.';
}
options.forEach(btn => btn.addEventListener('click', () => { selected = btn.dataset.lang; render(); }));
document.getElementById('saveLanguage').addEventListener('click', () => {
 localStorage.setItem('tanzacash-language', selected);
 render();
 const btn = document.getElementById('saveLanguage');
 btn.textContent = 'Saved ✓'; setTimeout(() => btn.textContent = 'Save language', 1600);
});
render();
