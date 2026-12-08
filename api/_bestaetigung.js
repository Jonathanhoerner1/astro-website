// Bestätigungsmail an Kund:innen nach einem Kauf über Stripe (verschickt über Brevo).
// Enthält bewusst die Vertragsbestätigung samt Zustimmung zum vorzeitigen Beginn
// (Widerrufsrecht, § 356 BGB: Bestätigung auf dauerhaftem Datenträger) und den Skool-Link als Geschenk.
// Wird von stripe-webhook.js benutzt; der Unterstrich im Namen hält die Datei aus den öffentlichen Routen.

const ABSENDER = { name: 'Astro Johnny', email: 'hallo@astro-johnny.com' };
const SKOOL = 'https://www.skool.com/astro-johnny-kosmos-community-6060/about';

const GOLD = '#c9a45c', TEXT = '#ddd3c4', HELL = '#f3ecdf', GRUND = '#120a24', KARTE = '#1d1236', RAND = '#3a2a5e', LEISE = '#8f84a3';
const SERIF = "'Cormorant Garamond',Georgia,'Times New Roman',serif";
const SANS = 'Inter,Helvetica,Arial,sans-serif';

// art: pdf = digitale Inhalte, dienst = Dienstleistung (für den Widerrufs-Satz)
const TEXTE = {
  astroblick: {
    art: 'pdf', titel: 'Dein Astroblick', betreff: 'Danke! Dein Astroblick ist bestellt ✦',
    absaetze: [
      'schön, dass du da bist. Deine Bestellung ist angekommen, und ich mache mich an deinen Astroblick.',
      'Mit deinen Geburtsdaten rechne ich dein Geburtsbild und schreibe dir, was Sonne, Mond und Aszendent über dich erzählen. Das PDF schicke ich dir persönlich per Mail, in der Regel innerhalb weniger Tage.',
      'Falls du deine Geburtszeit nicht genau kennst oder du dich bei den Daten vertippt hast: Antworte einfach auf diese Mail.',
    ],
  },
  reading: {
    art: 'dienst', titel: 'Dein 1:1-Reading', betreff: 'Danke! Dein Reading ist gebucht ✦',
    absaetze: [
      'schön, dass du da bist. Deine Buchung ist angekommen.',
      'Innerhalb von 48 Stunden melde ich mich bei dir, damit wir einen Termin für unseren Videocall ausmachen. Bis dahin bereite ich dein Geburtsbild vor.',
      'Wenn es etwas gibt, das dich gerade besonders beschäftigt, schreib es mir gern als Antwort auf diese Mail. Dann kann ich mich gezielt darauf vorbereiten.',
    ],
  },
  langfassung_call: {
    art: 'pdf', titel: 'Deine Geburtsbild-Langfassung', betreff: 'Danke! Deine Langfassung ist bestellt ✦',
    absaetze: [
      'schön, dass du da bist. Deine Bestellung ist angekommen.',
      'Innerhalb von 48 Stunden melde ich mich bei dir, mit ein paar Fragen zu deinem Leben, damit deine Analyse wirklich zu dir passt. Danach schreibe ich deine Langfassung, und wenn sie fertig ist, gehen wir sie gemeinsam im Besprechungs-Call durch.',
      'Falls du deine Geburtszeit nicht genau kennst oder dich bei den Daten vertippt hast: Antworte einfach auf diese Mail.',
    ],
  },
  christmas_edition: {
    art: 'pdf', titel: 'Deine High Premium Christmas Edition', betreff: 'Danke & frohe Weihnachten! Deine Christmas Edition ist bestellt ✦',
    absaetze: [
      'schön, dass du da bist, und frohe Weihnachten! Deine Bestellung ist angekommen.',
      'Innerhalb von 48 Stunden melde ich mich bei dir, mit ein paar Fragen zu deinem Leben, damit deine Langfassung wirklich zu dir passt. Wenn du magst, schickst du mir dann ein Foto von dir (oder von dem Menschen, den du beschenkst): Daraus wird das Porträt im Gemälde-Stil auf dem Cover. Ohne Foto bekommt deine Analyse ein Kosmos-Cover.',
      'Verschenkst du die Analyse? Dann schreib mir einfach als Antwort auf diese Mail, für wen sie ist. Falls du die Geburtszeit nicht genau kennst oder dich bei den Daten vertippt hast: ebenfalls kurz antworten.',
    ],
  },
  begleitung: {
    art: 'dienst', titel: 'Deine Monats-Begleitung', betreff: 'Danke! Deine Begleitung startet ✦',
    absaetze: [
      'schön, dass du dabei bist. Deine Buchung ist angekommen.',
      'Innerhalb von 48 Stunden melde ich mich bei dir, damit wir unseren ersten Termin ausmachen. Bis dahin bereite ich dein Geburtsbild vor.',
      'Schreib mir gern schon jetzt als Antwort auf diese Mail, was du dir von diesem Monat wünschst.',
    ],
  },
};

