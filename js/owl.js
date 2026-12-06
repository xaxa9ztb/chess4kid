/* Giáo sư Cú – nhân vật hướng dẫn, vẽ bằng SVG (thiết kế riêng cho Cờ Vua Nhí).
 * Dùng: Owl.mount(el) cho mọi phần tử có class "owl".
 * Tâm trạng đổi bằng class trên phần tử: "cheer" (giơ cánh), "think" (nghĩ), "talk" (đang nói), "sad".
 */
(function (global) {
  'use strict';

  const SVG = `
<svg viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Giáo sư Cú">
  <ellipse class="o-shadow" cx="100" cy="222" rx="52" ry="7" fill="rgba(60,30,80,.18)"/>
  <g class="o-body">
    <!-- chân -->
    <g fill="#ff9f1c">
      <ellipse cx="80" cy="212" rx="12" ry="6"/>
      <ellipse cx="120" cy="212" rx="12" ry="6"/>
    </g>
    <!-- thân -->
    <ellipse cx="100" cy="148" rx="64" ry="68" fill="#8a5a44"/>
    <ellipse cx="100" cy="160" rx="42" ry="50" fill="#f7e4c6"/>
    <g fill="none" stroke="#e2c49b" stroke-width="3" stroke-linecap="round">
      <path d="M80 150 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0"/>
      <path d="M78 170 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0" transform="translate(-3 0)"/>
      <path d="M84 190 q5 6 10 0 q5 6 10 0 q5 6 10 0"/>
    </g>
    <!-- cánh -->
    <g class="o-wing o-wing-l"><path d="M42 120 C18 140 20 185 48 196 C52 170 54 145 42 120 Z" fill="#6e4433"/></g>
    <g class="o-wing o-wing-r"><path d="M158 120 C182 140 180 185 152 196 C148 170 146 145 158 120 Z" fill="#6e4433"/></g>
    <!-- nơ -->
    <g class="o-bow">
      <path d="M100 128 L78 118 L78 140 Z" fill="#e63946"/>
      <path d="M100 128 L122 118 L122 140 Z" fill="#e63946"/>
      <circle cx="100" cy="129" r="6" fill="#c1121f"/>
    </g>
    <!-- đầu -->
    <g class="o-head">
      <path d="M48 66 L40 30 L72 52 Z" fill="#6e4433"/>
      <path d="M152 66 L160 30 L128 52 Z" fill="#6e4433"/>
      <ellipse cx="100" cy="82" rx="60" ry="50" fill="#8a5a44"/>
      <circle cx="76" cy="84" r="27" fill="#f2d3ad"/>
      <circle cx="124" cy="84" r="27" fill="#f2d3ad"/>
      <ellipse cx="62" cy="108" rx="9" ry="5" fill="#ff8fab" opacity=".7"/>
      <ellipse cx="138" cy="108" rx="9" ry="5" fill="#ff8fab" opacity=".7"/>
      <!-- mắt -->
      <circle cx="76" cy="84" r="17" fill="#fff"/>
      <circle cx="124" cy="84" r="17" fill="#fff"/>
      <g class="o-pupils">
        <circle cx="78" cy="86" r="9" fill="#2b2238"/>
        <circle cx="122" cy="86" r="9" fill="#2b2238"/>
        <circle cx="81" cy="82" r="3.2" fill="#fff"/>
        <circle cx="125" cy="82" r="3.2" fill="#fff"/>
      </g>
      <g class="o-lids" fill="#f2d3ad">
        <ellipse cx="76" cy="84" rx="19" ry="19"/>
        <ellipse cx="124" cy="84" rx="19" ry="19"/>
      </g>
      <!-- kính -->
      <g fill="none" stroke="#d4a017" stroke-width="4.5">
        <circle cx="76" cy="84" r="21"/>
        <circle cx="124" cy="84" r="21"/>
        <path d="M97 82 q3 -5 6 0"/>
      </g>
      <!-- mỏ -->
      <path class="o-beak" d="M100 96 L91 104 L100 118 L109 104 Z" fill="#ff9f1c" stroke="#e07b00" stroke-width="2" stroke-linejoin="round"/>
      <!-- mũ giáo sư -->
      <g class="o-cap">
        <path d="M68 40 Q100 30 132 40 L132 56 Q100 48 68 56 Z" fill="#3a2d5c"/>
        <path d="M100 12 L166 34 L100 54 L34 34 Z" fill="#4b3a78"/>
        <path d="M100 12 L166 34 L100 54 L34 34 Z" fill="none" stroke="#2e2350" stroke-width="2"/>
        <circle cx="100" cy="33" r="4" fill="#ffd166"/>
        <g class="o-tassel">
          <path d="M100 33 L150 40 L152 62" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>
          <path d="M146 60 L158 60 L155 76 L149 76 Z" fill="#ffd166"/>
        </g>
      </g>
    </g>
  </g>
</svg>`;

  function mount(el) {
    if (!el || el.dataset.owl) return;
    el.dataset.owl = '1';
    el.innerHTML = SVG;
  }

  function mountAll(root) {
    (root || document).querySelectorAll('.owl').forEach(mount);
  }

  /* Đặt tâm trạng trong một khoảng thời gian rồi trở lại bình thường */
  function mood(el, name, ms) {
    if (!el) return;
    el.classList.remove('cheer', 'think', 'talk', 'sad');
    if (el._moodTimer) clearTimeout(el._moodTimer);
    if (!name) return;
    void el.offsetWidth; // chạy lại hiệu ứng
    el.classList.add(name);
    if (ms) el._moodTimer = setTimeout(() => el.classList.remove(name), ms);
  }

  const api = { SVG, mount, mountAll, mood };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Owl = api;
})(this);
