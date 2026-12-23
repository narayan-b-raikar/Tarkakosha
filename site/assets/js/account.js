// Signing in with an email address (only on the server version of the website).
import { h, announce } from './util.js';
import { t, href, settings } from './ui.js';
import { api } from './data.js';

let me;

/** The reader who has signed in, or null. */
export async function whoAmI(fresh = false) {
  if (me === undefined || fresh) me = (await api('GET', 'me')).user;
  return me;
}

export function setUser(user) { me = user; }

let uid = 0;

/** Two steps: the address, then the code from the mail. Every message is spoken
 *  and the focus goes to the field that comes next. */
export function signInForm({ why = '', done, level = 3 }) {
  uid += 1;
  const id = (x) => `signin-${uid}-${x}`;
  const error = h('p', { class: 'field-error', id: id('error'), role: 'alert' });
  const email = h('input', {
    id: id('email'), type: 'email', autocomplete: 'email', maxlength: '254', 'aria-describedby': id('consent'),
  });
  const ask = h('button', { type: 'submit', class: 'btn btn-primary' }, t('send_code'));
  const first = h('form', { novalidate: true },
    h('label', { for: id('email') }, t('email')),
    h('p', { class: 'hint', id: id('consent') }, t('email_consent')), email,
    h('div', { class: 'row-actions submit-row' }, ask));

  const code = h('input', {
    id: id('code'), type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '12', 'aria-describedby': id('sent'),
  });
  const sent = h('p', { class: 'hint', id: id('sent') });
  const enter = h('button', { type: 'submit', class: 'btn btn-primary' }, t('sign_in'));
  const again = h('button', { type: 'button', class: 'btn btn-quiet' }, t('send_again'));
  const other = h('button', { type: 'button', class: 'btn btn-quiet' }, t('other_email'));
  const second = h('form', { novalidate: true, hidden: true },
    h('label', { for: id('code') }, t('code_label')), sent, code,
    h('div', { class: 'row-actions submit-row' }, enter, again, other));

  const fail = (message, field) => {
    error.textContent = '';
    // A new text in an alert is spoken even when it is the same as before.
    setTimeout(() => { error.textContent = message; }, 30);
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  };
  const run = (button, field, work) => async (e) => {
    e?.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    error.textContent = '';
    field.removeAttribute('aria-invalid');
    try { await work(); } catch (err) { fail(err.message, field); } finally { button.disabled = false; }
  };
  const request = async () => {
    const to = email.value.trim();
    await api('POST', 'signin', { email: to, lang: settings.lang });
    sent.textContent = t('code_sent', { email: to });
    first.hidden = true;
    second.hidden = false;
    code.value = '';
    code.focus();
    announce(sent.textContent);
  };
  first.addEventListener('submit', run(ask, email, request));
  again.addEventListener('click', run(again, code, request));
  other.addEventListener('click', () => {
    error.textContent = '';
    second.hidden = true;
    first.hidden = false;
    email.focus();
  });
  second.addEventListener('submit', run(enter, code, async () => {
    const { user } = await api('POST', 'verify', { email: email.value.trim(), code: code.value });
    setUser(user);
    announce(t('signed_in_as', { email: user.email }));
    done(user);
  }));
  const title = h(`h${level}`, { tabindex: '-1', id: id('title') }, t('sign_in'));
  return h('section', { class: 'sign-in', 'aria-labelledby': id('title') }, title, why ? h('p', {}, why) : null, first, second, error);
}

export async function viewAccount() {
  const title = t('account');
  const page = h('div', {});
  const draw = async (fresh) => {
    const user = await whoAmI(fresh);
    page.replaceChildren(...(user ? signedIn(user, draw) : [signInForm({ why: t('sign_in_why'), level: 2, done: async () => { await draw(); page.querySelector('.who')?.focus(); } })]));
  };
  await draw(true);
  return { title: `${title} – ${t('site_title')}`, body: [h('h1', { tabindex: '-1' }, title), page] };
}

function signedIn(user, draw) {
  const error = h('p', { class: 'field-error', id: 'account-error', role: 'alert' });
  const name = h('input', { id: 'account-name', type: 'text', maxlength: '60', autocomplete: 'name', value: user.name, 'aria-describedby': 'account-name-hint' });
  const save = h('button', { type: 'submit', class: 'btn btn-primary' }, t('save_name'));
  const form = h('form', { novalidate: true },
    h('label', { for: 'account-name' }, t('shown_name')),
    h('p', { class: 'hint', id: 'account-name-hint' }, t('shown_name_hint')), name,
    h('div', { class: 'row-actions submit-row' }, save), error);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.textContent = '';
    name.removeAttribute('aria-invalid');
    try {
      const { user: now } = await api('POST', 'me', { name: name.value });
      setUser(now);
      name.value = now.name;
      announce(t('name_saved'));
    } catch (err) { error.textContent = err.message; name.setAttribute('aria-invalid', 'true'); name.focus(); }
  });
  const leave = (method, path, key) => async () => {
    try {
      await api(method, path, {});
      setUser(null);
      await draw();
      announce(t(key));
      document.querySelector('#view h1')?.focus();
    } catch (err) { error.textContent = err.message; }
  };
  const out = h('button', { type: 'button', class: 'btn btn-quiet' }, t('sign_out'));
  out.addEventListener('click', leave('POST', 'signout', 'signed_out'));
  const drop = h('button', { type: 'button', class: 'btn btn-danger' }, t('forget_me'));
  drop.addEventListener('click', () => { if (confirm(t('forget_sure'))) leave('DELETE', 'me', 'forgotten')(); });
  return [
    h('p', { class: 'who', tabindex: '-1' }, t('signed_in_as', { email: user.email })), form,
    h('div', { class: 'row-actions submit-row' }, out, drop),
  ];
}

/** The page that the link in the mail opens. A button does the signing in, because
 *  some mail programs open every link once by themselves and would use it up. */
export function viewSignInLink(route) {
  const title = t('sign_in');
  const error = h('p', { class: 'field-error', role: 'alert' });
  const button = h('button', { type: 'button', class: 'btn btn-primary' }, t('sign_in_now'));
  const box = h('div', {}, h('p', {}, t('link_page')), button, error);
  // The link works once; it does not stay in the address or the history.
  history.replaceState(null, '', '#/signin');
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const { user } = await api('POST', 'verify', { link: route.token });
      setUser(user);
      const ok = h('p', { tabindex: '-1' }, t('link_done', { email: user.email }));
      box.replaceChildren(ok, h('p', {}, h('a', { href: href.account() }, t('account'))));
      ok.focus();
    } catch (err) {
      error.textContent = err.message;
      box.append(h('p', {}, h('a', { href: href.account() }, t('send_again'))));
      button.disabled = false;
    }
  });
  return { title: `${title} – ${t('site_title')}`, body: [h('h1', { tabindex: '-1' }, title), route.token ? box : h('p', {}, h('a', { href: href.account() }, t('account')))] };
}
