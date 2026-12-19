  // =========================================================
  //  TEXTURES
  // =========================================================
  function drawGlyph(x, kind, cx, cy) {
    x.fillStyle = '#fff';
    x.strokeStyle = '#fff';
    x.lineWidth = 14;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.beginPath();
    if (kind === 'planet') {
      x.arc(cx, cy, 64, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(cx, cy, 124, 36, -0.35, 0, Math.PI * 2);
      x.stroke();
    } else if (kind === 'star') {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 42 : 100,
          a = -Math.PI / 2 + (i * Math.PI) / 5;
        x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      }
      x.closePath();
      x.fill();
    } else if (kind === 'moon') {
      x.arc(cx, cy, 90, 0, Math.PI * 2);
      x.fill();
      x.globalCompositeOperation = 'destination-out';
      x.beginPath();
      x.arc(cx + 45, cy - 30, 80, 0, Math.PI * 2);
      x.fill();
      x.globalCompositeOperation = 'source-over';
    } else if (kind === 'wave') {
      for (let k = -1; k <= 1; k++) {
        x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const px = cx - 110 + i * 5.5,
            py = cy + k * 48 + Math.sin((i / 40) * Math.PI * 2) * 22;
          i ? x.lineTo(px, py) : x.moveTo(px, py);
        }
        x.stroke();
      }
    } else if (kind === 'sun') {
      x.arc(cx, cy, 52, 0, Math.PI * 2);
      x.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        x.beginPath();
        x.moveTo(cx + 78 * Math.cos(a), cy + 78 * Math.sin(a));
        x.lineTo(cx + 112 * Math.cos(a), cy + 112 * Math.sin(a));
        x.stroke();
      }
    } else if (kind === 'tri') {
      x.moveTo(cx, cy - 100);
      x.lineTo(cx + 95, cy + 70);
      x.lineTo(cx - 95, cy + 70);
      x.closePath();
      x.lineWidth = 18;
      x.stroke();
    } else if (kind === 'heart') {
      x.moveTo(cx, cy + 85);
      x.bezierCurveTo(cx - 140, cy - 10, cx - 70, cy - 110, cx, cy - 45);
      x.bezierCurveTo(cx + 70, cy - 110, cx + 140, cy - 10, cx, cy + 85);
      x.fill();
    } else if (kind === 'note') {
      x.arc(cx - 40, cy + 60, 34, 0, Math.PI * 2);
      x.fill();
      x.fillRect(cx - 12, cy - 95, 18, 160);
      x.fillRect(cx - 12, cy - 95, 80, 22);
    } else if (kind === 'play') {
      x.moveTo(cx - 55, cy - 85);
      x.lineTo(cx + 85, cy);
      x.lineTo(cx - 55, cy + 85);
      x.closePath();
      x.fill();
    } else if (kind === 'ring') {
      x.lineWidth = 22;
      x.arc(cx, cy, 85, 0, Math.PI * 2);
      x.stroke();
      x.beginPath();
      x.arc(cx, cy, 30, 0, Math.PI * 2);
      x.fill();
    } else if (kind === 'bubble') {
      x.ellipse(cx, cy - 10, 105, 75, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.moveTo(cx - 50, cy + 45);
      x.lineTo(cx - 75, cy + 100);
      x.lineTo(cx - 5, cy + 55);
      x.fill();
    } else if (kind === 'plus') {
      x.lineWidth = 30;
      x.moveTo(cx, cy - 85);
      x.lineTo(cx, cy + 85);
      x.moveTo(cx - 85, cy);
      x.lineTo(cx + 85, cy);
      x.stroke();
    }
  }

  // One glass colour for every cube: the cyan of the clock display
  const GLASS = '#5fe3f2';
  // '#rrggbb' + alpha -> 'rgba(...)'
  const tintRGBA = (hex, a) =>
    'rgba(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',') + ',' + a + ')';
  function roundRectPath(x, px, py, w, r) {
    x.beginPath();
    x.moveTo(px + r, py);
    x.arcTo(px + w, py, px + w, py + w, r);
    x.arcTo(px + w, py + w, px, py + w, r);
    x.arcTo(px, py + w, px, py, r);
    x.arcTo(px, py, px + w, py, r);
    x.closePath();
  }

  // App cube face: glass with the app's illustration tile in the middle
  function appTexture(app) {
    const S = 512,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = tintRGBA(GLASS, 0.198);
    x.fillRect(0, 0, S, S); // clock-cyan glass (10% lighter than before)
    x.strokeStyle = 'rgba(170,220,255,0.55)';
    x.lineWidth = 10;
    x.strokeRect(5, 5, S - 10, S - 10);
    const pad = 96,
      w = S - pad * 2;
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (app.img) {
      // real app icon (on the phone)
      const paint = () => {
        x.drawImage(app.img, pad - 12, pad - 12, w + 24, w + 24);
        t.needsUpdate = true;
      };
      if (app.img.complete && app.img.naturalWidth) paint();
      else app.img.addEventListener('load', paint, { once: true });
      return t;
    }
    const g = x.createLinearGradient(pad, pad, pad + w, pad + w);
    g.addColorStop(0, app.c1);
    g.addColorStop(1, app.c2);
    x.fillStyle = g;
    roundRectPath(x, pad, pad, w, 70);
    x.fill();
    const gc = document.createElement('canvas');
    gc.width = gc.height = S;
    drawGlyph(gc.getContext('2d'), app.glyph, S / 2, S / 2);
    x.drawImage(gc, 0, 0);
    return t;
  }
  // Solid icon on all faces for the small cubes shown inside a group
  function miniTexture(app) {
    const S = 256,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    if (app.img) {
      // real app icon on a dark-glass backing
      const t = new THREE.CanvasTexture(c);
      const paint = () => {
        x.fillStyle = '#16323f';
        x.fillRect(0, 0, S, S);
        x.drawImage(app.img, 8, 8, S - 16, S - 16);
        t.needsUpdate = true;
      };
      x.fillStyle = '#16323f';
      x.fillRect(0, 0, S, S);
      if (app.img.complete && app.img.naturalWidth) paint();
      else app.img.addEventListener('load', paint, { once: true });
      return t;
    }
    const g = x.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, app.c1);
    g.addColorStop(1, app.c2);
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    const gc = document.createElement('canvas');
    gc.width = gc.height = 512;
    drawGlyph(gc.getContext('2d'), app.glyph, 256, 256);
    x.drawImage(gc, 0, 0, S, S);
    return new THREE.CanvasTexture(c);
  }
  // Group cube face: clear tinted glass, bright border, nothing else
  function groupTexture(tint) {
    const S = 512,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = tintRGBA(GLASS, 0.144);
    x.fillRect(0, 0, S, S); // clock-cyan glass (10% lighter than before)
    const g = x.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, 'rgba(255,255,255,0.18)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, S, S); // subtle glass sheen
    x.strokeStyle = GLASS;
    x.globalAlpha = 0.75;
    x.lineWidth = 12;
    x.strokeRect(6, 6, S - 12, S - 12);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  // Cube names use the same HUD look as the planet tags: Orbitron, uppercase,
  // wide letter spacing, mint green with a soft glow.
  const LABEL_FONT = "600 40px 'Orbitron', system-ui, sans-serif";
  const liveLabels = new Set(); // so labels can be redrawn once the font has loaded
  function drawLabel(c, text) {
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    x.font = LABEL_FONT;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const t = text.toUpperCase();
    if ('letterSpacing' in x) x.letterSpacing = '5px';
    const w = x.measureText(t).width;
    const fit = Math.min(1, (c.width - 24) / w); // shrink long names to fit
    x.save();
    x.translate(c.width / 2, c.height / 2);
    x.scale(fit, fit);
    x.shadowColor = 'rgba(90,255,190,0.75)';
    x.shadowBlur = 10;
    x.fillStyle = '#a6ffd9';
    x.fillText(t, 0, 0);
    x.restore();
  }
  function labelSprite(text) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    drawLabel(c, text);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(1.6, 0.3, 1);
    sp.userData.label = { c, text, tex };
    liveLabels.add(sp);
    return sp;
  }
  // Orbitron loads from the web: redraw every label once it's ready
  if (document.fonts && document.fonts.load) {
    document.fonts
      .load(LABEL_FONT)
      .then(() => {
        liveLabels.forEach(sp => {
          const L = sp.userData.label;
          drawLabel(L.c, L.text);
          L.tex.needsUpdate = true;
        });
      })
      .catch(() => {});
  }
