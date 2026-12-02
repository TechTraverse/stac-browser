<template>
  <section v-if="product" class="ss-edit">
    <div class="ss-pagehead">
      <div>
        <h2>{{ isNew ? 'New product' : 'Edit product' }}</h2>
        <p>Fill in the form; the catalog record (a STAC Collection) is written for you.</p>
      </div>
    </div>

    <div class="ss-edit-layout">
      <form class="ss-edit-form" novalidate @submit.prevent>
        <!-- 1. About -->
        <fieldset class="ss-card">
          <legend><span class="ss-step">1</span> About the product</legend>

          <div class="mb-3">
            <label class="form-label ss-required" for="ss-title">Title</label>
            <input
              id="ss-title" v-model="product.title" type="text" class="form-control form-control-lg"
              :class="invalid('title')" placeholder="e.g. VIIRS Sea Surface Temperature" @input="titleChanged"
            >
          </div>

          <div class="mb-3">
            <label class="form-label ss-required" for="ss-id">Identifier</label>
            <input
              id="ss-id" v-model="product.collectionId" type="text" class="form-control ss-mono"
              :class="invalid('collectionId')" @input="idTouched = true"
              :readonly="wasPublished"
            >
            <div class="form-text">
              Used in the product's web address.
              <template v-if="wasPublished">It cannot be changed now that the product is published.</template>
              <template v-else>Suggested from the title; it cannot be changed after publishing.</template>
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label ss-required" for="ss-desc">Description</label>
            <textarea
              id="ss-desc" v-model="product.description" class="form-control" :class="invalid('description')"
              rows="4"
              placeholder="What the product contains and what it is used for."
            />
          </div>

          <div class="row">
            <div class="col-md-7 mb-3">
              <label class="form-label">Keywords</label>
              <multiselect
                v-model="product.keywords" :options="product.keywords" multiple taggable
                placeholder="Type a keyword and press Enter" tag-placeholder="Press Enter to add"
                select-label="" deselect-label="" selected-label="" @tag="addKeyword"
              >
                <template #noOptions>Type a keyword and press Enter</template>
              </multiselect>
            </div>
            <div class="col-md-5 mb-3">
              <label class="form-label ss-required" for="ss-license">License</label>
              <select id="ss-license" v-model="product.license" class="form-select">
                <option v-for="license in licenses" :key="license.value" :value="license.value">{{ license.label }}</option>
              </select>
            </div>
          </div>
        </fieldset>

        <!-- 2. Providers -->
        <fieldset class="ss-card">
          <legend><span class="ss-step">2</span> Providers</legend>
          <p class="ss-help">Who produces, processes, licenses and hosts this product?</p>

          <multiselect
            :model-value="null" :options="availableProviders" track-by="id" label="name"
            placeholder="Add a provider from the managed list" select-label="" deselect-label=""
            :class="invalid('providers')" :reset-after="true" @select="addProvider"
          >
            <template #option="{ option }">
              <strong>{{ option.name }}</strong>
              <span v-if="option.description" class="ss-option-note"> – {{ option.description }}</span>
            </template>
            <template #noOptions>Every provider in the list has been added.</template>
            <template #noResult>No provider with that name.</template>
          </multiselect>
          <div class="ss-notlisted">
            Not in the list?
            <button type="button" class="btn btn-link p-0 align-baseline" @click="openEntry('providers')">Add a new provider</button>
          </div>

          <ul v-if="product.providers.length > 0" class="ss-chosen">
            <li v-for="ref in chosenProviders" :key="ref.providerId">
              <div class="ss-chosen-head">
                <b-icon-building aria-hidden="true" />
                <strong>{{ ref.provider.name }}</strong>
                <span v-if="ref.provider.contactEmail" class="small ss-muted">
                  {{ ref.provider.contactName }} · {{ ref.provider.contactEmail }}
                </span>
                <button type="button" class="btn btn-sm btn-link text-danger ms-auto p-0" @click="removeProvider(ref.providerId)">
                  Remove
                </button>
              </div>
              <div class="ss-roles" role="group" :aria-label="`Roles of ${ref.provider.name}`">
                <span class="small ss-muted me-1">Roles for this product:</span>
                <label v-for="role in roles" :key="role.value" class="ss-role" :class="{ active: ref.entry.roles.includes(role.value) }" :title="role.help">
                  <input v-model="ref.entry.roles" type="checkbox" class="visually-hidden" :value="role.value">
                  <b-icon-check-lg v-if="ref.entry.roles.includes(role.value)" aria-hidden="true" />
                  {{ role.label }}
                </label>
              </div>
            </li>
          </ul>
        </fieldset>

        <!-- 3. Platforms and instruments -->
        <fieldset class="ss-card">
          <legend><span class="ss-step">3</span> Platforms and instruments</legend>
          <p class="ss-help">Which satellites and sensors does the data come from?</p>

          <div class="mb-3">
            <label class="form-label ss-required">Platforms</label>
            <multiselect
              v-model="platforms" :options="platformOptions" multiple track-by="id"
              label="name"
              :close-on-select="false" placeholder="Choose platforms" :class="invalid('platforms')"
              select-label="" deselect-label="" selected-label=""
            >
              <template #option="{ option }">
                <strong>{{ option.name }}</strong>
                <span v-if="option.longName && option.longName !== option.name" class="ss-option-note"> – {{ option.longName }}</span>
              </template>
              <template #noResult>No platform with that name in the managed list.</template>
            </multiselect>
            <div class="ss-notlisted">
              Not in the list?
              <button type="button" class="btn btn-link p-0 align-baseline" @click="openGcmd('platforms')">Add from GCMD</button>
              or
              <button type="button" class="btn btn-link p-0 align-baseline" @click="openEntry('platforms')">add a custom platform</button>
            </div>
          </div>

          <div>
            <label class="form-label ss-required">Instruments</label>
            <multiselect
              v-model="instruments" :options="instrumentOptions" multiple track-by="id"
              label="name"
              :close-on-select="false" placeholder="Choose instruments" :class="invalid('instruments')"
              select-label="" deselect-label="" selected-label=""
            >
              <template #option="{ option }">
                <strong>{{ option.name }}</strong>
                <span v-if="option.longName && option.longName !== option.name" class="ss-option-note"> – {{ option.longName }}</span>
              </template>
              <template #noResult>No instrument with that name in the managed list.</template>
              <template #noOptions>No instruments in the managed list.</template>
            </multiselect>
            <div v-if="canNarrowInstruments" class="form-check mt-2">
              <input id="ss-narrow" v-model="narrowInstruments" type="checkbox" class="form-check-input">
              <label class="form-check-label" for="ss-narrow">
                Only suggest instruments flown on {{ platforms.map(p => p.name).join(', ') }}
              </label>
            </div>
            <div class="ss-notlisted">
              Not in the list?
              <button type="button" class="btn btn-link p-0 align-baseline" @click="openGcmd('instruments')">Add from GCMD</button>
              or
              <button type="button" class="btn btn-link p-0 align-baseline" @click="openEntry('instruments')">add a custom instrument</button>
            </div>
          </div>
        </fieldset>

        <!-- 4. Coverage -->
        <fieldset class="ss-card">
          <legend><span class="ss-step">4</span> Coverage</legend>

          <label class="form-label ss-required">Area covered</label>
          <div class="ss-presets">
            <button
              v-for="preset in presets" :key="preset.label" type="button" class="btn btn-sm"
              :class="isPreset(preset) ? 'btn-primary' : 'btn-outline-primary'" @click="product.bbox = [...preset.bbox]"
            >
              {{ preset.label }}
            </button>
          </div>
          <div class="ss-bbox" :class="invalid('bbox')">
            <div v-for="(side, index) in bboxSides" :key="side" class="input-group input-group-sm">
              <span class="input-group-text">{{ side }}</span>
              <input v-model.number="product.bbox[index]" type="number" step="any" class="form-control" :aria-label="side">
            </div>
          </div>

          <div class="row mt-3">
            <div class="col-md-4 mb-2">
              <label class="form-label ss-required" for="ss-start">Data starts</label>
              <input id="ss-start" v-model="product.start" type="date" class="form-control" :class="invalid('start')">
            </div>
            <div class="col-md-4 mb-2">
              <label class="form-label" for="ss-end">Data ends</label>
              <input id="ss-end" v-model="product.end" type="date" class="form-control" :disabled="ongoing">
            </div>
            <div class="col-md-4 mb-2 d-flex align-items-end">
              <div class="form-check mb-2">
                <input id="ss-ongoing" v-model="ongoing" type="checkbox" class="form-check-input">
                <label class="form-check-label" for="ss-ongoing">Still being produced</label>
              </div>
            </div>
          </div>
        </fieldset>
      </form>

      <!-- Side panel -->
      <aside class="ss-edit-side">
        <div class="ss-card ss-checklist">
          <h3>
            <template v-if="issues.length === 0"><b-icon-check-circle-fill class="text-success" aria-hidden="true" /> Ready to publish</template>
            <template v-else>{{ issues.length }} {{ issues.length === 1 ? 'thing' : 'things' }} left to do</template>
          </h3>
          <ul v-if="issues.length > 0">
            <li v-for="issue in issues" :key="issue.text">
              <b-icon-circle aria-hidden="true" /> {{ issue.text }}
            </li>
          </ul>
          <p v-else class="small ss-muted mb-0">Every required field is filled in.</p>

          <div class="ss-actions">
            <button type="button" class="btn btn-primary" @click="save('published')">
              <b-icon-cloud-arrow-up aria-hidden="true" /> {{ product.status === 'published' ? 'Publish changes' : 'Publish' }}
            </button>
            <button type="button" class="btn btn-outline-primary" @click="save('draft')">Save as draft</button>
            <router-link to="/self-service/products" class="btn btn-link">Cancel</router-link>
          </div>
        </div>

        <div class="ss-card">
          <button type="button" class="ss-preview-toggle" :aria-expanded="showPreview" @click="showPreview = !showPreview">
            <b-icon-braces aria-hidden="true" />
            <span>STAC Collection preview</span>
            <b-icon-chevron-up v-if="showPreview" class="ms-auto" aria-hidden="true" />
            <b-icon-chevron-down v-else class="ms-auto" aria-hidden="true" />
          </button>
          <template v-if="showPreview">
            <p class="small ss-muted my-2">Written from the form as you type. This is what the catalog API would receive.</p>
            <pre class="ss-json">{{ preview }}</pre>
          </template>
        </div>
      </aside>
    </div>

    <EntryModal v-model="entryOpen" :kind="entryKind" @saved="entrySaved" />
    <GcmdModal v-model="gcmdOpen" :kind="gcmdKind" @added="gcmdAdded" @custom="customFromGcmd" />
  </section>

  <div v-else class="ss-empty">
    <p>This product does not exist (any more).</p>
    <router-link to="/self-service/products" class="btn btn-primary">Back to products</router-link>
  </div>