const WIDERRUF = {
  pdf: 'Du hast beim Kauf ausdrücklich verlangt, dass ich vor Ablauf der Widerrufsfrist mit deiner Analyse beginne, und bestätigt, dass du dadurch dein Widerrufsrecht verlierst.',
  dienst: 'Du hast beim Kauf ausdrücklich verlangt, dass ich vor Ablauf der Widerrufsfrist beginne, und bestätigt, dass du dein Widerrufsrecht bei vollständiger Erbringung der Leistung verlierst.',
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
}

function mailBauen({ angebot, vorname, betrag, datum }) {
  const t = TEXTE[angebot];
  if (!t) return null;
  const p = (x) => `<p style="margin:0 0 16px 0;">${x}</p>`;
  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t.betreff)}</title></head>
<body style="margin:0;padding:0;background:${GRUND};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${GRUND};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${KARTE};border:1px solid ${RAND};border-radius:14px;">
<tr><td style="padding:36px 36px 8px 36px;text-align:center;">
<div style="font-family:${SANS};font-size:11px;letter-spacing:3px;color:${GOLD};text-transform:uppercase;">Astro Johnny · Bestätigung</div>
<h1 style="margin:18px 0 6px 0;font-family:${SERIF};font-weight:500;font-size:34px;line-height:1.15;color:${HELL};">${esc(t.titel)}</h1>
<div style="font-family:Georgia,serif;font-size:18px;color:${GOLD};letter-spacing:6px;">✦ ✦ ✦</div>
</td></tr>
<tr><td style="padding:20px 36px 8px 36px;font-family:${SANS};font-size:16px;line-height:1.7;color:${TEXT};">
${p(`Hallo${vorname ? ' ' + esc(vorname) : ''},`)}
${t.absaetze.map(p).join('\n')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px 0;background:#26183f;border-left:3px solid ${GOLD};border-radius:6px;">
<tr><td style="padding:16px 18px;font-family:${SANS};font-size:15px;line-height:1.6;color:${TEXT};">
<strong style="color:${HELL};">Ein Geschenk für dich:</strong> Komm in meine Kosmos-Community auf Skool. Dort findest du Austausch, Impulse und alles rund um die Arbeit mit deinem Geburtsbild.
<div style="text-align:center;margin:16px 0 4px 0;"><a href="${SKOOL}" style="display:inline-block;background:${GOLD};color:${KARTE};font-family:${SANS};font-size:15px;font-weight:600;text-decoration:none;padding:12px 24px;border-radius:999px;">Zur Kosmos-Community</a></div>
</td></tr></table>
<p style="margin:22px 0 0 0;">Herzlich,<br><span style="font-family:${SERIF};font-size:24px;color:${HELL};">Jonathan</span></p>
</td></tr>
<tr><td style="padding:22px 36px 8px 36px;font-family:${SANS};font-size:13px;line-height:1.6;color:${LEISE};">
<strong style="color:${TEXT};">Deine Bestellung</strong><br>
${esc(t.titel)} · ${esc(betrag)} · ${esc(datum)}<br>
Gemäß § 19 UStG wird keine Umsatzsteuer berechnet. Deine Rechnung kommt in einer separaten Mail von Stripe.<br><br>
${WIDERRUF[t.art]} Es gelten meine <a href="https://www.astro-johnny.com/#agb" style="color:${LEISE};">AGB mit Widerrufsbelehrung</a>.
</td></tr>
<tr><td style="padding:18px 36px 22px 36px;border-top:1px solid ${RAND};font-family:${SANS};font-size:12px;line-height:1.6;color:${LEISE};text-align:center;">
Jonathan Hörner · Eschenbach 12 · 91224 Pommelsbrunn<br>
<a href="https://www.astro-johnny.com/#impressum" style="color:${LEISE};">Impressum</a> · <a href="https://www.astro-johnny.com/#datenschutz" style="color:${LEISE};">Datenschutz</a> · <a href="https://www.astro-johnny.com" style="color:${GOLD};text-decoration:none;">astro-johnny.com</a>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
  return { betreff: t.betreff, html };
}

async function bestaetigungSenden({ email, name, angebot, betrag, datum }) {
  const schluessel = process.env.BREVO_API_KEY;
  if (!schluessel || !email) return false;
  const vorname = String(name || '').trim().split(/\s+/)[0] || '';
  const mail = mailBauen({ angebot, vorname, betrag, datum });
  if (!mail) return false;
  const antwort = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': schluessel, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: ABSENDER, replyTo: ABSENDER,
      to: [{ email, name: name || undefined }],
      subject: mail.betreff, htmlContent: mail.html,
      tags: ['kauf-bestaetigung', angebot],
    }),
  });
  if (!antwort.ok) throw new Error(`Brevo-Mail ${antwort.status} ${await antwort.text()}`);
  return true;
}

module.exports = { mailBauen, bestaetigungSenden };
