<template>
  <section class="ss-registry">
    <div class="ss-pagehead">
      <div>
        <h2>{{ meta.labelPlural }}</h2>
        <p>{{ intro }}</p>
      </div>
      <div class="ss-pagehead-actions">
        <template v-if="isVocab">
          <button type="button" class="btn btn-primary" @click="gcmdOpen = true">
            <b-icon-globe2 aria-hidden="true" /> Add from GCMD
          </button>
          <button type="button" class="btn btn-outline-primary" @click="openNew()">
            <b-icon-plus-lg aria-hidden="true" /> Add custom
          </button>
        </template>
        <button v-else type="button" class="btn btn-primary" @click="openNew()">
          <b-icon-plus-lg aria-hidden="true" /> Add provider
        </button>
      </div>
    </div>

    <div class="input-group ss-filter">
      <span class="input-group-text"><b-icon-search aria-hidden="true" /></span>
      <input v-model="filter" type="search" class="form-control" :placeholder="`Filter ${meta.plural}`" :aria-label="`Filter ${meta.plural}`">
    </div>

    <div v-if="entries.length === 0" class="ss-empty">
      <template v-if="filter">No {{ meta.singular }} matches “{{ filter }}”.</template>
      <template v-else>No {{ meta.plural }} yet.</template>
    </div>

    <div v-else class="table-responsive">
      <table class="table table-hover align-middle ss-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <template v-if="isProvider">
              <th scope="col">Point of contact</th>
              <th scope="col">Usual roles</th>
            </template>
            <template v-else>
              <th scope="col">Source</th>
              <th v-if="kind === 'instruments'" scope="col">Flown on</th>
            </template>
            <th scope="col">Used by</th>
            <th scope="col" class="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="entry in entries" :key="entry.id" :class="{ 'ss-new': entry.id === highlight }">
            <td>
              <strong>{{ entry.name }}</strong>
              <div v-if="entry.longName && entry.longName !== entry.name" class="small">{{ entry.longName }}</div>
              <div v-if="entry.description" class="small ss-muted">{{ entry.description }}</div>
              <div v-if="entry.category" class="small ss-muted">{{ entry.category }}</div>
            </td>
            <template v-if="isProvider">
              <td>
                <template v-if="entry.contactName || entry.contactEmail">
                  <div>{{ entry.contactName }}</div>
                  <a v-if="entry.contactEmail" :href="'mailto:' + entry.contactEmail" class="small">{{ entry.contactEmail }}</a>
                </template>
                <span v-else class="ss-muted">–</span>
              </td>
              <td>
                <span v-for="role in entry.roles" :key="role" class="ss-chip ss-chip-plain me-1">{{ role }}</span>
              </td>
            </template>
            <template v-else>
              <td>
                <span v-if="entry.source === 'gcmd'" class="ss-chip" title="From the NASA GCMD keyword list">
                  <b-icon-globe2 aria-hidden="true" /> GCMD
                </span>
                <span v-else class="ss-chip ss-chip-plain" title="Added by an NCCF data manager">
                  <b-icon-pencil aria-hidden="true" /> Custom
                </span>
              </td>
              <td v-if="kind === 'instruments'">
                <span v-for="platform in platformsOf(entry)" :key="platform.id" class="ss-chip ss-chip-plain me-1 mb-1">{{ platform.name }}</span>
                <span v-if="platformsOf(entry).length === 0" class="ss-muted">–</span>
              </td>
            </template>
            <td class="text-nowrap">
              <span v-if="usage(entry).length === 0" class="ss-muted">Not used yet</span>
              <span v-else :title="usage(entry).map(p => p.title).join('\n')">
                {{ usage(entry).length }} {{ usage(entry).length === 1 ? 'product' : 'products' }}
              </span>
            </td>
            <td class="text-end text-nowrap">
              <button type="button" class="btn btn-sm btn-outline-primary me-1" @click="openEdit(entry)">
                <b-icon-pencil aria-hidden="true" /> Edit
              </button>
              <button
                type="button" class="btn btn-sm btn-outline-danger"
                :disabled="usage(entry).length > 0"
                :title="usage(entry).length > 0 ? `In use by ${usage(entry).length} product(s), so it cannot be removed` : `Remove ${entry.name}`"
                @click="toRemove = entry"
              >
                <b-icon-trash aria-hidden="true" /> Remove
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntryModal v-model="editOpen" :kind="kind" :entry="editing" :prefillName="prefillName" @saved="onSaved" />
    <GcmdModal v-if="isVocab" v-model="gcmdOpen" :kind="kind" @added="onAdded" @custom="customFromGcmd" />

    <b-modal :model-value="Boolean(toRemove)" :title="`Remove ${meta.singular}?`" @update:model-value="toRemove = null">
      <p v-if="toRemove" class="mb-0">
        <strong>{{ toRemove.name }}</strong> will no longer be available when creating products.
      </p>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="toRemove = null">Cancel</button>
        <button type="button" class="btn btn-danger" @click="confirmRemove">Remove</button>
      </template>
    </b-modal>
  </section>
