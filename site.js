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

const emailLinks = document.querySelectorAll('a[href="mailto:youthoo@t-online.de"]');
if (emailLinks.length) {
  const notice = document.createElement('div');
  notice.className = 'copy-notice';
  notice.setAttribute('role', 'status');
  document.body.append(notice);
  let dismissNotice;

  for (const link of emailLinks) {
    link.title = 'E-Mail-Adresse kopieren';
    link.addEventListener('click', async event => {
      event.preventDefault();
      const email = link.getAttribute('href').slice('mailto:'.length);
      let copied = false;
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch {
        // Support local previews and browsers that deny the Clipboard API.
        const field = document.createElement('textarea');
        field.value = email;
        field.readOnly = true;
        field.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.append(field);
        field.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        } finally {
          field.remove();
          link.focus({preventScroll: true});
        }
      }

      notice.textContent = copied ? 'E-Mail-Adresse kopiert.' : 'Bitte markieren und kopieren: ' + email;
      clearTimeout(dismissNotice);
      dismissNotice = setTimeout(() => { notice.textContent = ''; }, 4000);
    });
  }
}