</template>

<script>
import { defineComponent, defineAsyncComponent } from 'vue';
import EntryModal from './EntryModal.vue';
import GcmdModal from './GcmdModal.vue';
import {
  BBOX_PRESETS, LICENSES, PROVIDER_ROLES,
  state, ui, byId, sorted, slugify, emptyProduct, saveProduct, productIssues, toStacCollection
} from './store.js';

export default defineComponent({
  name: 'ProductEdit',
  components: {
    EntryModal,
    GcmdModal,
    Multiselect: defineAsyncComponent(() => import('vue-multiselect'))
  },
  props: {
    id: { type: String, default: null }
  },
  data() {
    return {
      state,
      product: null,
      idTouched: false,
      tried: false,
      ongoing: true,
      narrowInstruments: true,
      showPreview: true,
      entryOpen: false,
      entryKind: 'providers',
      gcmdOpen: false,
      gcmdKind: 'platforms',
      licenses: LICENSES,
      roles: PROVIDER_ROLES,
      presets: BBOX_PRESETS,
      bboxSides: ['West', 'South', 'East', 'North']
    };
  },
  computed: {
    isNew() {
      return !this.id;
    },
    wasPublished() {
      return !this.isNew && this.state.products.find(p => p.id === this.id)?.status === 'published';
    },
    issues() {
      return productIssues(this.product);
    },
    preview() {
      return JSON.stringify(toStacCollection(this.product), null, 2);
    },
    chosenProviders() {
      return this.product.providers
        .map(entry => ({ entry, providerId: entry.providerId, provider: byId('providers', entry.providerId) }))
        .filter(ref => ref.provider);
    },
    availableProviders() {
      void this.state.providers.length;
      const chosen = this.product.providers.map(p => p.providerId);
      return sorted('providers').filter(provider => !chosen.includes(provider.id));
    },
    platformOptions() {
      void this.state.platforms.length;
      return sorted('platforms');
    },
    platforms: {
      get() {
        return this.product.platformIds.map(id => byId('platforms', id)).filter(Boolean);
      },
      set(list) {
        this.product.platformIds = list.map(p => p.id);
      }
    },
    linkedInstruments() {
      const ids = this.product.platformIds;
      return sorted('instruments').filter(i => (i.platformIds || []).some(p => ids.includes(p)));
    },
    canNarrowInstruments() {
      return this.linkedInstruments.length > 0;
    },
    instrumentOptions() {
      void this.state.instruments.length;
      if (this.canNarrowInstruments && this.narrowInstruments) {
        // Keep anything already chosen visible
        const chosen = this.instruments.filter(i => !this.linkedInstruments.includes(i));
        return this.linkedInstruments.concat(chosen);
      }
      return sorted('instruments');
    },
    instruments: {
      get() {
        return this.product.instrumentIds.map(id => byId('instruments', id)).filter(Boolean);
      },
      set(list) {
        this.product.instrumentIds = list.map(i => i.id);
      }
    }
  },
  watch: {
    id: {
      immediate: true,
      handler() {
        this.loadProduct();
      }
    },
    ongoing(value) {
      if (value && this.product) {
        this.product.end = '';
      }
    }
  },
  methods: {
    loadProduct() {
      this.tried = false;
      if (this.isNew) {
        this.product = emptyProduct();
        this.idTouched = false;
        this.ongoing = true;
        return;
      }
      const stored = this.state.products.find(p => p.id === this.id);
      this.product = stored ? JSON.parse(JSON.stringify(stored)) : null;
      this.idTouched = true;
      this.ongoing = !stored?.end;
    },
    invalid(field) {
      return { 'is-invalid': this.tried && this.issues.some(issue => issue.field === field) };
    },
    titleChanged() {
      if (!this.idTouched) {
        this.product.collectionId = slugify(this.product.title);
      }
    },
    addKeyword(keyword) {
      const value = keyword.trim();
      if (value && !this.product.keywords.includes(value)) {
        this.product.keywords.push(value);
      }
    },
    addProvider(provider) {
      if (!this.product.providers.some(p => p.providerId === provider.id)) {
        this.product.providers.push({ providerId: provider.id, roles: [...(provider.roles || [])] });
      }
    },
    removeProvider(id) {
      this.product.providers = this.product.providers.filter(p => p.providerId !== id);
    },
    isPreset(preset) {
      return preset.bbox.every((value, index) => Number(this.product.bbox[index]) === value);
    },
    openEntry(kind) {
      this.entryKind = kind;
      this.entryOpen = true;
    },
    openGcmd(kind) {
      this.gcmdKind = kind;
      this.gcmdOpen = true;
    },
    customFromGcmd() {
      this.gcmdOpen = false;
      this.openEntry(this.gcmdKind);
    },
    // A new registry entry made from this form is selected straight away
    select(kind, entry) {
      if (kind === 'providers') {
        this.addProvider(entry);
      }
      else if (kind === 'platforms' && !this.product.platformIds.includes(entry.id)) {
        this.product.platformIds.push(entry.id);
      }
      else if (kind === 'instruments' && !this.product.instrumentIds.includes(entry.id)) {
        this.product.instrumentIds.push(entry.id);
      }
    },
    entrySaved(entry) {
      this.select(this.entryKind, entry);
    },
    gcmdAdded(entry) {
      this.select(this.gcmdKind, entry);
    },
    save(status) {
      if (status === 'published' && this.issues.length > 0) {
        this.tried = true;
        this.$nextTick(() => {
          this.$el.querySelector('.is-invalid')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        return;
      }
      const saved = saveProduct(this.product, status);
      const name = saved.title || 'Untitled product';
      ui.flash = status === 'published'
        ? `“${name}” published. (Prototype: nothing was sent to the catalog API.)`
        : `“${name}” saved as a draft.`;
      this.$router.push('/self-service/products');
    }
  }
});
</script>

<style lang="scss" scoped>
.ss-edit {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.ss-edit-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(18rem, 26rem);
  gap: 1.25rem;
  align-items: start;
}

.ss-edit-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.ss-edit-side {
  position: sticky;
  top: 4.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-height: calc(100vh - 5.5rem);
  overflow: auto;
}

.ss-card {
  margin: 0;
  padding: 1.25rem;
  border: 1px solid var(--bs-border-color);
  border-radius: .4rem;
  background: var(--bs-body-bg);

  legend,
  h3 {
    float: none;
    display: flex;
    align-items: center;
    gap: .6rem;
    width: auto;
    margin: 0 0 .9rem;
    font-family: var(--nccf-font-nav, inherit);
    font-size: 1.2rem;
    font-weight: 700;
  }
}

.ss-step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  background: var(--bs-primary);
  color: #fff;
  font-size: .95rem;
}

.ss-help {
  margin: -.4rem 0 .9rem;
  color: var(--bs-secondary-color);
}

.ss-notlisted {
  margin-top: .4rem;
  font-size: .875rem;
  color: var(--bs-secondary-color);

  .btn-link {
    font-size: inherit;
  }
}

.ss-option-note {
  opacity: .8;
  font-size: .875em;
}

.ss-chosen {
  display: flex;
  flex-direction: column;
  gap: .5rem;
  margin: 1rem 0 0;
  padding: 0;
  list-style: none;

  > li {
    padding: .7rem .9rem;
    border: 1px solid var(--bs-border-color);
    border-left: .3rem solid var(--bs-primary);
    border-radius: .3rem;
    background: var(--bs-tertiary-bg);
  }
}

.ss-chosen-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .5rem;
}

