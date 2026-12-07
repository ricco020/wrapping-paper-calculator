// Wrapping paper calculator: how many rolls of paper to buy for a gift list.
// Standard wrap method per box (L x W x H, cm): the sheet must cover the top
// (L x W), both sides (2 x H in width) and fold over both ends (2 x W in
// length), plus an overlap allowance. Sheet width = W + 2H + overlap,
// sheet length = L + 2W + overlap. Runs fully in the browser: no network
// call, no account, results never stored server-side.

function csvEscape(v) {
  const s = String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

// Gifts: one per line, "name, L, W, H" with L/W/H in cm, all > 0.
function parseGifts(text) {
  const out = [];
  let bad = 0;
  text.split('\n').forEach((l) => {
    const line = l.trim();
    if (!line) return;
    const parts = line.split(',');
    if (parts.length !== 4) { bad++; return; }
    const name = parts[0].trim();
    const L = Number(parts[1].trim());
    const W = Number(parts[2].trim());
    const H = Number(parts[3].trim());
    if (!name || !(L > 0) || !(W > 0) || !(H > 0) || !isFinite(L) || !isFinite(W) || !isFinite(H)) { bad++; return; }
    out.push({ name, L, W, H });
  });
  if (bad > 0 && out.length === 0) throw new Error('No valid line (expected "name, L, W, H" in cm, e.g. "Book, 22, 15, 4"). ' + bad + ' invalid line(s).');
  if (bad > 0) throw new Error(bad + ' invalid line(s) skipped? No: fix them, expected "name, L, W, H" with positive numbers.');
  return out;
}

// One computation. rollLenM in meters, rollWcm in cm, overlapCm in cm.
// Returns rows per gift + totals. rolls = ceil(totalArea / rollArea).
function compute(gifts, rollLenM, rollWcm, overlapCm) {
  if (!isFinite(rollLenM) || rollLenM <= 0) throw new Error('Roll length must be > 0 (meters).');
  if (!isFinite(rollWcm) || rollWcm <= 0) throw new Error('Roll width must be > 0 (cm).');
  if (!isFinite(overlapCm) || overlapCm < 0) throw new Error('Overlap must be >= 0 (cm).');
  const rows = gifts.map((g) => {
    const sheetW = g.W + 2 * g.H + overlapCm;
    const sheetL = g.L + 2 * g.W + overlapCm;
    const area = sheetW * sheetL; // cm^2
    return { name: g.name, L: g.L, W: g.W, H: g.H, sheetW, sheetL, area };
  });
  const totalArea = rows.reduce((s, r) => s + r.area, 0); // cm^2
  const rollArea = rollLenM * 100 * rollWcm; // cm^2 per roll
  const rolls = Math.ceil(totalArea / rollArea);
  const totalLenAtRollWidth = totalArea / rollWcm; // cm of paper if cut at full roll width
  return {
    rows,
    totalAreaCm2: totalArea,
    totalAreaM2: totalArea / 10000,
    rollAreaCm2: rollArea,
    rolls,
    leftoverCm2: rolls * rollArea - totalArea,
    totalLenCm: totalLenAtRollWidth,
    rollLenM, rollWcm, overlapCm,
  };
}

function giftsToCsv(res) {
  const head = ['gift', 'L_cm', 'W_cm', 'H_cm', 'sheet_width_cm', 'sheet_length_cm', 'sheet_area_m2'];
  const lines = [head.map(csvEscape).join(',')];
  res.rows.forEach((r) => {
    lines.push([r.name, r.L, r.W, r.H, r.sheetW, r.sheetL, (r.area / 10000).toFixed(4)].map(csvEscape).join(','));
  });
  lines.push(['TOTAL', '', '', '', '', '', res.totalAreaM2.toFixed(4)].map(csvEscape).join(','));
  lines.push(['rolls_needed', res.rolls, 'roll', res.rollLenM + 'm x ' + res.rollWcm + 'cm', 'overlap_cm', res.overlapCm, ''].map(csvEscape).join(','));
  return lines.join('\n') + '\n';
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseGifts, compute, giftsToCsv, csvEscape };
}
