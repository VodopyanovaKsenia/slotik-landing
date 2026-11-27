/* Слотик — демо-лендинг. Чистый JS, без библиотек. */
(function () {
  'use strict';

  /* ============ НАСТРОЙКИ ============ */
  // 1) Номер счётчика Яндекс Метрики. Пока 0 — Метрика не грузится (события пишутся в консоль).
  var METRIKA_ID = 0;
  // 2) Адрес для отправки заявок (Formspree, свой сервер и т. п.). Пустая строка — демо-режим без отправки.
  var FORM_ENDPOINT = '';
  /* =================================== */

  var doc = document;
  var variant = window.__abHero || 'A'; // вариант заголовка выбирается в inline-скрипте под h1
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Яндекс Метрика ---------- */
  var metrikaOn = METRIKA_ID > 0;
  function loadMetrika() {
    if (!metrikaOn) return;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, doc, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(METRIKA_ID, 'init', {
      clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true,
      params: { ab_hero: variant }
    });
    window.ym(METRIKA_ID, 'params', { ab_hero: variant }); // параметр визита: вариант заголовка
  }
  function goal(name, params) {
    var p = params || {};
    p.ab_hero = variant;
    if (metrikaOn && window.ym) window.ym(METRIKA_ID, 'reachGoal', name, p);
    else if (window.console) console.info('[Метрика-заглушка] reachGoal:', name, p);
  }
  // Подгружаем Метрику после загрузки страницы, чтобы она не тормозила первый экран
  function whenIdle(fn) { (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(fn); }
  window.addEventListener('load', function () { whenIdle(loadMetrika); });

  /* ---------- Цели: клики по CTA ---------- */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-goal]') : null;
    if (!a) return;
    var params = { place: a.getAttribute('data-goal') };
    if (a.getAttribute('data-plan')) params.plan = a.getAttribute('data-plan');
    goal('cta_click', params);
  });

  /* ---------- Цель: пользователь дошёл до тарифов ---------- */
  var pricing = doc.getElementById('pricing');
  if ('IntersectionObserver' in window && pricing) {
    var po = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { goal('tariffs_view'); po.disconnect(); }
    }, { threshold: 0.25 });
    po.observe(pricing);
  }

  /* ---------- Анимация появления ---------- */
  var rev = doc.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var ro = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); ro.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rev.forEach(function (el) { ro.observe(el); });
  } else {
    rev.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Липкий CTA на мобильном ---------- */
  var sticky = doc.getElementById('sticky');
  var lead = doc.getElementById('lead');
  var heroDone = false, leadSeen = false;
  function toggleSticky() { sticky.classList.toggle('show', heroDone && !leadSeen); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { heroDone = !en[0].isIntersecting; toggleSticky(); }).observe(doc.querySelector('.hero__cta'));
    new IntersectionObserver(function (en) { leadSeen = en[0].isIntersecting; toggleSticky(); }, { threshold: 0.15 }).observe(lead);
  } else { sticky.classList.add('show'); }

  /* ---------- Форма: маска телефона и валидация ---------- */
  var form = doc.getElementById('lead-form');
  var fName = doc.getElementById('f-name');
  var fPhone = doc.getElementById('f-phone');
  var fNiche = doc.getElementById('f-niche');
  var fAgree = doc.getElementById('f-agree');
  doc.getElementById('f-variant').value = variant;

  function digits(v) { return v.replace(/\D/g, ''); }
  function maskPhone(v) {
    var d = digits(v);
    if (v.indexOf('+7') === 0) d = d.slice(1);           // убираем «7» от кода страны, который уже в маске
    else if (d[0] === '8' || d[0] === '7') d = d.slice(1); // вставили 8900... или 7900...
    if (d.length > 10 && (d[0] === '8' || d[0] === '7')) d = d.slice(1); // вставили 89001234567 в уже начатую маску
    d = d.slice(0, 10);
    var out = '+7';
    if (d.length) out += ' (' + d.slice(0, 3);
    if (d.length > 3) out += ')';
    if (d.length > 3) out += ' ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return d.length ? out : '';
  }
  fPhone.addEventListener('input', function () { fPhone.value = maskPhone(fPhone.value); });
  fPhone.addEventListener('focus', function () { if (!fPhone.value) fPhone.value = '+7 ('; });
  fPhone.addEventListener('blur', function () { if (digits(fPhone.value).length <= 1) fPhone.value = ''; });

  function setBad(input, bad) {
    var box = input.closest('.fld');
    if (box) box.classList.toggle('bad', bad);
    var err = doc.getElementById('e-' + input.name);
    if (!box && err) err.style.display = bad ? 'block' : 'none';
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (err) input.setAttribute('aria-describedby', err.id);
    return !bad;
  }
  function validName() { return setBad(fName, fName.value.trim().length < 2); }
  function validPhone() { var d = digits(fPhone.value); return setBad(fPhone, !(d.length === 11 && d[0] === '7')); }
  function validNiche() { return setBad(fNiche, !fNiche.value); }
  function validAgree() { return setBad(fAgree, !fAgree.checked); }
  fName.addEventListener('blur', validName);
  fPhone.addEventListener('blur', function () { if (digits(fPhone.value).length > 1) validPhone(); });
  fNiche.addEventListener('change', validNiche);
  fAgree.addEventListener('change', validAgree);

  var started = false;
  form.addEventListener('input', function () { if (!started) { started = true; goal('form_start'); } });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = [validName(), validPhone(), validNiche(), validAgree()];
    if (r.indexOf(false) !== -1) {
      goal('form_error');
      var bad = form.querySelector('[aria-invalid="true"]');
      if (bad) bad.focus();
      return;
    }
    var payload = {
      name: fName.value.trim(), phone: fPhone.value, niche: fNiche.value, variant: variant,
      page: location.href
    };
    var btn = form.querySelector('button[type=submit]');
    function done() {
      goal('form_submit', { niche: payload.niche });
      doc.getElementById('formbox').classList.add('done');
    }
    if (FORM_ENDPOINT) {
      btn.disabled = true;
      fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (res) { if (!res.ok) throw new Error(res.status); done(); })
        .catch(function () { btn.disabled = false; alert('Не получилось отправить заявку. Попробуйте ещё раз.'); });
    } else { done(); }
  });
})();
