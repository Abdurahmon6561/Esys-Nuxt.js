<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from "vue";

// Ported from @paper-design/shaders-react <MeshGradient/> to Vue using the
// framework-agnostic core (`@paper-design/shaders`). WebGL → client-only.

const props = defineProps({
  colors: {
    type: Array,
    default: () => ["#000000", "#1a1a1a", "#333333", "#ffffff"],
  },
  speed: { type: Number, default: 1.0 },
  distortion: { type: Number, default: 0.8 },
  swirl: { type: Number, default: 0.6 },
});

const host = ref(null);
let mount = null;
let observer = null;
let toShaderColor = null;

// Palette swaps (theme switch) update the running shader in place.
watch(
  () => props.colors.join(),
  () => {
    if (!mount || !toShaderColor) return;
    mount.setUniforms({
      u_colors: props.colors.map((c) => toShaderColor(c)),
      u_colorsCount: props.colors.length,
    });
  },
);

onMounted(async () => {
  // Footer background — below the fold. Load the shader lib only when the
  // element approaches the viewport, and never before the thread is idle.
  await waitForVisible(host.value);
  await waitForIdle();
  if (!host.value) return; // unmounted while waiting

  const {
    ShaderMount,
    meshGradientFragmentShader,
    getShaderColorFromString,
    defaultObjectSizing,
    ShaderFitOptions,
  } = await import("@paper-design/shaders");
  if (!host.value) return; // unmounted while the chunk loaded

  toShaderColor = getShaderColorFromString;
  const colors = props.colors.map((c) => getShaderColorFromString(c));
  const s = defaultObjectSizing;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const uniforms = {
    u_colors: colors,
    u_colorsCount: colors.length,
    u_distortion: props.distortion,
    u_swirl: props.swirl,
    u_grainMixer: 0,
    u_grainOverlay: 0,
    u_fit: ShaderFitOptions.cover,
    u_scale: s.scale,
    u_rotation: s.rotation,
    u_offsetX: s.offsetX,
    u_offsetY: s.offsetY,
    u_originX: s.originX,
    u_originY: s.originY,
    u_worldWidth: s.worldWidth,
    u_worldHeight: s.worldHeight,
  };

  mount = new ShaderMount(
    host.value,
    meshGradientFragmentShader,
    uniforms,
    undefined,
    0,
    0,
    1,
    1280 * 720,
  );

  // Render one static frame, then animate only while the footer is visible.
  mount.setFrame(0);
  observer = new IntersectionObserver(([entry]) => {
    mount?.setSpeed(entry.isIntersecting && !reducedMotion ? props.speed : 0);
  });
  observer.observe(host.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  mount?.dispose();
  mount = null;
});
</script>

<template>
  <div ref="host" class="mesh-bg" aria-hidden="true" />
</template>

<style scoped>
.mesh-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.mesh-bg :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
