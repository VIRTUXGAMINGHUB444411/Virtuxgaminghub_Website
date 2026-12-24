/**
 * The VIRTUX shield, traced from the brand artwork on a 780 × 780 grid (y grows downwards).
 * The flat icons and the 3D logo are both drawn from these points, so they always match.
 */
export type Points = [number, number][];
export const shield = {
  outer: [[160, 66], [620, 66], [686, 130], [686, 414], [390, 734], [94, 414], [94, 130]] as Points,
  plate: [[171, 90], [609, 90], [662, 141], [662, 404], [390, 700], [118, 404], [118, 141]] as Points,
  line: [[178, 100], [602, 100], [652, 148], [652, 399], [390, 686], [128, 399], [128, 148]] as Points,
  left: [[173, 182], [318, 182], [386, 342], [386, 612]] as Points,
  right: [[442, 182], [607, 182], [394, 612], [394, 342]] as Points,
  gem: [[349, 214], [431, 214], [390, 290]] as Points,
};
const path = (points: Points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;

/** The shield as an SVG document, for icons and anywhere 3D is not available. */
export function shieldSvg(size = 780) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 780 780">
<defs>
<linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5146"/><stop offset=".55" stop-color="#d9262c"/><stop offset="1" stop-color="#8d0f19"/></linearGradient>
<linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5c4d"/><stop offset=".55" stop-color="#e01b22"/><stop offset="1" stop-color="#b80f1d"/></linearGradient>
<linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4121d"/><stop offset="1" stop-color="#7c0814"/></linearGradient>
</defs>
<path d="${path(shield.outer)}" fill="url(#rim)"/>
<path d="${path(shield.plate)}" fill="#140b0c"/>
<path d="${path(shield.line)}" fill="none" stroke="#5c4b4d" stroke-width="3"/>
<path d="${path(shield.left)}" fill="url(#l)"/>
<path d="${path(shield.right)}" fill="url(#r)"/>
<path d="${path(shield.gem)}" fill="#ff7a6c"/>
</svg>`;
}
