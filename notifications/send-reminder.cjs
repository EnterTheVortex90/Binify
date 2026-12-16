const webpush = require('web-push');
const { bins, schedule } = require('../schedule-data.js');

const reminder = process.argv.find(arg => arg.startsWith('--reminder='))?.split('=')[1];
const isTest = process.argv.includes('--test');
const subscription = process.env.PUSH_SUBSCRIPTION ? JSON.parse(process.env.PUSH_SUBSCRIPTION) : null;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const publicKey = 'BKWwleip6s9eiVY64m1rOd5R7STQfsETl0qhtAzFoXh26Mmqd7tWIeXvea80P2YWKArHCvAfFL5zlVWZTGK2spM';

if (!subscription || !privateKey) { console.log('Binify notification secrets are not connected yet; no notification sent.'); process.exit(0); }
webpush.setVapidDetails('mailto:binify@users.noreply.github.com', publicKey, privateKey);

function ukDate(offsetDays = 0) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const value = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
  const date = new Date(Date.UTC(Number(value.year), Number(value.month) - 1, Number(value.day) + offsetDays));
  return date.toISOString().slice(0, 10);
}
function label(types) { return types.map(type => bins[type].label).join(', '); }
function prettyDate(date) { return new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${date}T00:00:00Z`)); }
function revisionText(collection) { return collection.revised ? ` Bank holiday revision: originally ${prettyDate(collection.originalDate)}, revised to ${prettyDate(collection.date)}.${collection.note?.includes('Garden') ? ' Garden waste: no service, next collection 20 January 2027.' : ''}` : ''; }

let payload;
if (isTest) payload = { title: 'Binify notifications are working', body: 'Your bin collection reminders are connected.', tag: 'binify-test' };
else {
  const date = ukDate(reminder === 'evening' ? 1 : 0);
  const collection = schedule.find(item => item.date === date);
  const revisedTomorrowOriginal = reminder === 'evening' ? schedule.find(item => item.originalDate === date) : null;
  if (!collection && revisedTomorrowOriginal) {
    payload = { title: 'Binify: bank holiday revision', body: `${label(revisedTomorrowOriginal.types)} was originally due ${prettyDate(revisedTomorrowOriginal.originalDate)}, revised to ${prettyDate(revisedTomorrowOriginal.date)} — do not put bins out tonight.${revisedTomorrowOriginal.note?.includes('Garden') ? ' Garden waste: no service, next collection 20 January 2027.' : ''}`, tag: `binify-revision-${revisedTomorrowOriginal.originalDate}` };
  } else {
    if (!collection) { console.log(`No collection due for ${date}; no notification sent.`); process.exit(0); }
    payload = reminder === 'evening'
      ? { title: 'Binify: bins out tonight', body: `${label(collection.types)} collection tomorrow, ${prettyDate(collection.date)}.${revisionText(collection)}`, tag: `binify-evening-${date}` }
      : { title: 'Binify: collection today', body: `${label(collection.types)} collection today, ${prettyDate(collection.date)}.${revisionText(collection)}`, tag: `binify-morning-${date}` };
  }
}

webpush.sendNotification(subscription, JSON.stringify(payload)).then(() => console.log('Binify notification sent.'));
