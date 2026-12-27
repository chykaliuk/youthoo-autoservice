const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
nav.onclick = () => toggleMenu(false);
document.querySelector('#request')?.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.target);
  const body = ['Guten Tag,','',data.get('note'),'','Fahrzeug: '+data.get('car'),'Name: '+data.get('person')].join('\n');
  location.href = 'mailto:youthoo@t-online.de?subject=Terminanfrage&body='+encodeURIComponent(body);
});
document.querySelector('#loadmap')?.addEventListener('click', () => {
  const frame = document.createElement('iframe');
  frame.title = 'Google Maps – Maria-Merian-Straße 6 in Kiel';
  frame.src = 'https://maps.google.com/maps?q=Maria-Merian-Stra%C3%9Fe%206%2C%2024145%20Kiel&z=16&output=embed';
  document.querySelector('#map').replaceChildren(frame);
});
document.querySelector('.year').textContent = new Date().getFullYear();
