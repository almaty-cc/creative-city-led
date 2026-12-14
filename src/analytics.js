/* Аналитика Creative City — ЗАГОТОВКА, сейчас выключена.
   Чтобы включить:
   1) впишите идентификаторы в CONFIG (ga — Google Analytics 4, вида G-XXXXXXX; ym — номер счётчика Яндекс Метрики);
   2) поставьте enabled: true;
   3) обновите раздел 06 в privacy.html (какие сервисы и что получают).
   Счётчики загружаются только после согласия посетителя; выбор хранится в localStorage и меняется
   по ссылке с атрибутом data-analytics-settings (например, в подвале).
   Поля формы и файлы примерки в аналитику не передаются: события — только факты действий. */
(() => {
  'use strict';
  const CONFIG = { enabled: false, ga: '', ym: '' };
  const KEY = 'cc-analytics';
  if (!CONFIG.enabled || (!CONFIG.ga && !CONFIG.ym)) return;

  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const save = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const script = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };

  function load() {
    if (CONFIG.ga) {
      script('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.ga));
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      gtag('js', new Date()); gtag('config', CONFIG.ga, { anonymize_ip: true });
    }
    if (CONFIG.ym) {
      window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
      window.ym.l = Date.now();
      script('https://mc.yandex.ru/metrika/tag.js');
      ym(+CONFIG.ym, 'init', { clickmap: false, trackLinks: true, webvisor: false });
    }
    // события: звонок, WhatsApp, скачивание PDF, заявка
    document.addEventListener('click', e => {
      const a = e.target.closest('a,button'); if (!a) return;
      const name = a.matches('a[href^="tel:"]') ? 'phone_click' : a.matches('a[href*="wa.me"]') ? 'whatsapp_click' : a.id === 'pdf-download' ? 'pdf_download' : '';
      if (name) track(name);
    });
    document.getElementById('request')?.addEventListener('submit', () => track('brief_submit'));
  }
  function track(name) {
    if (window.gtag && CONFIG.ga) gtag('event', name);
    if (window.ym && CONFIG.ym) ym(+CONFIG.ym, 'reachGoal', name);
  }

  function banner() {
    const box = document.createElement('div');
    box.className = 'consent-bar glass';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Аналитика посещаемости');
    box.innerHTML = '<p>Разрешите анонимную аналитику посещаемости — она помогает делать сайт удобнее. Данные формы в неё не попадают. <a href="privacy.html">Подробнее</a></p><div><button class="btn btn--sm btn--neon" type="button" data-v="yes">Разрешить</button><button class="btn btn--sm" type="button" data-v="no">Нет</button></div>';
    box.addEventListener('click', e => {
      const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return;
      save(v); box.remove(); if (v === 'yes') load();
    });
    document.body.append(box);
  }

  document.addEventListener('click', e => {
    if (!e.target.closest('[data-analytics-settings]')) return;
    e.preventDefault(); try { localStorage.removeItem(KEY); } catch (err) {} location.reload();
  });
  const choice = read();
  if (choice === 'yes') load(); else if (choice !== 'no') banner();
})();
