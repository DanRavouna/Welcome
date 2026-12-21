  // =========================================================
  //  HUD NAME TAGS: a short line leaves each body at an angle, then runs
  //  flat under its name. Tags flip sides near screen edges and skip any
  //  that would overlap a more important one.
  //  Used by other files: hudEl, SVGNS, tagW, HUD_TARGETS, clearTags, DLABELS, makeTag, setTagText, tagBox, drawTag
  // =========================================================
  const hudEl = document.getElementById('hud');
  const SVGNS = 'http://www.w3.org/2000/svg';
  const measureCtx = document.createElement('canvas').getContext('2d');
  const tagW = (txt, minor) => {
    measureCtx.font = '600 ' + (minor ? 9 : 10.5) + 'px Orbitron, system-ui, sans-serif';
    return measureCtx.measureText(txt).width + txt.length * (minor ? 1.3 : 1.5); // + letter-spacing
  };
  // Each tag has ONE fixed side (sx: 1 right / -1 left, sy: -1 up / 1 down), from the catalogue.
  let HUD_TARGETS = []; // the planet you're at and its moons (filled by buildBody)
  // the planet scene is being rebuilt: its tags go
  function clearTags() {
    HUD_TARGETS.forEach(t => t.g.remove());
    HUD_TARGETS = [];
  }
  const DLABELS = []; // the tags of the sky places near the middle of your view (a small pool, made further down)
  // ONE name tag for everything: a small ring on the thing, a short line, the name on the line.
  function makeTag(t, parent) {
    // t: { name, minor, sx, sy }
    t.g = document.createElementNS(SVGNS, 'g');
    if (t.minor) t.g.setAttribute('class', 'minor');
    t.ring = document.createElementNS(SVGNS, 'circle');
    t.path = document.createElementNS(SVGNS, 'path');
    t.text = document.createElementNS(SVGNS, 'text');
    t.g.append(t.ring, t.path, t.text);
    parent.append(t.g);
    setTagText(t, t.name || '');
    return t;
  }
  function setTagText(t, txt) {
    t.text.textContent = txt;
    t.w = tagW(txt, t.minor);
  }
  function tagBox(t, x, y, rPx, extra) {
    // where the tag's line and name go (extra: a longer line, to step past another tag)
    const sx = t.sx,
      sy = t.sy,
      x0 = x + sx * (rPx * 0.72 + 3),
      y0 = y + sy * (rPx * 0.72 + 3);
    const leg = (t.minor ? CFG.tagLineLength * 0.67 : CFG.tagLineLength) + (extra || 0);
    const x1 = x0 + sx * leg,
      y1 = y0 + sy * leg,
      x2 = x1 + sx * (t.w + 10);
    return { x0, y0, x1, y1, x2, l: Math.min(x1, x2), r: Math.max(x1, x2) };
  }
  function drawTag(t, x, y, rPx, b, ringR) {
    t.ring.setAttribute('cx', x.toFixed(1));
    t.ring.setAttribute('cy', y.toFixed(1));
    t.ring.setAttribute('r', ringR);
    t.path.setAttribute(
      'd',
      `M${b.x0.toFixed(1)},${b.y0.toFixed(1)} L${b.x1.toFixed(1)},${b.y1.toFixed(1)} L${b.x2.toFixed(1)},${b.y1.toFixed(1)}`
    );
    t.text.setAttribute('x', (b.l + 5).toFixed(1));
    t.text.setAttribute('y', (b.y1 - 5).toFixed(1));
  }
