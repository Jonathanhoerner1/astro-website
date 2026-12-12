// Kauf-Funktion: Stripe → diese Funktion → Telegram an Jonathan + Kontakt in Brevo.
// Stripe ruft sie bei jedem abgeschlossenen Kauf über einen Payment Link auf
// (Ereignis checkout.session.completed). Ohne Zusatzpakete: die Signatur
// wird hier selbst geprüft (HMAC-SHA256 nach Stripe-Doku).
//
// Umgebungsvariablen bei Vercel (nie ins Repo):
//   STRIPE_WEBHOOK_SECRET  whsec_… aus dem Stripe-Webhook-Endpunkt
//   TELEGRAM_BOT_TOKEN     Token des Daily-ToDo-Bots (J.A.R.V.I.S.)
//   TELEGRAM_CHAT_ID       Jonathans Chat
//   BREVO_API_KEY          schon da (Newsletter)
//
// Geburtsdaten gehen nur an Jonathans Telegram, nie nach Brevo (CRM ohne Geburts-/Gesundheitsdaten).

const crypto = require('crypto');
const { bestaetigungSenden } = require('./_bestaetigung');

const LISTE_KUNDEN = 3;          // Brevo-Liste "Kund:innen"
const TOLERANZ_SEKUNDEN = 300;   // Stripe-Empfehlung gegen Wiederholungsangriffe

const ANGEBOTE = {
  astroblick: 'Astroblick',
  reading: '1:1-Reading',
  langfassung_call: 'Langfassung + Call',
  christmas_edition: 'High Premium Christmas Edition',
  christmas_geschenk: '🎁 Christmas Edition als GESCHENK',
  christmas_love: 'Astro Love Christmas Edition (Paar)',
  christmas_love_geschenk: '🎁 Astro Love Christmas als GESCHENK',
  begleitung: 'Monats-Begleitung',
};

function rohdatenLesen(req) {
  return new Promise((resolve, reject) => {
    const teile = [];
    req.on('data', (t) => teile.push(Buffer.isBuffer(t) ? t : Buffer.from(t)));
    req.on('end', () => resolve(Buffer.concat(teile)));
    req.on('error', reject);
  });
}

function signaturPruefen(roh, kopf, geheimnis) {
  if (!kopf || !geheimnis) return false;
  let zeit = null;
  const signaturen = [];
  for (const teil of String(kopf).split(',')) {
    const [k, v] = teil.split('=');
    if (k === 't') zeit = v;
    if (k === 'v1' && v) signaturen.push(v);
  }
  if (!zeit || signaturen.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(zeit)) > TOLERANZ_SEKUNDEN) return false;
  const erwartet = crypto
    .createHmac('sha256', geheimnis)
    .update(`${zeit}.${roh.toString('utf8')}`)
    .digest('hex');
  const a = Buffer.from(erwartet, 'hex');
  return signaturen.some((s) => {
    const b = Buffer.from(s, 'hex');
    return b.length === a.length && crypto.timingSafeEqual(a, b);
  });
}

function feld(sitzung, schluessel) {
  const f = (sitzung.custom_fields || []).find((x) => x.key === schluessel);
  if (!f) return '–';
  return (f.text && f.text.value) || (f.dropdown && f.dropdown.value) || '–';
}

// Kurze, lesbare Gutschein-Nummer aus der Stripe-Sitzung (ohne leicht verwechselbare Zeichen).
function gutscheinNummer(id) {
  const h = crypto.createHash('sha256').update(String(id)).digest();
  const z = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(h.subarray(0, 6), (b) => z[b % z.length]).join('');
}

function euro(cent, waehrung) {
  const betrag = (Number(cent || 0) / 100).toFixed(2).replace('.', ',');
  return `${betrag} ${String(waehrung || 'eur').toUpperCase() === 'EUR' ? '€' : String(waehrung).toUpperCase()}`;
}

async function telegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) throw new Error('Telegram nicht eingerichtet');
  const antwort = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
  });
  if (!antwort.ok) throw new Error(`Telegram ${antwort.status} ${await antwort.text()}`);
}

