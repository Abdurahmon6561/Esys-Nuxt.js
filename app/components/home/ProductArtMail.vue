<!--
  ESYS Mail scene. Letters from four company addresses travel their routes to
  the point above an open envelope and drop in; the flap closes and the "@"
  seal is stamped on. This markup is the sealed, finished picture; the motion
  lives in utils/productArt.js and the look in product-art.css.
  Gradient ids are fixed: the page shows one mail scene.
-->
<template>
  <svg
    class="pa-scene pa-scene--mail"
    viewBox="0 0 440 270"
    fill="none"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <radialGradient id="pa-mail-glow">
        <stop class="pa-stop-accent" offset="0" stop-opacity="0.34" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="pa-mail-ground">
        <stop class="pa-stop-cast pa-stop-ground" offset="0" stop-opacity="0.6" />
        <stop class="pa-stop-cast" offset="1" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="pa-mail-route-l" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="220" y2="0">
        <stop class="pa-stop-accent" offset="0" stop-opacity="0.14" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0.9" />
      </linearGradient>
      <linearGradient id="pa-mail-route-r" gradientUnits="userSpaceOnUse" x1="370" y1="0" x2="220" y2="0">
        <stop class="pa-stop-accent" offset="0" stop-opacity="0.14" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0.9" />
      </linearGradient>
      <linearGradient id="pa-mail-rim" gradientUnits="userSpaceOnUse" x1="156" y1="0" x2="284" y2="0">
        <stop class="pa-stop-accent" offset="0" stop-opacity="0" />
        <stop class="pa-stop-accent" offset="0.5" stop-opacity="0.9" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="pa-mail-sheet" x1="0" y1="0" x2="0" y2="1">
        <stop class="pa-stop-hi" offset="0" />
        <stop class="pa-stop-lo" offset="1" />
      </linearGradient>
      <linearGradient id="pa-mail-seal" x1="0" y1="0" x2="1" y2="1">
        <stop class="pa-stop-accent" offset="0" />
        <stop class="pa-stop-teal" offset="1" />
      </linearGradient>
    </defs>

    <!-- far: light behind the envelope -->
    <g class="pa-depth" style="--k: 2">
      <circle cx="220" cy="190" r="150" fill="url(#pa-mail-glow)" />
      <path class="pa-spark" style="--d: 0" d="M118 209Q118 214 123 214Q118 214 118 219Q118 214 113 214Q118 214 118 209Z" />
      <path class="pa-spark" style="--d: 1" d="M330 88Q330 92 334 92Q330 92 330 96Q330 92 326 92Q330 92 330 88Z" />
      <path class="pa-spark" style="--d: 2" d="M38 88.5Q38 92 41.5 92Q38 92 38 95.5Q38 92 34.5 92Q38 92 38 88.5Z" />
      <path class="pa-spark" style="--d: 3" d="M402 203Q402 208 407 208Q402 208 402 213Q402 208 397 208Q402 208 402 203Z" />
      <path class="pa-spark" style="--d: 1.5" d="M318 239Q318 242 321 242Q318 242 318 245Q318 242 315 242Q318 242 318 239Z" />
    </g>

    <!-- middle: addresses and the routes their letters take -->
    <g class="pa-depth" style="--k: 4">
      <path class="pa-trail pa-trail--sales" pathLength="1" stroke="url(#pa-mail-route-l)" d="M106 46C144 8 206 6 220 64" />
      <path class="pa-trail pa-trail--info" pathLength="1" stroke="url(#pa-mail-route-r)" d="M344 40C302 2 236 6 220 64" />
      <path class="pa-trail pa-trail--hr" pathLength="1" stroke="url(#pa-mail-route-l)" d="M90 130C114 82 180 60 220 64" />
      <path class="pa-trail pa-trail--team" pathLength="1" stroke="url(#pa-mail-route-r)" d="M346 126C324 82 260 60 220 64" />

      <path class="pa-pulse" style="--d: 0" pathLength="1" d="M106 46C144 8 206 6 220 64" />
      <path class="pa-pulse" style="--d: 1" pathLength="1" d="M344 40C302 2 236 6 220 64" />
      <path class="pa-pulse" style="--d: 2" pathLength="1" d="M90 130C114 82 180 60 220 64" />
      <path class="pa-pulse" style="--d: 3" pathLength="1" d="M346 126C324 82 260 60 220 64" />

      <path class="pa-drop" d="M220 70V138" />
      <circle class="pa-node-ring" cx="220" cy="64" r="6" />
      <circle class="pa-node-dot" cx="220" cy="64" r="3" />

      <g class="pa-chip pa-chip--sales">
        <rect class="pa-chip-body" x="14" y="31" width="90" height="30" rx="15" />
        <circle class="pa-chip-ring" cx="31" cy="46" r="4" />
        <circle class="pa-chip-dot" cx="31" cy="46" r="4" />
        <text class="pa-chip-text" x="42" y="51">sales@</text>
      </g>
      <g class="pa-chip pa-chip--info">
        <rect class="pa-chip-body" x="346" y="25" width="80" height="30" rx="15" />
        <circle class="pa-chip-ring" cx="363" cy="40" r="4" />
        <circle class="pa-chip-dot" cx="363" cy="40" r="4" />
        <text class="pa-chip-text" x="374" y="45">info@</text>
      </g>
      <g class="pa-chip pa-chip--hr">
        <rect class="pa-chip-body" x="22" y="116" width="66" height="30" rx="15" />
        <circle class="pa-chip-ring" cx="39" cy="131" r="4" />
        <circle class="pa-chip-dot" cx="39" cy="131" r="4" />
        <text class="pa-chip-text" x="50" y="136">hr@</text>
      </g>
      <g class="pa-chip pa-chip--team">
        <rect class="pa-chip-body" x="348" y="111" width="86" height="30" rx="15" />
        <circle class="pa-chip-ring" cx="365" cy="126" r="4" />
        <circle class="pa-chip-dot" cx="365" cy="126" r="4" />
        <text class="pa-chip-text" x="376" y="131">team@</text>
      </g>
    </g>

    <!-- near: the envelope. Paint order is depth: open flap, inside, letters, pocket, closed flap, seal -->
    <g class="pa-depth" style="--k: 6">
      <ellipse class="pa-ground" cx="220" cy="258" rx="96" ry="8" fill="url(#pa-mail-ground)" />
      <g class="pa-bob">
        <g class="pa-catch">
          <path class="pa-flap-open" d="M146 146 209 90Q220 81 231 90L294 146Z" />
          <rect class="pa-env-back" x="138" y="140" width="164" height="106" rx="14" />

          <g class="pa-letter pa-letter--sales">
            <rect class="pa-cast" x="182" y="169" width="64" height="44" rx="6" />
            <rect class="pa-paper" x="182" y="166" width="64" height="44" rx="6" />
            <path class="pa-mark" d="M192 178h18" />
            <path class="pa-line" d="M192 188h44M192 197h30" />
          </g>
          <g class="pa-letter pa-letter--info">
            <rect class="pa-cast" x="194" y="165" width="64" height="44" rx="6" />
            <rect class="pa-paper" x="194" y="162" width="64" height="44" rx="6" />
            <path class="pa-mark" d="M204 174h18" />
            <path class="pa-line" d="M204 184h44M204 193h30" />
          </g>
          <g class="pa-letter pa-letter--hr">
            <rect class="pa-cast" x="185" y="163" width="64" height="44" rx="6" />
            <rect class="pa-paper" x="185" y="160" width="64" height="44" rx="6" />
            <path class="pa-mark" d="M195 172h18" />
            <path class="pa-line" d="M195 182h44M195 191h30" />
          </g>
          <g class="pa-letter pa-letter--team">
            <rect class="pa-cast" x="191" y="171" width="64" height="44" rx="6" />
            <rect class="pa-paper" x="191" y="168" width="64" height="44" rx="6" />
            <path class="pa-mark" d="M201 180h18" />
            <path class="pa-line" d="M201 190h44M201 199h30" />
          </g>

          <path
            class="pa-env-front"
            fill="url(#pa-mail-sheet)"
            d="M138 150V232a14 14 0 0 0 14 14H288a14 14 0 0 0 14-14V150L233 200a22 22 0 0 1-26 0Z"
          />
          <g class="pa-flap-closed">
            <path class="pa-cast" d="M150 144H290q9 0 11 8L233 202a22 22 0 0 1-26 0L139 152q2-8 11-8Z" />
            <path
              class="pa-flap-top"
              fill="url(#pa-mail-sheet)"
              d="M150 140H290q9 0 11 8L233 198a22 22 0 0 1-26 0L139 148q2-8 11-8Z"
            />
          </g>

          <path class="pa-rim" stroke="url(#pa-mail-rim)" d="M156 140h128" />

          <g class="pa-seal-glow">
            <circle class="pa-breathe" cx="220" cy="194" r="46" fill="url(#pa-mail-glow)" />
          </g>
          <path
            class="pa-burst"
            d="M246.8 205.1l7.4 3.1M231.1 220.8l3.1 7.4M208.9 220.8l-3.1 7.4M193.2 205.1l-7.4 3.1M193.2 182.9l-7.4-3.1M208.9 167.2l-3.1-7.4M231.1 167.2l3.1-7.4M246.8 182.9l7.4-3.1"
          />
          <g class="pa-seal">
            <circle class="pa-seal-rim" cx="220" cy="194" r="25" />
            <circle class="pa-seal-disc" cx="220" cy="194" r="21" fill="url(#pa-mail-seal)" />
            <circle class="pa-seal-mark" cx="220" cy="194" r="4.8" />
            <path class="pa-seal-mark" d="M224.8 189.2v6.2a4.4 4.4 0 0 0 7.9 2.4A13 13 0 1 0 226.1 205.5" />
          </g>
        </g>
      </g>
    </g>
  </svg>
</template>
