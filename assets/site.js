(function () {
  // Where the enquiry form posts. Leave empty until the form service is connected:
  // while empty, the form opens the visitor's email app with the details filled in.
  var FORM_KEY = '410f2d48-b14a-4bf0-8022-edb1fab9c165'; // Web3Forms access key (public by design)
  var FORM_ENDPOINT = FORM_KEY ? 'https://api.web3forms.com/submit' : '';
  var EMAIL = 'hello@leadgensolutions.com.au';

  var live = /leadgensolutions\.com\.au$/.test(location.hostname);
  function track(name, params) {
    if (live && typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  var menu = document.querySelector('.menu-btn');
  var nav = document.querySelector('.nav');
  if (menu && nav) {
    menu.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') nav.classList.remove('open');
    });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) track('phone_call_click', { link_position: a.getAttribute('data-pos') || 'page' });
  });

  var calc = document.querySelector('form.calc');
  if (calc) {
    var num = function (id) { var v = parseFloat(document.getElementById(id).value); return isFinite(v) && v > 0 ? v : 0; };
    var money = function (v) { return '$' + Math.round(v).toLocaleString('en-AU'); };
    var used = false;
    var run = function () {
      var slow = Math.min(num('c-slow'), num('c-enq'));
      var month = slow * (Math.min(num('c-win'), 10) / 10) * num('c-val');
      document.getElementById('c-month').textContent = money(month);
      document.getElementById('c-year').textContent = money(month * 12);
    };
    calc.addEventListener('input', function () {
      run();
      if (!used) { used = true; track('calculator_used', {}); }
    });
    calc.addEventListener('submit', function (e) { e.preventDefault(); });
    run();
  }

  Array.prototype.forEach.call(document.querySelectorAll('form.lead-form'), function (form) {
  var msg = form.querySelector('.form-msg');
  function say(text, ok) {
    msg.textContent = text;
    msg.className = 'form-msg ' + (ok ? 'ok' : 'err');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    if (d.get('company_site')) return; // spam trap
    var name = (d.get('name') || '').trim();
    var phone = (d.get('phone') || '').trim();
    var email = (d.get('email') || '').trim();
    if (!name || (!phone && !email)) {
      say('Please add your name and a phone number or email.', false);
      return;
    }
    var lines = [
      'Name: ' + name,
      'Phone: ' + phone,
      'Email: ' + email,
      'Business or website: ' + (d.get('business') || ''),
      'What to fix: ' + (d.get('message') || ''),
      'Page: ' + location.pathname
    ].join('\n');

    if (!FORM_ENDPOINT) {
      location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Free review request from ' + name) + '&body=' + encodeURIComponent(lines);
      say('Your email app should open with the details filled in. Press send there, or call us.', true);
      return;
    }
    var btn = form.querySelector('button');
    btn.disabled = true;
    msg.textContent = 'Sending. This can take a moment.';
    msg.className = 'form-msg';
    var payload = {
      access_key: FORM_KEY,
      subject: 'LeadGen Solutions enquiry from ' + name,
      from_name: 'LeadGen Solutions website',
      replyto: email,
      Name: name,
      Phone: phone,
      Email: email,
      Business: d.get('business') || '',
      Message: d.get('message') || '',
      Page: location.href
    };
    fetch(FORM_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' }
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (String(j.success) !== 'true') throw new Error('not sent');
        track('generate_lead', { form: 'free_review' });
        form.reset();
        say('Thanks. We have your details and will be in touch within one business day.', true);
      })
      .catch(function () {
        say('That did not send. Please call 0422 411 864 or email ' + EMAIL + '.', false);
      })
      .then(function () { btn.disabled = false; });
  });
  });
})();
