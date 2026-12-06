<script setup lang="ts">
// The checked site as Google rendered it: desktop run in a laptop, mobile
// run in a phone. Either side shows a scan placeholder until its shot lands.
defineProps<{
  desktop: string | null;
  mobile: string | null;
  host: string;
  desktopPending: boolean;
  mobilePending: boolean;
}>();
</script>

<template>
  <figure class="devices">
    <div class="devices__stage">
      <div class="laptop">
        <div class="laptop__lid">
          <div class="laptop__screen">
            <img
              v-if="desktop"
              class="laptop__shot"
              :src="desktop"
              :alt="$t('tools.audit.report.desktopAlt', { host })"
              width="1350"
              height="940"
            >
            <span v-else-if="desktopPending" class="laptop__scan" aria-hidden="true" />
          </div>
        </div>
        <div class="laptop__base" aria-hidden="true" />
      </div>
      <AuditPhoneShot
        v-if="mobile || mobilePending"
        class="devices__phone"
        :src="mobile"
        :host="host"
        :pending="mobilePending"
        bare
      />
    </div>
    <figcaption class="devices__caption" :role="!desktop && desktopPending ? 'status' : undefined">
      {{ !desktop && !mobile ? $t("tools.audit.report.shotPending") : $t("tools.audit.report.devicesCaption") }}
    </figcaption>
  </figure>
</template>

<style scoped>
.devices {
  display: grid;
  gap: 0.85rem;
  width: 100%;
  max-width: 20rem;
  margin: 0;
}

.devices__stage {
  position: relative;
  padding: 0 1.75rem 1.25rem 0;
}

.laptop__lid {
  padding: 3.5% 3.5% 4.5%;
  border-radius: 12px 12px 5px 5px;
  background: linear-gradient(180deg, #121520, #07080d 40%);
  box-shadow:
    inset 0 0 0 1px rgba(var(--c-fg-rgb), 0.06),
    0 0 0 1px #2c313c,
    0 0 0 2px #5b616d,
    0 24px 44px -20px rgba(var(--c-shadow-rgb), calc(0.85 * var(--c-shadow-k)));
}

.laptop__screen {
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-radius: 3px;
  background: #0b1029;
}

.laptop__shot {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
  animation: devices-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.laptop__scan {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, transparent, rgba(var(--c-teal-soft-rgb), 0.18) 85%, rgba(var(--c-teal-soft-rgb), 0.6) 99%, transparent) 0 0 / 100% 35% no-repeat,
    repeating-linear-gradient(180deg, rgba(var(--c-sky-rgb), 0.06) 0 0.45rem, transparent 0.45rem 1.2rem);
  animation: devices-scan 1.8s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}

.laptop__base {
  width: 112%;
  height: 0;
  padding-bottom: 3.6%;
  margin-left: -6%;
  border-radius: 2px 2px 12px 12px / 2px 2px 60% 60%;
  background: linear-gradient(180deg, #e3e6ec 0%, #a9aeb8 35%, #6c717b 75%, #3b3f47 100%);
}

.devices__stage .devices__phone {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 5.25rem;
}

.devices__caption {
  font-size: 0.75rem;
  line-height: 1.35;
  text-align: center;
  color: rgba(var(--c-ink-rgb), calc(0.62 + 0.38 * var(--c-text-lift)));
}

@keyframes devices-in {
  from {
    opacity: 0;
    filter: blur(6px);
  }
}

@keyframes devices-scan {
  from { background-position: 0 -40%, 0 0; }
  to { background-position: 0 140%, 0 0; }
}

@media (prefers-reduced-motion: reduce) {
  .laptop__shot,
  .laptop__scan {
    animation: none;
  }
}

@media print {
  .laptop__scan {
    display: none;
  }
}
</style>
