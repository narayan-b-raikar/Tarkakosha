// The sign-in mail, sent through Resend (https://resend.com).
const TEXTS = {
  sa: {
    subject: 'तर्ककोषः – प्रवेशसङ्केतः {code}',
    lines: ['तर्ककोषे प्रवेष्टुम् अयं सङ्केतः लिख्यताम्:', '{code}', 'अथवा अयं सम्पर्कः उद्घाट्यताम्:', '{link}',
      'सङ्केतः सम्पर्कः च १५ निमेषान् यावत् एकवारमेव उपयुज्यते। भवता न प्रार्थितं चेत् इदं पत्रम् उपेक्ष्यताम्।'],
  },
  kn: {
    subject: 'ತರ್ಕಕೋಶ – ಸೈನ್ ಇನ್ ಕೋಡ್ {code}',
    lines: ['ತರ್ಕಕೋಶಕ್ಕೆ ಸೈನ್ ಇನ್ ಆಗಲು ಈ ಕೋಡ್ ಬರೆಯಿರಿ:', '{code}', 'ಅಥವಾ ಈ ಕೊಂಡಿಯನ್ನು ತೆರೆಯಿರಿ:', '{link}',
      'ಕೋಡ್ ಮತ್ತು ಕೊಂಡಿ 15 ನಿಮಿಷ ಮಾತ್ರ, ಒಂದೇ ಬಾರಿ ಕೆಲಸ ಮಾಡುತ್ತವೆ. ನೀವು ಕೇಳಿಲ್ಲದಿದ್ದರೆ ಈ ಇಮೇಲ್ ಅನ್ನು ಬಿಟ್ಟುಬಿಡಿ.'],
  },
  en: {
    subject: 'Tarkakosha – sign-in code {code}',
    lines: ['Enter this code to sign in to Tarkakosha:', '{code}', 'Or open this link:', '{link}',
      'The code and the link work once, for 15 minutes. If you did not ask for this, ignore this email.'],
  },
};

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function letter({ code, link, lang }) {
  const l = TEXTS[lang] ? lang : 'en';
  const fill = (s) => s.replace('{code}', code).replace('{link}', link);
  const lines = TEXTS[l].lines.map(fill);
  const html = lines.map((s) => {
    if (s === link) return `<p><a href="${esc(link)}">${esc(link)}</a></p>`;
    if (s === code) return `<p style="font-size:1.6em;font-weight:bold;letter-spacing:.15em">${code}</p>`;
    return `<p>${esc(s)}</p>`;
  }).join('');
  return { subject: fill(TEXTS[l].subject), text: lines.join('\n\n'), html: `<div lang="${l}">${html}</div>` };
}

export async function mail(env, { to, code, link, lang }) {
  if (!env.RESEND_KEY || !env.MAIL_FROM) throw new Error('RESEND_KEY or MAIL_FROM is not set');
  const res = await fetch(`${env.RESEND_URL || 'https://api.resend.com'}/emails`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [to], ...letter({ code, link, lang }) }),
  });
  if (!res.ok) console.error(`mail service: HTTP ${res.status}`);
  return res.ok;
}
