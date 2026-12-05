const STYLE_ID = 'mmdsz-web-overrides';

/**
 * Weben a böngésző saját jelszó-felfedő (Edge: „szem”) és törlő gombja elrejtve, mert a
 * jelszómezőnek saját 👁️ gombja van – különben két szem ikon jelenne meg.
 */
export function installWebStyleOverrides() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = 'input::-ms-reveal,input::-ms-clear{display:none;}';
  document.head.appendChild(style);
}
