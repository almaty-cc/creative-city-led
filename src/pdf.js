/* Бриф Creative City в PDF без библиотек: страницы A4 рисуются на canvas и упаковываются как JPEG в PDF.
   window.CCPDF.build(brief) → { blob, preview, pages }.
   brief = { number, date, format:{name, price}, fields:[[label, value]], refs:[{title, kind, parts, src}] }
   Стиль сайта: тёмная «ночь» со свечением ультрамарина, Montserrat 900 капсом, подписи JetBrains Mono «(01) …», стеклянные плашки. */
(() => {
  const W = 1240, H = 1754, M = 80, CW = W - M * 2, BOTTOM = H - 165;   // A4 при 150 dpi; ниже BOTTOM — подвал
  const C = {
    void:'#02050D', night:'#040B1C', ink:'#081526', ultra:'#0F4BE6', neon:'#2B70FF', light:'#F2F5FF',
    soft:'rgba(242,245,255,.68)', body:'rgba(242,245,255,.88)', edge:'rgba(242,245,255,.16)', line:'rgba(242,245,255,.14)',
  };
  const SANS = 'Montserrat, Arial, sans-serif', MONO = '"JetBrains Mono", Consolas, monospace';
  const LOGO = 'assets/brand/logo-cc-white.png';
  const CONTACTS = ['тел. и WhatsApp +7 775 202 00 22 · info@creativecity.kz · instagram.com/creativecity.kz', 'ТОО «Creative City», БИН 200940038146'];
  const SPECS = [['хронометраж', '10', 'секунд'], ['звук', 'НЕТ', 'ролик без звука'], ['частота', '25', 'кадров в секунду'], ['ориентир', '880 × 640', 'пикселей, 11 : 8']];
  const RULES = [
    'Избегайте белого фона, мелких деталей и размытия.',
    'На один адрес принимаем не больше 2 роликов, например отдельные версии на казахском и русском.',
    'По законодательству РК реклама размещается на казахском языке, русский можно использовать параллельно.',
    'Казахский текст располагается слева или сверху и не уступает русскому по размеру и контрасту.',
  ];
  const PRICE_HINT = '2D-ролик · 40 000 ₸   /   ИИ-ролик · 120 000 ₸';

  const loadImage = src => new Promise(resolve => {
    if (!src) return resolve(null);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });

  function wrap(ctx, text, width) {
    const lines = [];
    for (const paragraph of String(text).split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        const probe = line ? line + ' ' + word : word;
        if (ctx.measureText(probe).width <= width || !line) line = probe;
        else { lines.push(line); line = word; }
        while (ctx.measureText(line).width > width && line.length > 1) {   // очень длинное слово или ссылка
          let cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > width) cut--;
          lines.push(line.slice(0, cut)); line = line.slice(cut);
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function coverImage(ctx, image, x, y, w, h) {   // cover без искажений: обрезаем лишнее по центру
    const iw = image.naturalWidth, ih = image.naturalHeight, scale = Math.max(w / iw, h / ih);
    const sw = w / scale, sh = h / scale;
    ctx.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  }

  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function setFont(ctx, font, spacing = '0px') { ctx.font = font; ctx.letterSpacing = spacing; }
  function text(ctx, str, x, y, { font, color = C.light, spacing = '0px', align = 'left', glow = 0 }) {
    setFont(ctx, font, spacing);
    ctx.fillStyle = color; ctx.textAlign = align;
    if (glow) { ctx.shadowColor = C.neon; ctx.shadowBlur = glow; }
    ctx.fillText(str, x, y);
    const width = ctx.measureText(str).width;
    ctx.shadowBlur = 0; ctx.textAlign = 'left'; ctx.letterSpacing = '0px';
    return width;
  }
  function fitSize(ctx, str, weight, max, min, width, spacingEm = 0) {   // крупнейший кегль, при котором строка влезает
    let size = max;
    for (; size > min; size--) { setFont(ctx, `${weight} ${size}px ${SANS}`, `${spacingEm * size}px`); if (ctx.measureText(str).width <= width) break; }
    return size;
  }

  function background(ctx) {
    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, C.ink); base.addColorStop(.32, C.night); base.addColorStop(1, C.void);
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    const glows = [[W * .92, -40, 820, 'rgba(15,75,230,.5)'], [-80, H * .78, 760, 'rgba(43,112,255,.14)'], [W * .7, H + 120, 640, 'rgba(15,75,230,.16)']];
    for (const [gx, gy, r, color] of glows) {
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(15,75,230,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }

  function glass(ctx, x, y, w, h, r, glow) {
    const fill = ctx.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, 'rgba(242,245,255,.085)'); fill.addColorStop(1, 'rgba(242,245,255,.035)');
    roundRect(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    if (glow) {   // свечение ультрамарина внутри плашки
      ctx.save(); roundRect(ctx, x, y, w, h, r); ctx.clip();
      const g = ctx.createRadialGradient(x + w * .86, y + h, 0, x + w * .86, y + h, w * .5);
      g.addColorStop(0, 'rgba(15,75,230,.62)'); g.addColorStop(1, 'rgba(15,75,230,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore();
    }
    roundRect(ctx, x + .75, y + .75, w - 1.5, h - 1.5, r); ctx.strokeStyle = C.edge; ctx.lineWidth = 1.5; ctx.stroke();
  }

  // подпись вида «(02) задача и контакты»: номер ультрамарином, текст моноширинным капсом
  function label(ctx, num, str, x, y, size = 19, color = C.body) {
    const nw = num ? text(ctx, num, x, y, { font: `500 ${size}px ${MONO}`, color: C.neon }) + 12 : 0;
    return nw + text(ctx, str.toUpperCase(), x + nw, y, { font: `500 ${size}px ${MONO}`, color, spacing: `${size * .1}px` });
  }

  async function render(brief, withImages) {
    const pages = [];
    let ctx, y, section = null;
    const logo = withImages ? await loadImage(LOGO) : null;
    const thumbs = withImages ? await Promise.all(brief.refs.map(ref => loadImage(ref.src))) : brief.refs.map(() => null);

    function meta(top) {   // номер и дата заявки справа
      const right = W - M;
      const w1 = text(ctx, brief.number, right, top, { font: `500 22px ${MONO}`, align: 'right' });
      text(ctx, '(заявка)', right - w1 - 12, top, { font: `500 18px ${MONO}`, color: C.neon, align: 'right' });
      const w2 = text(ctx, brief.date, right, top + 34, { font: `500 22px ${MONO}`, color: C.body, align: 'right' });
      text(ctx, '(дата)', right - w2 - 12, top + 34, { font: `500 18px ${MONO}`, color: C.neon, align: 'right' });
    }
    function drawLogo(top, h) {
      if (logo) ctx.drawImage(logo, M - h * .2, top - h * .25, h * 2, h);   // в PNG 2:1 есть поля вокруг знака
      else text(ctx, 'CREATIVE CITY', M, top + h * .62, { font: `900 ${Math.round(h * .42)}px ${SANS}`, spacing: '-1px' });
    }
    function newPage() {
      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      ctx = canvas.getContext('2d');
      pages.push(canvas);
      background(ctx);
      if (pages.length === 1) {
        drawLogo(60, 96);
        meta(92);
        label(ctx, '(00)', 'для LED-экранов Алматы', M, 246, 20);
        text(ctx, 'БРИФ НА', M - 5, 356, { font: `900 116px ${SANS}`, spacing: '-5px' });
        text(ctx, 'LED-РОЛИК', M - 5, 456, { font: `900 116px ${SANS}`, spacing: '-5px', color: C.neon, glow: 32 });
        y = 522;
      } else {
        drawLogo(48, 72);
        meta(80);
        text(ctx, 'БРИФ НА LED-РОЛИК', M, 190, { font: `900 40px ${SANS}`, spacing: '-1.5px' });
        ctx.fillStyle = C.line; ctx.fillRect(M, 222, CW, 1.5);
        y = 284;
      }
    }
    function drawKicker(cont) {
      const w = label(ctx, section.num, section.title + (cont ? ' · продолжение' : ''), M, y);
      ctx.fillStyle = C.line; ctx.fillRect(M + w + 20, y - 7, CW - w - 20, 1.5);
      y += 36;
    }
    function breakPage() { newPage(); if (section) drawKicker(true); }
    function ensure(h) { if (y + h <= BOTTOM) return false; breakPage(); return true; }
    function kicker(num, title, next) { section = null; ensure(36 + next); section = { num, title }; drawKicker(false); }

    newPage();

    // (01) формат и стоимость
    {
      const { name, price } = brief.format, hasPrice = Boolean(price);
      const h = hasPrice ? 214 : 236, inner = CW - 88;
      glass(ctx, M, y, CW, h, 28, true);
      label(ctx, '(01)', 'формат и стоимость', M + 44, y + 58);
      if (hasPrice) {
        setFont(ctx, `900 88px ${SANS}`, '-3px');
        const pw = ctx.measureText(price).width;
        const size = fitSize(ctx, name.toUpperCase(), 900, 58, 30, inner - pw - 56, -.03);
        text(ctx, name.toUpperCase(), M + 44, y + 158, { font: `900 ${size}px ${SANS}`, spacing: `${-.03 * size}px` });
        text(ctx, price, W - M - 44, y + 162, { font: `900 88px ${SANS}`, spacing: '-3px', align: 'right', glow: 26 });
      } else {
        const size = fitSize(ctx, name.toUpperCase(), 900, 58, 30, inner, -.03);
        text(ctx, name.toUpperCase(), M + 44, y + 140, { font: `900 ${size}px ${SANS}`, spacing: `${-.03 * size}px` });
        text(ctx, PRICE_HINT, M + 44, y + 192, { font: `700 25px ${SANS}`, color: C.body });
      }
      y += h + 54;
    }

    // (02) поля заявки стеклянными блоками: короткие парами, длинные на всю ширину с переносом между страницами
    if (brief.fields.length) {
      const gap = 18, half = (CW - gap) / 2, padX = 30, lineH = 35;
      const valueFont = () => setFont(ctx, `600 25px ${SANS}`);
      const blockH = n => 118 + (n - 1) * lineH;
      const block = (x, w, title, lines) => {
        glass(ctx, x, y, w, blockH(lines.length), 22);
        text(ctx, title.toUpperCase(), x + padX, y + 46, { font: `500 17px ${MONO}`, color: C.soft, spacing: '1.7px' });
        valueFont(); ctx.fillStyle = C.light;
        lines.forEach((line, i) => ctx.fillText(line, x + padX, y + 90 + i * lineH));
      };
      valueFont();
      const items = brief.fields.map(([title, value]) => {
        valueFont();
        const short = wrap(ctx, value || '—', half - padX * 2);
        return { title, value: value || '—', short: short.length <= 2 ? short : null };
      });
      kicker('(02)', 'задача и контакты', blockH(items[0].short ? items[0].short.length : 2));
      for (let i = 0; i < items.length; i++) {
        const a = items[i], b = items[i + 1];
        if (a.short && b?.short) {
          const h = blockH(Math.max(a.short.length, b.short.length));
          ensure(h);
          block(M, half, a.title, a.short); block(M + half + gap, half, b.title, b.short);
          y += h + gap; i++; continue;
        }
        valueFont();
        const lines = wrap(ctx, a.value, CW - padX * 2);
        let part = 0;
        while (lines.length) {
          const fit = Math.floor((BOTTOM - y - blockH(1)) / lineH) + 1;
          if (fit < Math.min(3, lines.length)) { breakPage(); continue; }
          const chunk = lines.splice(0, fit);
          block(M, CW, part++ ? `${a.title} · продолжение` : a.title, chunk);
          y += blockH(chunk.length) + gap;
        }
      }
      y += 36;
    }

    // (03) референсы: превью 11:8 cover, тип, название, отмеченные детали
    if (brief.refs.length) {
      const cols = 3, gap = 20, cw = (CW - gap * (cols - 1)) / cols, pad = 14, iw = cw - pad * 2, ih = iw * 8 / 11;
      const titleFont = () => setFont(ctx, `800 22px ${SANS}`, '-.3px'), partsFont = () => setFont(ctx, `500 19px ${SANS}`);
      const layout = ref => {
        titleFont();
        let title = wrap(ctx, ref.title.toUpperCase(), iw - 4);
        if (title.length > 3) { title = title.slice(0, 3); title[2] = title[2].replace(/\s*\S*$/, '') + '…'; }
        partsFont();
        return { title, parts: wrap(ctx, ref.parts.length ? ref.parts.join(' · ') : '—', iw - 4) };
      };
      const cardH = rows => pad + ih + 44 + (Math.max(...rows.map(r => r.title.length)) - 1) * 28 + 36 + 28 + (Math.max(...rows.map(r => r.parts.length)) - 1) * 26 + 22;
      const first = brief.refs.slice(0, cols).map(layout);
      kicker('(03)', 'референсы из галереи', cardH(first));
      for (let i = 0; i < brief.refs.length; i += cols) {
        const row = brief.refs.slice(i, i + cols), texts = row.map(layout), h = cardH(texts);
        const titleLines = Math.max(...texts.map(t => t.title.length));
        ensure(h);
        row.forEach((ref, j) => {
          const x = M + j * (cw + gap), ix = x + pad, iy = y + pad, t = texts[j];
          glass(ctx, x, y, cw, h, 24);
          ctx.save(); roundRect(ctx, ix, iy, iw, ih, 14); ctx.clip();
          const thumb = thumbs[i + j];
          if (thumb) coverImage(ctx, thumb, ix, iy, iw, ih);
          else {   // file:// не отдаёт пиксели: аккуратная заглушка с названием
            const g = ctx.createRadialGradient(ix + iw * .7, iy + ih, 0, ix + iw * .7, iy + ih, iw * .9);
            g.addColorStop(0, 'rgba(15,75,230,.55)'); g.addColorStop(1, C.ink);
            ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ih);
            setFont(ctx, `800 21px ${SANS}`);
            const lines = wrap(ctx, ref.title.toUpperCase(), iw - 48).slice(0, 3);
            lines.forEach((line, k) => text(ctx, line, ix + iw / 2, iy + ih / 2 + (k - (lines.length - 1) / 2) * 27 + 6, { font: `800 21px ${SANS}`, align: 'center' }));
            text(ctx, '(превью в галерее)', ix + iw / 2, iy + ih - 22, { font: `500 15px ${MONO}`, color: C.soft, align: 'center' });
          }
          ctx.restore();
          roundRect(ctx, ix + .5, iy + .5, iw - 1, ih - 1, 14); ctx.strokeStyle = C.edge; ctx.lineWidth = 1; ctx.stroke();
          const kind = String(ref.kind || '').toUpperCase();
          if (kind) {
            setFont(ctx, `500 16px ${MONO}`, '1.5px');
            const kw = ctx.measureText(kind).width + 26;
            roundRect(ctx, ix + 12, iy + 12, kw, 32, 16); ctx.fillStyle = C.ultra; ctx.fill();
            text(ctx, kind, ix + 25, iy + 34, { font: `500 16px ${MONO}`, spacing: '1.5px' });
          }
          let ty = iy + ih + 44;
          t.title.forEach((line, k) => text(ctx, line, ix + 2, ty + k * 28, { font: `800 22px ${SANS}`, spacing: '-.3px' }));
          ty += (titleLines - 1) * 28 + 36;
          label(ctx, '', 'отмечено', ix + 2, ty, 15, C.soft);
          partsFont(); ctx.fillStyle = C.body;
          t.parts.forEach((line, k) => ctx.fillText(line, ix + 2, ty + 28 + k * 26));
        });
        y += h + gap;
      }
      y += 36;
    }

    // (04) требования к макету: плитки параметров и правила
    {
      const tileH = 172, gap = 16, widths = [228, 228, 228, CW - 228 * 3 - gap * 3];
      kicker('(04)', 'требования к макету', tileH);
      const size = Math.min(...SPECS.map(([, value], i) => fitSize(ctx, value, 900, 66, 30, widths[i] - 52, -.03)));
      let x = M;
      SPECS.forEach(([name, value, unit], i) => {
        glass(ctx, x, y, widths[i], tileH, 22, i === 3);
        text(ctx, `(${name})`, x + 26, y + 44, { font: `500 17px ${MONO}`, color: C.soft, spacing: '1px' });
        text(ctx, value, x + 24, y + 116, { font: `900 ${size}px ${SANS}`, spacing: `${-.03 * size}px` });
        text(ctx, unit, x + 26, y + 148, { font: `600 19px ${SANS}`, color: C.body });
        x += widths[i] + gap;
      });
      y += tileH + 34;
      const lineH = 33, textX = M + 74;
      RULES.forEach((rule, i) => {
        setFont(ctx, `500 23px ${SANS}`);
        const lines = wrap(ctx, rule, CW - (textX - M));
        const h = 22 + (lines.length - 1) * lineH + 28;
        ensure(h + 2);
        text(ctx, String(i + 1).padStart(2, '0'), M, y + 22, { font: `500 20px ${MONO}`, color: C.neon });
        setFont(ctx, `500 23px ${SANS}`); ctx.fillStyle = C.body;
        lines.forEach((line, k) => ctx.fillText(line, textX, y + 22 + k * lineH));
        y += h;
        if (i < RULES.length - 1) { ctx.fillStyle = C.line; ctx.fillRect(M, y, CW, 1.5); y += 28; }
      });
    }

    // подвал на каждой странице
    pages.forEach((canvas, index) => {
      ctx = canvas.getContext('2d');
      ctx.fillStyle = C.line; ctx.fillRect(M, H - 128, CW, 1.5);
      text(ctx, CONTACTS[0], M, H - 86, { font: `500 18px ${MONO}`, color: C.body });
      text(ctx, CONTACTS[1], M, H - 54, { font: `500 18px ${MONO}`, color: C.soft });
      text(ctx, `${index + 1} / ${pages.length}`, W - M, H - 54, { font: `500 20px ${MONO}`, align: 'right' });
    });
    return pages;
  }

  function tainted(canvas) { try { canvas.getContext('2d').getImageData(0, 0, 1, 1); return false; } catch { return true; } }

  function toPdf(jpegs) {
    const enc = new TextEncoder();
    const parts = []; const offsets = []; let length = 0;
    const push = chunk => { const bytes = typeof chunk === 'string' ? enc.encode(chunk) : chunk; parts.push(bytes); length += bytes.length; };
    const obj = (n, body, stream) => {
      offsets[n] = length;
      push(`${n} 0 obj\n${body}\n`);
      if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
      push('endobj\n');
    };
    const pw = 595.28, ph = 841.89, count = jpegs.length;
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const kids = jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${count} >>`);
    jpegs.forEach((jpeg, i) => {
      const page = 3 + i * 3, content = page + 1, image = page + 2;
      const draw = enc.encode(`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`);
      obj(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${image} 0 R >> >> /Contents ${content} 0 R >>`);
      obj(content, `<< /Length ${draw.length} >>`, draw);
      obj(image, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
    });
    const total = 3 + count * 3;
    const xref = length;
    let table = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let n = 1; n < total; n++) table += String(offsets[n]).padStart(10, '0') + ' 00000 n \n';
    push(table);
    push(`trailer\n<< /Size ${total} /Root 1 0 R /Info << /Title (Creative City LED brief) /Producer (Creative City) >> >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  const jpegBytes = canvas => new Promise(resolve => canvas.toBlob(blob => blob.arrayBuffer().then(buffer => resolve(new Uint8Array(buffer))), 'image/jpeg', .92));

  async function build(brief) {
    // образец с кириллицей, казахскими буквами и ₸, иначе браузер подгрузит только латинский поднабор
    const sample = 'Бриф ҚқӘәҰұ ₸ «» 0123 ABC';
    const faces = ['900 40px Montserrat', '800 40px Montserrat', '700 40px Montserrat', '600 40px Montserrat', '500 40px Montserrat', '500 20px "JetBrains Mono"'];
    await Promise.all(faces.map(font => document.fonts.load(font, sample).catch(() => {})));
    await document.fonts.ready;
    let pages = await render(brief, true);
    if (pages.some(tainted)) pages = await render(brief, false);   // file:// — без картинок, но с текстом
    const jpegs = await Promise.all(pages.map(jpegBytes));
    const preview = pages[0].toDataURL('image/jpeg', .8);
    return { blob: toPdf(jpegs), preview, pages: pages.length };
  }

  window.CCPDF = { build };
})();
