<template>
  <main class="selfservice">
    <div class="ss-prototype-note" role="note">
      <b-icon-cone-striped aria-hidden="true" />
      <span>
        <strong>Prototype.</strong>
        Nothing here is sent to the STAC API. Changes are kept in this browser only.
      </span>
      <button type="button" class="btn btn-sm btn-outline-secondary ms-auto" @click="reset">
        <b-icon-arrow-counterclockwise aria-hidden="true" /> Reset demo data
      </button>
    </div>

    <div v-if="ui.flash" class="alert alert-success ss-flash d-flex align-items-center" role="status">
      <b-icon-check-circle-fill class="me-2" aria-hidden="true" />
      <span>{{ ui.flash }}</span>
      <button type="button" class="btn-close ms-auto" aria-label="Dismiss" @click="ui.flash = null" />
    </div>

    <nav class="ss-tabs" aria-label="Self-service sections">
      <router-link v-for="tab in tabs" :key="tab.to" :to="tab.to" class="ss-tab" active-class="active">
        <component :is="tab.icon" aria-hidden="true" />
        <span>{{ tab.label }}</span>
        <span class="ss-count">{{ tab.count }}</span>
      </router-link>
      <router-link to="/" class="ss-back">
        <b-icon-arrow-left aria-hidden="true" /> Back to the catalog
      </router-link>
    </nav>

    <router-view />
  </main>
</template>

<script>
import { defineComponent } from 'vue';
import BIconBoxSeam from '~icons/bi/box-seam';
import BIconBuilding from '~icons/bi/building';
import BIconBroadcast from '~icons/bi/broadcast';
import BIconCamera from '~icons/bi/camera';
import { state, ui, resetDemoData } from './store.js';

export default defineComponent({
  name: 'SelfService',
  data() {
    return { state, ui };
  },
  computed: {
    tabs() {
      return [
        { to: '/self-service/products', label: 'Products', icon: BIconBoxSeam, count: this.state.products.length },
        { to: '/self-service/providers', label: 'Providers', icon: BIconBuilding, count: this.state.providers.length },
        { to: '/self-service/platforms', label: 'Platforms', icon: BIconBroadcast, count: this.state.platforms.length },
        { to: '/self-service/instruments', label: 'Instruments', icon: BIconCamera, count: this.state.instruments.length }
      ];
    }
  },
  watch: {
    '$route.path'() {
      this.showTitle();
    }
  },
  async created() {
    this.showTitle();
    // Load the root catalog in the background so the header looks as usual
    const { root, catalogUrl } = this.$store.state;
    if (!this.$store.getters.root && !root && catalogUrl) {
      try {
        await this.$store.dispatch('load', { url: catalogUrl });
      }
      catch (error) {
        console.warn(error);
      }
      this.showTitle();
    }
  },
  methods: {
    showTitle() {
      this.$store.commit('showPage', {
        page: () => ({ title: 'Self-Service: Product Management' })
      });
    },
    reset() {
      resetDemoData();
      this.ui.flash = 'Demo data was reset.';
      if (this.$route.name !== 'selfServiceProducts') {
        this.$router.push('/self-service/products');
      }
    }
  }
});
</script>

<style lang="scss">
// Hide STAC Browser's "Source" actions, they make no sense on these pages
#stac-browser:has(main.selfservice) header .page .actions {
  display: none;
}

.selfservice {
  --ss-border: var(--bs-border-color);
  display: flex;
  flex-direction: column;
  gap: 1rem;

  .ss-prototype-note {
    display: flex;
    align-items: center;
    gap: .6rem;
    padding: .5rem .75rem;
    border: 1px solid #e5c365;
    border-left-width: .35rem;
    background: #fdf6e0;
    border-radius: .25rem;
    font-size: .9rem;
  }

  .ss-flash {
    margin: 0;
  }

  .ss-tabs {
    display: flex;
    flex-wrap: wrap;
    align-items: stretch;
    gap: .25rem;
    border-bottom: 2px solid var(--ss-border);
  }

  .ss-tab {
    display: inline-flex;
    align-items: center;
    gap: .45rem;
    padding: .6rem 1rem;
    margin-bottom: -2px;
    border-bottom: 3px solid transparent;
    color: var(--bs-body-color);
    font-family: var(--nccf-font-nav, inherit);
    font-weight: 600;
    font-size: 1.05rem;
    text-decoration: none;

    &:hover {
      background: var(--bs-tertiary-bg);
    }

    &.active {
      color: var(--bs-primary);
      border-bottom-color: var(--bs-primary);
    }
  }

  .ss-count {
    min-width: 1.5rem;
    padding: 0 .4rem;
    border-radius: 1rem;
    background: var(--bs-secondary-bg);
    font-size: .8rem;
    text-align: center;
  }

  .ss-back {
    margin-left: auto;
    align-self: center;
    font-size: .9rem;
    text-decoration: none;
  }

  .ss-pagehead {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: .75rem 1rem;

    h2 {
      margin: 0;
      font-size: 1.5rem;
    }

    p {
      margin: .25rem 0 0;
      color: var(--bs-secondary-color);
      max-width: 46rem;
    }

    .ss-pagehead-actions {
      margin-left: auto;
      display: flex;
      gap: .5rem;
    }
  }

  .ss-chip {
    display: inline-flex;
    align-items: center;
    gap: .3rem;
    padding: .1rem .55rem;
    border-radius: 1rem;
    background: var(--bs-primary-bg-subtle);
    color: var(--bs-primary-text-emphasis);
    font-size: .8rem;
    white-space: nowrap;
  }

  .ss-chip-plain {
    background: var(--bs-secondary-bg);
    color: var(--bs-body-color);
  }

  .ss-empty {
    padding: 2.5rem 1rem;
    border: 2px dashed var(--ss-border);
    border-radius: .5rem;
    text-align: center;
    color: var(--bs-secondary-color);
  }

  .ss-muted {
    color: var(--bs-secondary-color);
  }

  .ss-mono {
    font-family: var(--bs-font-monospace);
    font-size: .85em;
  }
}

#stac-browser .ss-json {
  width: 100%;
  max-height: 60vh;
  margin: 0;
  padding: .75rem;
  overflow: auto;
  border-radius: .25rem;
  background: #f6f8fa;
  font-size: .8rem;
  white-space: pre;
}

.ss-required::after {
  content: " *";
  color: var(--bs-danger);
}
</style>