async function brevoKontakt(email, name) {
  const schluessel = process.env.BREVO_API_KEY;
  if (!schluessel || !email) return;
  const [vorname, ...rest] = String(name || '').trim().split(/\s+/);
  const attribute = {};
  if (vorname) attribute.VORNAME = vorname;
  if (rest.length) attribute.NACHNAME = rest.join(' ');
  const antwort = await fetch('https://api.brevo.com/v3/contacts', {
    method: 'POST',
    headers: { 'api-key': schluessel, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ email, attributes: attribute, listIds: [LISTE_KUNDEN], updateEnabled: true }),
  });
  if (!antwort.ok) throw new Error(`Brevo ${antwort.status} ${await antwort.text()}`);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).end();
    return;
  }

  const roh = await rohdatenLesen(req);
  if (!signaturPruefen(roh, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)) {
    res.status(400).json({ ok: false, fehler: 'signatur' });
    return;
  }

  let ereignis;
  try { ereignis = JSON.parse(roh.toString('utf8')); } catch (e) {
    res.status(400).json({ ok: false });
    return;
  }

  // Andere Ereignisse bestätigen, aber nichts tun.
  if (ereignis.type !== 'checkout.session.completed') {
    res.status(200).json({ ok: true, ignoriert: ereignis.type });
    return;
  }

  const s = ereignis.data.object;
  const angebot = (s.metadata && s.metadata.angebot) || 'unbekannt';
  const name = (s.customer_details && s.customer_details.name) || '–';
  const email = (s.customer_details && s.customer_details.email) || '';
  const test = ereignis.livemode ? '' : '🧪 TEST · ';
  const bezahlt = s.payment_status === 'paid' ? '' : `\n⚠️ Zahlung noch offen (${s.payment_status})`;
  const rabatt = s.total_details && s.total_details.amount_discount
    ? ` (Rabatt ${euro(s.total_details.amount_discount, s.currency)} · Code eingelöst)` : '';

  const geschenk = angebot === 'christmas_geschenk' || angebot === 'christmas_love_geschenk';
  const paar = angebot === 'christmas_love';
  const nr = gutscheinNummer(s.id);
  const angaben = geschenk
    ? `Für: ${feld(s, 'fuer')}\n` +
      `Zustellung: ${feld(s, 'zustellung') === 'am24' ? `am 24.12. an ${feld(s, 'mailbeschenkt')}` : 'Gutschein an Käufer:in'}\n` +
      `Gutschein-Nr.: ${nr}\n` +
      `(Geburtsdaten kommen beim Einlösen per Mail)\n\n`
    : paar
    ? `Person 1: ${feld(s, 'person1')}\n` +
      `Person 2: ${feld(s, 'person2')}\n` +
      `Lieferung: ${feld(s, 'lieferung') === 'am24' ? 'pünktlich zu Heiligabend (24.12.)' : 'so bald wie möglich'}\n\n`
    : `Geburtsdatum: ${feld(s, 'geburtsdatum')}\n` +
      `Geburtszeit: ${feld(s, 'geburtszeit')}\n` +
      `Geburtsort: ${feld(s, 'geburtsort')}\n\n`;
  const text =
    `${test}💫 Neuer Kauf: ${ANGEBOTE[angebot] || angebot}\n` +
    `${name} · ${email}\n` +
    `Betrag: ${euro(s.amount_total, s.currency)}${rabatt}${bezahlt}\n\n` +
    angaben +
    `Stripe: ${s.id}\n\n` +
    `✅ Bestätigungsmail geht automatisch raus.\n` +
    `➡️ Claude Code öffnen: Vorgang + Bestellblatt werden automatisch angelegt.`;

  try {
    await telegram(text);
  } catch (e) {
    console.error('Telegram', s.id, e.message || e);
    // 500 → Stripe versucht es später noch einmal (bis zu 3 Tage). Bis hierhin ist nichts an Kund:innen raus.
    res.status(500).json({ ok: false });
    return;
  }

  // Ab hier nur noch protokollieren: ein Wiederholungsversuch würde sonst Telegram doppeln.
  try { await brevoKontakt(email, name); } catch (e) { console.error('Brevo', s.id, e.message || e); }

  const datum = new Date((s.created || Date.now() / 1000) * 1000)
    .toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric' });
  try {
    const raus = await bestaetigungSenden({
      email, name, angebot, betrag: euro(s.amount_total, s.currency), datum,
      geschenk: geschenk ? {
        fuer: feld(s, 'fuer'), zustellung: feld(s, 'zustellung'), an: feld(s, 'mailbeschenkt'), nr,
        art: angebot === 'christmas_love_geschenk' ? 'love' : '',
      } : null,
      lieferung: paar ? feld(s, 'lieferung') : null,
    });
    if (!raus) throw new Error('keine Mail (Adresse oder Angebot fehlt)');
  } catch (e) {
    console.error('Bestätigung', s.id, e.message || e);
    try { await telegram(`⚠️ Bestätigungsmail an ${email || '–'} ist NICHT rausgegangen (${ANGEBOTE[angebot] || angebot}). Bitte selbst schreiben.`); } catch (_) {}
  }
  res.status(200).json({ ok: true });
};
