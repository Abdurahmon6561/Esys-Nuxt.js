<!--
  ESYS Sites scene. A one-line prompt is typed and sent, page blocks fly out
  of the send button into their slots in the browser window, and the cursor
  presses Publish. The last slot stays an "add block" placeholder: the page is
  the owner's to keep building. This markup is the finished picture; the
  motion lives in utils/productArt.js and the look in product-art.css.
  Gradient ids are fixed: the page shows one sites scene.
-->
<script setup>
defineProps({
  // The line typed into the prompt bar, in the visitor's language.
  prompt: { type: String, required: true },
});
</script>

<template>
  <svg
    class="pa-scene pa-scene--sites"
    viewBox="0 0 440 270"
    fill="none"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <radialGradient id="pa-sites-glow">
        <stop class="pa-stop-accent" offset="0" stop-opacity="0.26" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="pa-sites-sheet" x1="0" y1="0" x2="0" y2="1">
        <stop class="pa-stop-hi" offset="0" />
        <stop class="pa-stop-lo" offset="1" />
      </linearGradient>
      <linearGradient id="pa-sites-accent" x1="0" y1="0" x2="1" y2="1">
        <stop class="pa-stop-accent" offset="0" />
        <stop class="pa-stop-teal" offset="1" />
      </linearGradient>
      <linearGradient id="pa-sites-photo" x1="0" y1="0" x2="1" y2="1">
        <stop class="pa-stop-accent" offset="0" stop-opacity="0.34" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0.06" />
      </linearGradient>
      <linearGradient id="pa-sites-bar" x1="0" y1="0" x2="1" y2="0">
        <stop class="pa-stop-accent" offset="0" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0.25" />
      </linearGradient>
      <linearGradient id="pa-sites-rim" gradientUnits="userSpaceOnUse" x1="96" y1="0" x2="344" y2="0">
        <stop class="pa-stop-accent" offset="0" stop-opacity="0" />
        <stop class="pa-stop-accent" offset="0.5" stop-opacity="0.9" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="pa-sites-shine" x1="0" y1="0" x2="1" y2="0">
        <stop class="pa-stop-accent" offset="0" stop-opacity="0" />
        <stop class="pa-stop-accent" offset="0.5" stop-opacity="0.26" />
        <stop class="pa-stop-accent" offset="1" stop-opacity="0" />
      </linearGradient>
      <clipPath id="pa-sites-page">
        <path d="M70 42h300v156a14 14 0 0 1-14 14H84a14 14 0 0 1-14-14Z" />
      </clipPath>
      <clipPath id="pa-sites-type">
        <rect class="pa-type-window" x="129" y="230" width="190" height="24" />
      </clipPath>
    </defs>

    <!-- far: light behind the window -->
    <g class="pa-depth" style="--k: 2">
      <circle cx="220" cy="112" r="170" fill="url(#pa-sites-glow)" />
      <path class="pa-spark" style="--d: 0" d="M44 45Q44 50 49 50Q44 50 44 55Q44 50 39 50Q44 50 44 45Z" />
      <path class="pa-spark" style="--d: 1" d="M400 84Q400 88 404 88Q400 88 400 92Q400 88 396 88Q400 88 400 84Z" />
      <path class="pa-spark" style="--d: 2" d="M40 172.5Q40 176 43.5 176Q40 176 40 179.5Q40 176 36.5 176Q40 176 40 172.5Z" />
      <path class="pa-spark" style="--d: 3" d="M402 193Q402 196 405 196Q402 196 402 199Q402 196 399 196Q402 196 402 193Z" />
    </g>

    <!-- middle: the browser window and the page inside it -->
    <g class="pa-depth" style="--k: 4">
      <rect class="pa-cast" x="70" y="20" width="300" height="198" rx="14" />
      <rect class="pa-window" x="70" y="14" width="300" height="198" rx="14" fill="url(#pa-sites-sheet)" />
      <path class="pa-chrome" d="M70 42V28a14 14 0 0 1 14-14h272a14 14 0 0 1 14 14v14Z" />
      <path class="pa-rim" stroke="url(#pa-sites-rim)" d="M96 14h248" />
      <path class="pa-edge" d="M70 42h300" />
      <circle class="pa-dot" cx="88" cy="28" r="3" />
      <circle class="pa-dot" cx="99" cy="28" r="3" />
      <circle class="pa-dot" cx="110" cy="28" r="3" />
      <rect class="pa-address" x="126" y="20" width="150" height="16" rx="8" />
      <circle class="pa-live" cx="137" cy="28" r="3" />
      <text class="pa-domain" x="146" y="31.7">esys.site</text>
      <circle class="pa-ripple" cx="330" cy="28" r="13" />
      <g class="pa-publish">
        <rect x="302" y="19" width="56" height="18" rx="9" fill="url(#pa-sites-accent)" />
        <path class="pa-on-accent" d="M330 32.5v-9M326 27.5l4-4 4 4" />
      </g>

      <rect class="pa-slot" x="82" y="50" width="276" height="16" rx="5" />
      <rect class="pa-slot" x="82" y="72" width="146" height="72" rx="7" />
      <rect class="pa-slot" x="234" y="72" width="124" height="72" rx="7" />
      <rect class="pa-slot" x="82" y="150" width="88" height="50" rx="7" />
      <rect class="pa-slot" x="176" y="150" width="88" height="50" rx="7" />
      <g class="pa-add">
        <rect class="pa-slot pa-slot--add" x="270" y="150" width="88" height="50" rx="7" />
        <path class="pa-plus" d="M314 168v14M307 175h14" />
      </g>

      <g class="pa-block pa-block--nav">
        <rect class="pa-paper" x="82" y="50" width="276" height="16" rx="5" />
        <path class="pa-mark" d="M92 58h16" />
        <path class="pa-line" d="M292 58h14M314 58h14M336 58h12" />
        <rect class="pa-flash" x="82" y="50" width="276" height="16" rx="5" />
      </g>
      <g class="pa-block pa-block--copy">
        <rect class="pa-paper" x="82" y="72" width="146" height="72" rx="7" />
        <path class="pa-title" d="M94 88h88M94 99h58" />
        <path class="pa-line" d="M94 112h112M94 120h78" />
        <rect class="pa-button" x="94" y="127" width="48" height="11" rx="5.5" />
        <rect class="pa-flash" x="82" y="72" width="146" height="72" rx="7" />
      </g>
      <g class="pa-block pa-block--photo">
        <rect class="pa-paper" x="234" y="72" width="124" height="72" rx="7" />
        <rect x="234" y="72" width="124" height="72" rx="7" fill="url(#pa-sites-photo)" />
        <path class="pa-wisp" style="--d: 0" d="M290 94c-3-3.5 3-5.5 0-9" />
        <path class="pa-wisp" style="--d: 1" d="M302 94c-3-3.5 3-5.5 0-9" />
        <path class="pa-cup" d="M282 100h28v9a12 12 0 0 1-12 12h-4a12 12 0 0 1-12-12Z" />
        <path class="pa-cup-line" d="M310 103h2.5a5 5 0 0 1 0 10H310M276 127h40" />
        <rect class="pa-flash" x="234" y="72" width="124" height="72" rx="7" />
      </g>
      <g class="pa-block pa-block--tile-a">
        <rect class="pa-paper" x="82" y="150" width="88" height="50" rx="7" />
        <rect class="pa-icon" x="92" y="159" width="13" height="13" rx="4" />
        <path class="pa-line" d="M92 183h52M92 191h34" />
        <rect class="pa-flash" x="82" y="150" width="88" height="50" rx="7" />
      </g>
      <g class="pa-block pa-block--tile-b">
        <rect class="pa-paper" x="176" y="150" width="88" height="50" rx="7" />
        <rect class="pa-icon" x="186" y="159" width="13" height="13" rx="4" />
        <path class="pa-line" d="M186 183h52M186 191h34" />
        <rect class="pa-flash" x="176" y="150" width="88" height="50" rx="7" />
      </g>

      <!-- a band of light that crosses the finished page when it goes live -->
      <g clip-path="url(#pa-sites-page)">
        <g transform="skewX(-18)">
          <rect class="pa-shine" x="40" y="42" width="64" height="170" fill="url(#pa-sites-shine)" />
        </g>
      </g>
    </g>

    <!-- near: the prompt bar -->
    <g class="pa-depth" style="--k: 6">
      <ellipse class="pa-breathe" cx="220" cy="246" rx="150" ry="28" fill="url(#pa-sites-glow)" />
      <rect class="pa-cast" x="92" y="229" width="256" height="36" rx="18" />
      <rect class="pa-bar" x="92" y="224" width="256" height="36" rx="18" stroke="url(#pa-sites-bar)" />
      <g class="pa-ai">
        <path class="pa-ai-star" d="M113 235Q113 242 120 242Q113 242 113 249Q113 242 106 242Q113 242 113 235Z" />
        <path class="pa-ai-star" d="M120.5 232.2Q120.5 235 123.3 235Q120.5 235 120.5 237.8Q120.5 235 117.7 235Q120.5 235 120.5 232.2Z" />
      </g>
      <text class="pa-prompt-text" x="130" y="246.6" clip-path="url(#pa-sites-type)">{{ prompt }}</text>
      <path class="pa-caret" d="M130 234v16" />
      <circle class="pa-send-ring" cx="327" cy="242" r="12.5" />
      <g class="pa-send">
        <circle cx="327" cy="242" r="12.5" fill="url(#pa-sites-accent)" />
        <path class="pa-on-accent" d="M327 247.5v-11M322 241.5l5-5 5 5" />
      </g>
    </g>

    <!-- the cursor ends on Publish, so it shares the window's depth -->
    <g class="pa-depth" style="--k: 4">
      <g class="pa-cursor">
        <g class="pa-cursor-press">
          <path class="pa-cursor-arrow" d="M341 31v17l4.6-4.1 3 6.7 2.8-1.3-3-6.6 6-.5Z" />
        </g>
      </g>
    </g>
  </svg>
</template>
