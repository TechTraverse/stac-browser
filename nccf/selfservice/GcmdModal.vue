<template>
  <b-modal :model-value="modelValue" :title="`Add ${meta.plural} from GCMD`" size="lg" @shown="$refs.search?.focus()" @update:model-value="$emit('update:modelValue', $event)">
    <p class="small text-body-secondary mb-2">
      NASA's Global Change Master Directory (GCMD) keywords are the shared vocabulary for
      {{ meta.plural }} in earth science metadata.
      <template v-if="vocab">
        Bundled snapshot: version {{ vocab.keywordVersion }}, {{ vocab.concepts.length.toLocaleString() }} {{ meta.plural }}.
      </template>
    </p>

    <div class="input-group mb-2">
      <span class="input-group-text"><b-icon-search aria-hidden="true" /></span>
      <input
        ref="search" v-model="query" type="search" class="form-control"
        :placeholder="`Search GCMD ${meta.plural} by name, e.g. ${kind === 'platforms' ? 'GOES' : 'sounder'}`"
        :aria-label="`Search GCMD ${meta.plural}`"
      >
    </div>

    <div v-if="!vocab" class="text-center py-4"><b-spinner /></div>
    <div v-else-if="!query.trim()" class="ss-gcmd-hint">Start typing to search.</div>
    <div v-else-if="results.length === 0" class="ss-gcmd-hint">
      Nothing in GCMD matches “{{ query }}”.
      <button type="button" class="btn btn-link p-0 align-baseline" @click="$emit('custom', query.trim())">
        Add “{{ query.trim() }}” as a custom {{ meta.singular }}
      </button>
    </div>
    <ul v-else class="list-group ss-gcmd-results">
      <li v-for="concept in results" :key="concept.uuid" class="list-group-item d-flex align-items-center gap-3">
        <div class="flex-grow-1">
          <strong>{{ concept.name }}</strong>
          <span v-if="concept.longName && concept.longName !== concept.name"> – {{ concept.longName }}</span>
          <div class="small text-body-secondary">{{ concept.category }}</div>
        </div>
        <span v-if="isAdded(concept)" class="text-success text-nowrap">
          <b-icon-check-circle-fill aria-hidden="true" /> In your list
        </span>
        <button v-else type="button" class="btn btn-sm btn-outline-primary text-nowrap" @click="add(concept)">
          <b-icon-plus-lg aria-hidden="true" /> Add
        </button>
      </li>
      <li v-if="total > results.length" class="list-group-item small text-body-secondary">
        Showing {{ results.length }} of {{ total }} matches. Keep typing to narrow it down.
      </li>
    </ul>

    <template #footer>
      <button type="button" class="btn btn-primary" @click="$emit('update:modelValue', false)">Done</button>
    </template>
  </b-modal>
</template>

<script>
import { defineComponent, defineAsyncComponent } from 'vue';
import { KINDS, state, addFromGcmd } from './store.js';

const LIMIT = 40;
const loaders = {
  platforms: () => import('./data/gcmd-platforms.json'),
  instruments: () => import('./data/gcmd-instruments.json')
};

export default defineComponent({
  name: 'GcmdModal',
  components: {
    BModal: defineAsyncComponent(() => import('bootstrap-vue-next').then(m => m.BModal))
  },
  props: {
    modelValue: { type: Boolean, default: false },
    kind: { type: String, required: true }
  },
  emits: ['update:modelValue', 'added', 'custom'],
  data() {
    return {
      state,
      query: '',
      vocab: null
    };
  },
  computed: {
    meta() {
      return KINDS[this.kind];
    },
    matches() {
      const q = this.query.trim().toLowerCase();
      if (!q || !this.vocab) {
        return [];
      }
      const starts = [];
      const contains = [];
      for (const concept of this.vocab.concepts) {
        const name = concept.name.toLowerCase();
        if (name.startsWith(q)) {
          starts.push(concept);
        }
        else if (name.includes(q) || concept.longName.toLowerCase().includes(q)) {
          contains.push(concept);
        }
      }
      return starts.concat(contains);
    },
    total() {
      return this.matches.length;
    },
    results() {
      return this.matches.slice(0, LIMIT);
    }
  },
  watch: {
    modelValue: {
      immediate: true,
      async handler(open) {
        if (!open) {
          return;
        }
        this.query = '';
        if (this.vocab?.scheme !== this.kind) {
          this.vocab = null;
          this.vocab = (await loaders[this.kind]()).default;
        }
      }
    }
  },
  methods: {
    isAdded(concept) {
      return this.state[this.kind].some(entry => entry.gcmdUuid === concept.uuid);
    },
    add(concept) {
      this.$emit('added', addFromGcmd(this.kind, concept));
    }
  }
});
</script>

<style lang="scss" scoped>
.ss-gcmd-results {
  max-height: 50vh;
  overflow: auto;
}

.ss-gcmd-hint {
  padding: 2rem 1rem;
  text-align: center;
  color: var(--bs-secondary-color);
}
</style>
