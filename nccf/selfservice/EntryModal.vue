<template>
  <b-modal :model-value="modelValue" :title="title" size="lg" @update:model-value="$emit('update:modelValue', $event)">
    <form v-if="draft" :id="formId" novalidate @submit.prevent="save">
      <div v-if="isGcmd" class="alert alert-info py-2 small">
        <b-icon-globe2 aria-hidden="true" />
        This {{ meta.singular }} comes from the NASA GCMD keyword list, so its name is kept in step with GCMD.
        You can still describe how NCCF uses it.
      </div>

      <div class="mb-3">
        <label class="form-label ss-required" :for="formId + '-name'">{{ isProvider ? 'Provider name' : 'Short name' }}</label>
        <input
          :id="formId + '-name'" v-model="draft.name" type="text" class="form-control"
          :class="{ 'is-invalid': tried && nameError }" :readonly="isGcmd" :placeholder="namePlaceholder"
        >
        <div v-if="tried && nameError" class="invalid-feedback">{{ nameError }}</div>
      </div>

      <div v-if="!isProvider" class="mb-3">
        <label class="form-label" :for="formId + '-long'">Long name</label>
        <input :id="formId + '-long'" v-model="draft.longName" type="text" class="form-control" :readonly="isGcmd">
      </div>

      <div class="mb-3">
        <label class="form-label" :for="formId + '-desc'">Description</label>
        <textarea :id="formId + '-desc'" v-model="draft.description" class="form-control" rows="2" />
      </div>

      <template v-if="isProvider">
        <div class="mb-3">
          <label class="form-label" :for="formId + '-url'">Website</label>
          <input :id="formId + '-url'" v-model="draft.url" type="url" class="form-control" placeholder="https://">
        </div>

        <div class="row">
          <div class="col-md-6 mb-3">
            <label class="form-label" :for="formId + '-contact'">Point of contact</label>
            <input :id="formId + '-contact'" v-model="draft.contactName" type="text" class="form-control" placeholder="Name or team">
          </div>
          <div class="col-md-6 mb-3">
            <label class="form-label" :for="formId + '-email'">Contact email</label>
            <input
              :id="formId + '-email'" v-model="draft.contactEmail" type="email" class="form-control"
              :class="{ 'is-invalid': tried && emailError }" placeholder="name@noaa.gov"
            >
            <div v-if="tried && emailError" class="invalid-feedback">{{ emailError }}</div>
          </div>
        </div>

        <fieldset class="mb-1">
          <legend class="form-label fs-6">Usual roles</legend>
          <div class="form-text mt-0 mb-2">Pre-selected when this provider is added to a product. Can be changed per product.</div>
          <div v-for="role in roles" :key="role.value" class="form-check">
            <input :id="formId + '-role-' + role.value" v-model="draft.roles" class="form-check-input" type="checkbox" :value="role.value">
            <label class="form-check-label" :for="formId + '-role-' + role.value">
              {{ role.label }} <span class="text-body-secondary">– {{ role.help }}</span>
            </label>
          </div>
        </fieldset>
      </template>

      <div v-if="kind === 'instruments'" class="mb-1">
        <label class="form-label">Flown on</label>
        <multiselect
          v-model="flownOn" :options="platformOptions" multiple track-by="id"
          label="name"
          :close-on-select="false" placeholder="Choose platforms" select-label="" deselect-label=""
          selected-label=""
        >
          <template #noResult>No platform with that name. Add it under Platforms first.</template>
        </multiselect>
        <div class="form-text">Used to suggest this instrument when one of these platforms is chosen for a product.</div>
      </div>
    </form>

    <template #footer>
      <button type="button" class="btn btn-secondary" @click="$emit('update:modelValue', false)">Cancel</button>
      <button type="submit" class="btn btn-primary" :form="formId">
        <b-icon-check-lg aria-hidden="true" /> {{ entry ? 'Save changes' : 'Add ' + meta.singular }}
      </button>
    </template>
  </b-modal>
</template>

<script>
import { defineComponent, defineAsyncComponent } from 'vue';
import { KINDS, PROVIDER_ROLES, byId, nameTaken, newId, saveEntry, sorted } from './store.js';

let counter = 0;

export default defineComponent({
  name: 'EntryModal',
  components: {
    BModal: defineAsyncComponent(() => import('bootstrap-vue-next').then(m => m.BModal)),
    Multiselect: defineAsyncComponent(() => import('vue-multiselect'))
  },
  props: {
    modelValue: { type: Boolean, default: false },
    kind: { type: String, required: true },
    // The entry to edit, or null to add a new one
    entry: { type: Object, default: null },
    // Name to start a new entry with
    prefillName: { type: String, default: '' }
  },
  emits: ['update:modelValue', 'saved'],
  data() {
    return {
      formId: `ss-entry-${++counter}`,
      draft: null,
      tried: false,
      roles: PROVIDER_ROLES
    };
  },
  computed: {
    meta() {
      return KINDS[this.kind];
    },
    isProvider() {
      return this.kind === 'providers';
    },
    isGcmd() {
      return this.draft?.source === 'gcmd';
    },
    title() {
      return this.entry ? `Edit ${this.meta.singular}` : `Add a ${this.meta.singular}`;
    },
    namePlaceholder() {
      return { providers: 'e.g. NOAA NCEI', platforms: 'e.g. NOAA-21', instruments: 'e.g. VIIRS' }[this.kind];
    },
    nameError() {
      if (!this.draft.name.trim()) {
        return 'A name is required.';
      }
      if (nameTaken(this.kind, this.draft.name, this.draft.id)) {
        return `There is already a ${this.meta.singular} with this name.`;
      }
      return null;
    },
    emailError() {
      const email = (this.draft.contactEmail || '').trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return 'This does not look like an email address.';
      }
      return null;
    },
    platformOptions() {
      return sorted('platforms');
    },
    flownOn: {
      get() {
        return (this.draft.platformIds || []).map(id => byId('platforms', id)).filter(Boolean);
      },
      set(platforms) {
        this.draft.platformIds = platforms.map(p => p.id);
      }
    }
  },
  watch: {
    modelValue: {
      immediate: true,
      handler(open) {
        if (open) {
          this.tried = false;
          this.draft = this.entry ? JSON.parse(JSON.stringify(this.entry)) : { ...this.blank(), name: this.prefillName };
        }
      }
    }
  },
  methods: {
    blank() {
      if (this.isProvider) {
        return { id: null, name: '', description: '', url: '', roles: ['producer'], contactName: '', contactEmail: '' };
      }
      const entry = { id: null, name: '', longName: '', description: '', category: '', source: 'local', gcmdUuid: null };
      if (this.kind === 'instruments') {
        entry.platformIds = [];
      }
      return entry;
    },
    save() {
      this.tried = true;
      if (this.nameError || (this.isProvider && this.emailError)) {
        return;
      }
      const entry = { ...this.draft, name: this.draft.name.trim() };
      if (!entry.id) {
        entry.id = newId();
      }
      const saved = saveEntry(this.kind, entry);
      this.$emit('saved', saved);
      this.$emit('update:modelValue', false);
    }
  }
});
</script>
