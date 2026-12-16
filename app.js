const { bins, schedule: rawSchedule } = window.BinifySchedule;
const { dayLabel, getUpcomingCollections, nextRefreshTime } = window.BinifyLogic;
document.querySelector('#app-version').textContent = `Mobile v${window.BinifyMobileVersion || '1.0.0'}`;
const schedule = rawSchedule.map(collection => ({ ...collection, date: new Date(`${collection.date}T00:00:00`), originalDate: collection.originalDate ? new Date(`${collection.originalDate}T00:00:00`) : undefined }));
function revisionNote(collection) { return collection.revised ? `<p class="revision-note"><svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Bank holiday change</p>` : ''; }
function gardenNote(collection) { return collection.note && collection.note.includes('Garden waste: no service') ? '<p class="garden-note"><span class="info-icon" aria-hidden="true">i</span>No garden waste collection</p>' : ''; }
const format = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const shortWeekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const shortMonth = new Intl.DateTimeFormat('en-GB', { month: 'short' });
const monthYear = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
function binIcon(type) {
  const { label } = bins[type];
  return `<svg class="bin-icon" viewBox="0 0 32 40" role="img" aria-label="${label} bin" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 5h6"/><path d="M5 9h22"/><path d="M8 9l1.6 25h12.8L24 9"/><path d="M12 15v13M16 15v13M20 15v13" stroke-opacity=".55"/></svg>`;
}
function binPills(types, compact = false) { const labels = { food: 'Food', garden: 'Garden', general: 'General', glass: 'Glass', recycling: 'Recycle' }; return types.map(type => `<span class="bin-pill" data-type="${type}">${binIcon(type)}${compact ? labels[type] : bins[type].label}</span>`).join(''); }
const lastCollectionDate = schedule.at(-1).date;
function setCalendarStatus(today) {
  const status = document.querySelector('#calendar-status');
  const daysRemaining = Math.ceil((lastCollectionDate - today) / 86400000);
  status.className = 'calendar-status';
  if (daysRemaining < 0) { status.classList.add('expired'); status.textContent = 'This collection calendar has ended. Add the new calendar when it is available.'; }
  else if (daysRemaining <= 31) { status.classList.add('warning'); status.textContent = `Your calendar ends in ${daysRemaining} days. Add the next calendar when it is available.`; }
  else status.textContent = `Your current collection calendar runs until ${monthYear.format(lastCollectionDate)}.`;
}
function render() {
  const now = new Date(); const today = new Date(now); today.setHours(0, 0, 0, 0);
  const upcoming = getUpcomingCollections(schedule, now);
  const next = upcoming[0];
  const card = document.querySelector('.next-card');
  const upcomingList = document.querySelector('#upcoming-list');
  const upcomingCount = document.querySelector('#upcoming-count');
  const following = document.querySelector('#desktop-following');
  const laterCollections = upcoming.slice(1, 3);
  setCalendarStatus(today);
  document.querySelector('#bin-legend').innerHTML = Object.entries(bins).map(([type, bin]) => `<div class="legend-item">${binIcon(type)}<span>${bin.label}</span></div>`).join('');
  upcomingList.innerHTML = laterCollections.map(collection => { const { date, types } = collection; return `<article class="collection-row"><div class="date-box"><span>${shortWeekday.format(date)}</span><strong>${date.getDate()} ${shortMonth.format(date)}</strong></div><div class="row-content"><p>${types.map(type => bins[type].label).join(' · ')}</p>${revisionNote(collection)}</div><span class="chevron" aria-hidden="true">\u203a</span></article>`; }).join('') + laterCollections.map(gardenNote).join('');
  upcomingCount.textContent = laterCollections.length === 0 ? 'No later collections' : laterCollections.length === 1 ? '1 later collection' : `${laterCollections.length} later collections`;
  following.hidden = true;
  following.innerHTML = '';
  card.classList.remove('today', 'tomorrow', 'tonight');
  if (!next) { document.querySelector('#next-collection').innerHTML = '<p class="next-date">Calendar needs updating</p><p class="countdown">There are no future collection dates available.</p>'; return; }
  const days = Math.round((next.date - today) / 86400000);
  if (days === 0) card.classList.add('today'); else if (days === 1 && now.getHours() >= 18) card.classList.add('tonight'); else if (days === 1) card.classList.add('tomorrow');
  document.querySelector('#next-collection').innerHTML = `<p class="next-date">${format.format(next.date)}</p>${days <= 1 ? `<p class="countdown">${dayLabel(days, now.getHours())}</p>` : ''}${revisionNote(next)}<div class="bin-row">${binPills(next.types, Boolean(window.binifyDesktop))}</div>${gardenNote(next)}`;
  if (window.binifyDesktop && upcoming[1]) { following.hidden = false; following.innerHTML = `<p class="eyebrow">After that</p><div class="following-row"><strong>${format.format(upcoming[1].date)}</strong>${revisionNote(upcoming[1])}<div class="following-bins">${binPills(upcoming[1].types, true)}</div></div>`; }
}
render();
function updateConnectionStatus() { const status = document.querySelector('#connection-status'); const online = navigator.onLine; status.className = `connection-status${online ? '' : ' offline'}`; status.textContent = online ? 'Online - calendar available offline' : 'Offline - using saved calendar'; }
window.addEventListener('online', updateConnectionStatus);
window.addEventListener('offline', updateConnectionStatus);
updateConnectionStatus();
function refreshForCurrentDay() { render(); updateConnectionStatus(); }
function scheduleClockRefresh() {
  const now = new Date();
  const nextRefresh = nextRefreshTime(now);
  setTimeout(() => { refreshForCurrentDay(); scheduleClockRefresh(); }, nextRefresh - now);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshForCurrentDay(); });