</template>

<script>
import { defineComponent, defineAsyncComponent } from 'vue';
import EntryModal from './EntryModal.vue';
import GcmdModal from './GcmdModal.vue';
import { KINDS, state, ui, byId, sorted, usedBy, removeEntry } from './store.js';

const INTRO = {
  providers: 'The organizations that produce, process, license or host products. A product can only name providers from this list, so names and contacts stay consistent across the catalog.',
  platforms: 'The satellites and other platforms that products can be attributed to. Start from the NASA GCMD keyword list and add your own where GCMD has no entry.',
  instruments: 'The sensors that products can be attributed to. Linking an instrument to its platforms lets the product form suggest the right instruments.'
};

export default defineComponent({
  name: 'Registry',
  components: {
    EntryModal,
    GcmdModal,
    BModal: defineAsyncComponent(() => import('bootstrap-vue-next').then(m => m.BModal))
  },
  props: {
    kind: { type: String, required: true }
  },
  data() {
    return {
      state,
      filter: '',
      editOpen: false,
      editing: null,
      prefillName: '',
      gcmdOpen: false,
      toRemove: null,
      highlight: null
    };
  },
  computed: {
    meta() {
      return KINDS[this.kind];
    },
    isProvider() {
      return this.kind === 'providers';
    },
    isVocab() {
      return !this.isProvider;
    },
    intro() {
      return INTRO[this.kind];
    },
    entries() {
      const q = this.filter.trim().toLowerCase();
      // Touch the reactive list so the table follows additions and removals
      void this.state[this.kind].length;
      return sorted(this.kind).filter(entry => !q
        || entry.name.toLowerCase().includes(q)
        || (entry.longName || '').toLowerCase().includes(q)
        || (entry.description || '').toLowerCase().includes(q));
    }
  },
  watch: {
    kind() {
      this.filter = '';
      this.highlight = null;
    }
  },
  methods: {
    usage(entry) {
      return usedBy(this.kind, entry.id);
    },
    platformsOf(entry) {
      return (entry.platformIds || []).map(id => byId('platforms', id)).filter(Boolean);
    },
    openNew(name = '') {
      this.editing = null;
      this.prefillName = name;
      this.editOpen = true;
    },
    openEdit(entry) {
      this.editing = entry;
      this.editOpen = true;
    },
    customFromGcmd(name) {
      this.gcmdOpen = false;
      this.openNew(name);
    },
    onSaved(entry) {
      this.highlight = entry.id;
      ui.flash = `${this.meta.label} “${entry.name}” saved. It can now be chosen when creating a product.`;
    },
    onAdded(entry) {
      this.highlight = entry.id;
    },
    confirmRemove() {
      const entry = this.toRemove;
      this.toRemove = null;
      removeEntry(this.kind, entry.id);
      ui.flash = `${this.meta.label} “${entry.name}” removed.`;
    }
  }
});
</script>

<style lang="scss" scoped>
.ss-registry {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.ss-filter {
  max-width: 26rem;
}

.ss-table {
  th {
    font-size: .8rem;
    text-transform: uppercase;
    letter-spacing: .03em;
    color: var(--bs-secondary-color);
  }

  tr.ss-new > td {
    --bs-table-bg: #eaf6ec;
    --bs-table-hover-bg: #dff0e2;
  }
}
</style>
