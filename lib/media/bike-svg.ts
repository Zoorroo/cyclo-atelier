const SPOKES = [0, 30, 60, 90, 120, 150];

function spokes(cx: number, cy: number, radius: number): string {
  return SPOKES.map((angle) => {
    const rad = (angle * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return `<line x1="${cx + radius * cos}" y1="${cy + radius * sin}" x2="${cx - radius * cos}" y2="${cy - radius * sin}"/>`;
  }).join("");
}

export function renderBikeSvg(options: { color: string; background: string }): string {
  const color = /^#[0-9a-fA-F]{6}$/.test(options.color) ? options.color : "#E4572E";
  const background = /^#[0-9a-fA-F]{6}$/.test(options.background) ? options.background : "#EDEFEA";
  return `<svg viewBox="0 0 500 360" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" focusable="false" aria-hidden="true"><rect width="500" height="360" fill="${background}"/><ellipse cx="250" cy="292" rx="200" ry="10" fill="rgba(0,0,0,.08)"/><g fill="none" stroke="#1d1f22" stroke-width="7"><circle cx="135" cy="230" r="62"/><circle cx="365" cy="230" r="62"/></g><g fill="none" stroke="#888" stroke-width="1.2"><circle cx="135" cy="230" r="52"/><circle cx="365" cy="230" r="52"/>${spokes(135, 230, 52)}${spokes(365, 230, 52)}</g><g fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M135 230 L215 140 L330 140 L250 232 Z"/><path d="M215 140 L195 110"/><path d="M330 140 L365 230"/><path d="M322 120 L338 160"/></g><g stroke="#1d1f22" stroke-width="7" stroke-linecap="round" fill="none"><path d="M178 108 L215 108"/><path d="M315 118 C330 108 352 108 360 122"/></g><circle cx="250" cy="232" r="13" fill="#1d1f22"/></svg>`;
}