scheduleClockRefresh();
const updateBanner = document.querySelector('#update-banner'); const refreshButton = document.querySelector('#refresh-app');
function showUpdateAvailable() { updateBanner.hidden = false; }
refreshButton.addEventListener('click', async () => { refreshButton.disabled = true; const registration = await navigator.serviceWorker?.getRegistration(); await registration?.update(); window.location.assign(`./?update=${Date.now()}`); });
if (!window.binifyDesktop && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  const checkPublishedVersion = async () => { try { const response = await fetch(`./mobile-version.js?check=${Date.now()}`, { cache: 'no-store' }); const text = await response.text(); const published = text.match(/BinifyMobileVersion\s*=\s*['\"]([^'\"]+)/)?.[1]; if (published && published !== window.BinifyMobileVersion) showUpdateAvailable(); } catch {} };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) showUpdateAvailable(); });
  window.addEventListener('load', async () => { const registration = await navigator.serviceWorker.register(`./sw.js?v=${window.BinifyMobileVersion}`, { updateViaCache: 'none' }); if (registration.waiting) showUpdateAvailable(); registration.addEventListener('updatefound', () => { const worker = registration.installing; worker?.addEventListener('statechange', () => { if (worker.state === 'activated' && hadController) showUpdateAvailable(); }); }); registration.update().catch(() => {}); checkPublishedVersion(); });
}
if (window.binifyDesktop) {
  document.body.classList.add('desktop-app');
  const control = document.querySelector('#notification-control'); const bell = document.querySelector('#notification-bell'); const menu = document.querySelector('#notification-menu'); const options = [...menu.querySelectorAll('button')];
  const desktopUpdateStatus = document.querySelector('#desktop-update-status'); let updateStatusTimer;
  control.hidden = false;
  const applyPreferences = preferences => { bell.classList.toggle('on', preferences.notifications); bell.setAttribute('aria-label', preferences.notifications ? 'Notifications on - notification options' : 'Notifications off - notification options'); options.forEach(option => option.classList.toggle('active', (option.dataset.notifications === 'on') === preferences.notifications)); };
  window.binifyDesktop.getPreferences().then(applyPreferences); window.binifyDesktop.onPreferencesChanged(applyPreferences);
  window.binifyDesktop.onReminderFlash(() => {
    const widget = document.querySelector('.app-shell');
    widget.classList.remove('reminder-flash');
    void widget.offsetWidth;
    widget.classList.add('reminder-flash');
  });
  window.binifyDesktop.onUpdateStatus(status => {
    clearTimeout(updateStatusTimer);
    desktopUpdateStatus.textContent = status;
    desktopUpdateStatus.hidden = false;
    if (!status.includes('Downloading') && !status.includes('Quit Binify')) updateStatusTimer = setTimeout(() => { desktopUpdateStatus.hidden = true; }, 6_000);
  });
  bell.addEventListener('click', () => { menu.hidden = !menu.hidden; bell.setAttribute('aria-expanded', String(!menu.hidden)); });
  options.forEach(option => option.addEventListener('click', () => { window.binifyDesktop.setNotifications(option.dataset.notifications === 'on'); menu.hidden = true; bell.setAttribute('aria-expanded', 'false'); }));
}
if (!window.binifyDesktop) {
  const control = document.querySelector('#notification-control'); const bell = document.querySelector('#notification-bell'); const menu = document.querySelector('#notification-menu');
  const isHomeScreenApp = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const base64UrlToUint8Array = value => { const padded = `${value}${'='.repeat((4 - value.length % 4) % 4)}`.replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(padded), char => char.charCodeAt(0)); };
  const setMenu = (html, bind) => { menu.innerHTML = html; bind?.(); };
  async function renderMobilePushMenu() {
    if (!isHomeScreenApp()) { setMenu('<p>Binify reminders</p><div class="push-message"><strong>Add Binify to your Home Screen</strong><span>iPhone only allows Binify alerts from the installed app.</span></div>'); return; }
    if (!('PushManager' in window) || !('serviceWorker' in navigator)) { setMenu('<p>Binify reminders</p><div class="push-message"><strong>Not supported here</strong><span>Update iOS, then open the installed Binify app.</span></div>'); return; }
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      const code = JSON.stringify(subscription);
      const savedCode = localStorage.getItem('binify-push-connection');
      const needsReconnect = Boolean(savedCode && savedCode !== code);
      const needsSetup = !savedCode;
      const message = needsReconnect
        ? '<strong>Reconnect GitHub alerts</strong><span>This iPhone has a new connection code. Copy it and replace the PUSH_SUBSCRIPTION GitHub secret.</span>'
        : needsSetup
          ? '<strong>Connect GitHub alerts</strong><span>Your iPhone is ready. Copy its connection code and save it as the PUSH_SUBSCRIPTION GitHub secret.</span>'
          : '<strong>iPhone subscription active</strong><span>The current connection code has been copied for use by GitHub.</span>';
      const copyHint = needsReconnect
        ? 'Then replace the GitHub secret'
        : needsSetup
          ? 'Then add it to the GitHub secret'
          : 'Copy again if GitHub needs updating';
      setMenu(`<p>Binify reminders</p><div class="push-message" aria-live="polite">${message}</div><button id="copy-push-code" type="button"><strong>Copy connection code</strong><span>${copyHint}</span></button><button id="toggle-push-code" type="button"><strong>Show connection code</strong><span>Keep this private</span></button><textarea id="push-code" class="push-code" readonly hidden aria-label="Binify connection code"></textarea>`, () => {
        const codeField = document.querySelector('#push-code'); const copyButton = document.querySelector('#copy-push-code'); const toggle = document.querySelector('#toggle-push-code');
        codeField.value = code;
        copyButton.addEventListener('click', async () => {
          copyButton.disabled = true;
          try {
            await navigator.clipboard.writeText(code);
            localStorage.setItem('binify-push-connection', code);
            copyButton.querySelector('strong').textContent = needsReconnect ? 'New code copied' : 'Connection code copied';
            copyButton.querySelector('span').textContent = 'Update the PUSH_SUBSCRIPTION GitHub secret if needed';
          } catch {
            copyButton.querySelector('strong').textContent = 'Could not copy code';
            copyButton.querySelector('span').textContent = 'Show the code and copy it manually';
          } finally {
            copyButton.disabled = false;
          }
        });
        toggle.addEventListener('click', () => { const isHidden = codeField.hidden; codeField.hidden = !isHidden; toggle.querySelector('strong').textContent = isHidden ? 'Hide connection code' : 'Show connection code'; });
      });
      return;
    }
    setMenu('<p>Binify reminders</p><button id="enable-push" type="button"><strong>Enable iPhone alerts</strong><span>18:12 night before · 07:12 collection day</span></button><div class="push-message"><span>You will be asked to allow notifications.</span></div>', () => document.querySelector('#enable-push').addEventListener('click', async event => {
      const button = event.currentTarget; button.disabled = true; button.querySelector('strong').textContent = 'Enabling alerts…';
      try {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') throw new Error('Notifications were not allowed.');
        await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToUint8Array(window.BinifyPushConfig.publicKey) });
        await renderMobilePushMenu();
      } catch (error) { button.disabled = false; button.querySelector('strong').textContent = error.message || 'Could not enable alerts'; }
    }));
  }
  control.hidden = false;
  bell.addEventListener('click', async () => { menu.hidden = !menu.hidden; bell.setAttribute('aria-expanded', String(!menu.hidden)); if (!menu.hidden) await renderMobilePushMenu(); });
}