.ss-roles {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .35rem;
  margin-top: .5rem;
}

.ss-role {
  display: inline-flex;
  align-items: center;
  gap: .25rem;
  padding: .15rem .7rem;
  border: 1px solid var(--bs-border-color);
  border-radius: 1rem;
  background: var(--bs-body-bg);
  font-size: .85rem;
  cursor: pointer;
  user-select: none;

  &.active {
    border-color: var(--bs-primary);
    background: var(--bs-primary);
    color: #fff;
  }

  &:focus-within {
    outline: 2px solid var(--bs-primary);
    outline-offset: 2px;
  }
}

.ss-presets {
  display: flex;
  flex-wrap: wrap;
  gap: .4rem;
  margin-bottom: .6rem;
}

.ss-bbox {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: .5rem;
  padding: .1rem;
  border-radius: .3rem;

  &.is-invalid {
    outline: 1px solid var(--bs-form-invalid-border-color);
  }

  .input-group-text {
    min-width: 3.6rem;
  }
}

.ss-checklist {
  ul {
    display: flex;
    flex-direction: column;
    gap: .3rem;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: .9rem;
  }
}

.ss-actions {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
  margin-top: 1rem;
}

.ss-preview-toggle {
  display: flex;
  align-items: center;
  gap: .5rem;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font-family: var(--nccf-font-nav, inherit);
  font-size: 1.05rem;
  font-weight: 700;
}

.ss-json {
  max-height: 22rem;
}

:deep(.multiselect.is-invalid .multiselect__tags) {
  border-color: var(--bs-form-invalid-border-color);
}

@media (max-width: 991.98px) {
  .ss-edit-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .ss-edit-side {
    position: static;
    max-height: none;
  }

  .ss-bbox {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
