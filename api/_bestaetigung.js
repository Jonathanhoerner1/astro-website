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
      'Verschenkst du die Analyse? Dann ist hier dein Gutschein zum Ausdrucken, die Namen kannst du darauf selbst eintragen: <a href="https://www.astro-johnny.com/angebote/gutschein.html" style="color:#c9a45c;">Gutschein öffnen</a>. Schreib mir kurz als Antwort, für wen sie ist. Soll die Analyse direkt an die beschenkte Person gehen, schick mir ihre Mail-Adresse mit. Falls du die Geburtszeit nicht genau kennst oder dich bei den Daten vertippt hast: ebenfalls kurz antworten.',
    ],
  },
  christmas_geschenk: {
    art: 'pdf', titel: 'Dein Geschenk ist bereit', produkt: 'High Premium Christmas Edition (Geschenk)', betreff: 'Dein Weihnachtsgeschenk ist bereit: der Gutschein ✦',
    absaetze: [
      'danke dir und frohe Weihnachten! Du verschenkst die High Premium Christmas Edition: eine vollständige Geburtsbild-Analyse mit 150 bis 160 Seiten in Premium-Ausstattung.',
      '__GUTSCHEIN__',
      'So geht es weiter: Die beschenkte Person schickt mir zum Einlösen ihr Geburtsdatum, ihre Geburtszeit und ihren Geburtsort an hallo@astro-johnny.com. Dann melde ich mich innerhalb von 48 Stunden und sage, wann die Analyse fertig ist. Wer mag, schickt ein Foto mit, daraus wird das Porträt im Gemälde-Stil auf dem Cover.',
      'Kennst du die Geburtsdaten schon und willst es ihr leichter machen? Antworte einfach auf diese Mail.',
    ],
  },
  christmas_love: {
    art: 'pdf', titel: 'Eure Astro Love Christmas Edition', produkt: 'Astro Love · Christmas Edition (Paaranalyse)', betreff: 'Danke & frohe Weihnachten! Eure Paaranalyse ist bestellt ✦',
    absaetze: [
      'schön, dass ihr da seid, und frohe Weihnachten! Deine Bestellung ist angekommen.',
      'Mit euren beiden Geburtsdaten rechne ich eure Charts übereinander und erstelle eure Paaranalyse in Premium-Ausstattung: euer Synastrie-Rad, euer Composit, was ihr einander bringt, Anziehung und Verbindlichkeit, euer Jahr 2027, die Raunächte zu zweit und zum Schluss einen Brief an euch beide. Persönlich für euch erstellt, als PDF an diese Mail.',
      '__LIEFERUNG__',
      'Falls eine Geburtszeit nicht genau bekannt ist oder du dich bei den Daten vertippt hast: Antworte einfach auf diese Mail. Verschenkst du die Analyse an ein Paar? Hier ist dein Gutschein zum Ausdrucken, die Namen kannst du selbst eintragen: <a href="https://www.astro-johnny.com/angebote/gutschein.html?art=love" style="color:#c9a45c;">Gutschein öffnen</a>.',
    ],
  },
  christmas_love_geschenk: {
    art: 'pdf', titel: 'Euer Geschenk ist bereit', produkt: 'Astro Love · Christmas Edition (Geschenk)', betreff: 'Dein Weihnachtsgeschenk ist bereit: der Gutschein für die Paaranalyse ✦',
    absaetze: [
      'danke dir und frohe Weihnachten! Du verschenkst die Astro Love Christmas Edition: eine Paaranalyse mit über 100 Seiten in Premium-Ausstattung, mit Synastrie-Rad, Composit, dem Jahr 2027 und den Raunächten zu zweit.',
      '__GUTSCHEIN__',
      'So geht es weiter: Das Paar schickt mir zum Einlösen von beiden Vorname, Geburtsdatum, Geburtszeit und Geburtsort an hallo@astro-johnny.com. Dann melde ich mich innerhalb von 48 Stunden und sage, wann die Analyse fertig ist.',
      'Kennst du die Geburtsdaten der beiden schon und willst es ihnen leichter machen? Antworte einfach auf diese Mail.',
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

function gutscheinLink({ fuer, von, nr, art }) {
  const q = new URLSearchParams();
  if (fuer && fuer !== '–') q.set('fuer', fuer);
  if (von) q.set('von', von);
  if (nr) q.set('nr', nr);
  if (art) q.set('art', art);
  return `https://www.astro-johnny.com/angebote/gutschein.html?${q.toString()}`;
}

function gutscheinBlock(g, von) {
  const love = g.art === 'love';
  const zustellung = g.zustellung === 'am24'
    ? `An Heiligabend ${love ? 'bekommen' : 'bekommt'} ${esc(g.fuer)} den Gutschein zusätzlich direkt von mir per Mail${g.an && g.an !== '–' ? ` (an ${esc(g.an)})` : ''}, mit deinem Namen als Absender. Du musst nichts mehr tun.`
    : 'Druck ihn aus oder schick ihn weiter, wie es für dich passt.';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px 0;background:#26183f;border:1px solid ${GOLD};border-radius:10px;">
<tr><td style="padding:20px 18px;text-align:center;font-family:${SANS};font-size:15px;line-height:1.6;color:${TEXT};">
<div style="font-size:11px;letter-spacing:3px;color:${GOLD};text-transform:uppercase;">Dein Gutschein</div>
<div style="font-family:${SERIF};font-size:30px;color:${HELL};margin:6px 0 2px 0;">für ${esc(g.fuer && g.fuer !== '–' ? g.fuer : (love ? 'euer Lieblingspaar' : 'deinen Lieblingsmenschen'))}</div>
${love ? `<div style="color:${GOLD};font-size:14px;margin-bottom:4px;">Astro Love · Christmas Edition – eure Paaranalyse</div>` : ''}
<div style="color:${LEISE};font-size:13px;margin-bottom:14px;">Gutschein-Nr. ${esc(g.nr)}</div>
<a href="${gutscheinLink({ fuer: g.fuer, von, nr: g.nr, art: g.art })}" style="display:inline-block;background:${GOLD};color:${KARTE};font-weight:600;text-decoration:none;padding:12px 24px;border-radius:999px;">Gutschein öffnen und drucken</a>
<div style="margin-top:14px;">${zustellung}</div>
</td></tr></table>`;
}

const LIEFERTEXT = {
  am24: 'Du hast dir gewünscht, dass eure Analyse pünktlich zu Heiligabend ankommt: Sie liegt am 24.12. in deinem Postfach.',
  sofort: 'Du hast „so bald wie möglich“ gewählt: Ich mache mich direkt an die Arbeit und schicke euch die Analyse, sobald sie fertig ist.',
};

function mailBauen({ angebot, vorname, betrag, datum, geschenk, name, lieferung }) {
  const t = TEXTE[angebot];
  if (!t) return null;
  const p = (x) => {
    if (x === '__GUTSCHEIN__') return geschenk ? gutscheinBlock(geschenk, vorname) : '';
    if (x === '__LIEFERUNG__') return `<p style="margin:0 0 16px 0;">${LIEFERTEXT[lieferung === 'am24' ? 'am24' : 'sofort']}</p>`;
    return `<p style="margin:0 0 16px 0;">${x}</p>`;
  };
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
${esc(t.produkt || t.titel)} · ${esc(betrag)} · ${esc(datum)}<br>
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

async function bestaetigungSenden({ email, name, angebot, betrag, datum, geschenk, lieferung }) {
  const schluessel = process.env.BREVO_API_KEY;
  if (!schluessel || !email) return false;
  const vorname = String(name || '').trim().split(/\s+/)[0] || '';
  const mail = mailBauen({ angebot, vorname, betrag, datum, geschenk, name, lieferung });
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

module.exports = { mailBauen, bestaetigungSenden, gutscheinLink };
