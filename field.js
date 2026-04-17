'use strict';

(function () {
  const canvas = document.getElementById('veld');
  const ctx = canvas.getContext('2d');

  // ── Veldafmetingen (KNVB JO8: 42.5 x 30 m) ──────────────────────────
  // We tekenen op een intern canvas van 850 x 600 px (verhouding ~1.42:1)
  const W = 850;
  const H = 600;
  canvas.width  = W;
  canvas.height = H;

  // Veldmarges binnen het canvas
  const M  = 30;  // marge rondom het gras
  const FW = W - 2 * M; // veld-breedte in px
  const FH = H - 2 * M; // veld-hoogte in px

  // Doeldiepte in px (visueel)
  const DOEL_DIEPTE = 18;
  // Doelgrootte KNVB JO8: 5 m breed, 2 m hoog → 5/30 * FH breed in px
  const DOEL_B = (5 / 30) * FH;

  // Strafschopgebied: ~7 m diep, volle breedte → 7/42.5 * FW px diep
  const STRAF_D = (7 / 42.5) * FW;

  // Speler-grootte
  const R = 20; // straal van de cirkel

  // ── Startposities (2-2-1 formatie voor jouw team, links = eigen helft) ─
  function startPosities() {
    return [
      // Jouw team (blauw) – speelt van links naar rechts
      { id: 'K',  x: M + 40,             y: H / 2,             kleur: '#1a6bbf', label: 'K',  team: 'blauw' },
      { id: 'V1', x: M + FW * 0.20,      y: H / 2 - FH * 0.22, kleur: '#1a6bbf', label: 'V1', team: 'blauw' },
      { id: 'V2', x: M + FW * 0.20,      y: H / 2 + FH * 0.22, kleur: '#1a6bbf', label: 'V2', team: 'blauw' },
      { id: 'M1', x: M + FW * 0.42,      y: H / 2 - FH * 0.22, kleur: '#1a6bbf', label: 'M1', team: 'blauw' },
      { id: 'M2', x: M + FW * 0.42,      y: H / 2 + FH * 0.22, kleur: '#1a6bbf', label: 'M2', team: 'blauw' },
      { id: 'A',  x: M + FW * 0.60,      y: H / 2,              kleur: '#1a6bbf', label: 'A',  team: 'blauw' },
      // Tegenstanders (rood) – rechterhelft
      { id: 'TK',  x: M + FW - 40,        y: H / 2,              kleur: '#c0392b', label: 'K',  team: 'rood' },
      { id: 'TV1', x: M + FW * 0.80,      y: H / 2 - FH * 0.22, kleur: '#c0392b', label: 'V1', team: 'rood' },
      { id: 'TV2', x: M + FW * 0.80,      y: H / 2 + FH * 0.22, kleur: '#c0392b', label: 'V2', team: 'rood' },
      { id: 'TM1', x: M + FW * 0.58,      y: H / 2 - FH * 0.22, kleur: '#c0392b', label: 'M1', team: 'rood' },
      { id: 'TM2', x: M + FW * 0.58,      y: H / 2 + FH * 0.22, kleur: '#c0392b', label: 'M2', team: 'rood' },
      { id: 'TA',  x: M + FW * 0.40,      y: H / 2,              kleur: '#c0392b', label: 'A',  team: 'rood' },
    ];
  }

  let spelers = startPosities();
  let gesleept = null;
  let offsetX = 0, offsetY = 0;

  // ── Tekenfuncties ─────────────────────────────────────────────────────
  function tekenVeld() {
    // Achtergrond (buiten veld)
    ctx.fillStyle = '#4a7c4e';
    ctx.fillRect(0, 0, W, H);

    // Gras
    ctx.fillStyle = '#3a8f3a';
    ctx.fillRect(M, M, FW, FH);

    // Donkere grasstrepen
    const strepen = 6;
    const streepB = FW / strepen;
    for (let i = 0; i < strepen; i++) {
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(M + i * streepB, M, streepB, FH);
      }
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;

    // Buitenlijnen
    ctx.strokeRect(M, M, FW, FH);

    // Middenlijn
    ctx.beginPath();
    ctx.moveTo(M + FW / 2, M);
    ctx.lineTo(M + FW / 2, M + FH);
    ctx.stroke();

    // Middenstip
    ctx.beginPath();
    ctx.arc(M + FW / 2, H / 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();

    // Middencirkel (straal ~5m → 5/42.5 * FW/2 px)
    const mCircleR = (5 / 42.5) * FW * 0.5;
    ctx.beginPath();
    ctx.arc(M + FW / 2, H / 2, mCircleR, 0, Math.PI * 2);
    ctx.stroke();

    // Strafschopgebieden
    tekenStrafschopgebied('links');
    tekenStrafschopgebied('rechts');

    // Doelen
    tekenDoel('links');
    tekenDoel('rechts');

    // Middenlijn-label (anti-zwerm visueel)
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,150,0.55)';
    ctx.fillRect(M + FW / 2 - 2, M, 4, FH);
    ctx.restore();
  }

  function tekenStrafschopgebied(kant) {
    const doelYtop = H / 2 - DOEL_B / 2;
    let x;
    if (kant === 'links') {
      x = M;
    } else {
      x = M + FW - STRAF_D;
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, doelYtop, STRAF_D, DOEL_B);

    // Strafschopstip (7 m)
    const stipX = kant === 'links' ? M + STRAF_D : M + FW - STRAF_D;
    ctx.beginPath();
    ctx.arc(stipX, H / 2, 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill();
  }

  function tekenDoel(kant) {
    const doelYtop = H / 2 - DOEL_B / 2;
    ctx.fillStyle = '#888';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    if (kant === 'links') {
      ctx.fillRect(M - DOEL_DIEPTE, doelYtop, DOEL_DIEPTE, DOEL_B);
      ctx.strokeRect(M - DOEL_DIEPTE, doelYtop, DOEL_DIEPTE, DOEL_B);
    } else {
      ctx.fillRect(M + FW, doelYtop, DOEL_DIEPTE, DOEL_B);
      ctx.strokeRect(M + FW, doelYtop, DOEL_DIEPTE, DOEL_B);
    }
  }

  function tekenSpelers() {
    spelers.forEach(s => {
      // Schaduw
      ctx.beginPath();
      ctx.arc(s.x + 2, s.y + 2, R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fill();

      // Cirkel
      ctx.beginPath();
      ctx.arc(s.x, s.y, R, 0, Math.PI * 2);
      ctx.fillStyle = s.kleur;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${R * 0.75}px Segoe UI, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label, s.x, s.y);
    });
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    tekenVeld();
    tekenSpelers();
  }

  // ── Hulp: schaal canvas-coördinaten ─────────────────────────────────
  function canvasCoord(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top)  * scaleY,
    };
  }

  function vindSpelerBij(x, y) {
    // Omgekeerde volgorde = bovenste speler eerst
    for (let i = spelers.length - 1; i >= 0; i--) {
      const s = spelers[i];
      const dx = x - s.x, dy = y - s.y;
      if (Math.sqrt(dx * dx + dy * dy) <= R + 4) return i;
    }
    return -1;
  }

  function startSlepen(x, y) {
    const idx = vindSpelerBij(x, y);
    if (idx === -1) return;
    gesleept = idx;
    offsetX = x - spelers[idx].x;
    offsetY = y - spelers[idx].y;
    // Zet gesleepte speler bovenaan de render-stack
    const s = spelers.splice(idx, 1)[0];
    spelers.push(s);
    gesleept = spelers.length - 1;
  }

  function verplaats(x, y) {
    if (gesleept === null) return;
    spelers[gesleept].x = Math.max(R, Math.min(W - R, x - offsetX));
    spelers[gesleept].y = Math.max(R, Math.min(H - R, y - offsetY));
    render();
  }

  function stopSlepen() {
    gesleept = null;
  }

  // ── Muis-events ───────────────────────────────────────────────────────
  canvas.addEventListener('mousedown',  e => { const p = canvasCoord(e); startSlepen(p.x, p.y); });
  canvas.addEventListener('mousemove',  e => { const p = canvasCoord(e); verplaats(p.x, p.y); });
  canvas.addEventListener('mouseup',    () => stopSlepen());
  canvas.addEventListener('mouseleave', () => stopSlepen());

  // ── Touch-events ──────────────────────────────────────────────────────
  canvas.addEventListener('touchstart', e => { e.preventDefault(); const p = canvasCoord(e); startSlepen(p.x, p.y); }, { passive: false });
  canvas.addEventListener('touchmove',  e => { e.preventDefault(); const p = canvasCoord(e); verplaats(p.x, p.y); }, { passive: false });
  canvas.addEventListener('touchend',   () => stopSlepen());

  // ── Reset-knop ────────────────────────────────────────────────────────
  document.getElementById('btn-reset').addEventListener('click', () => {
    spelers = startPosities();
    render();
  });

  // ── Eerste render ─────────────────────────────────────────────────────
  render();
})();
