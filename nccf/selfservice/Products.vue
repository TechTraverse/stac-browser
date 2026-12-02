<template>
  <section class="ss-products">
    <div class="ss-pagehead">
      <div>
        <h2>Products</h2>
        <p>
          Each product is published to the catalog as a STAC Collection. Providers, platforms and instruments
          are chosen from the managed lists, so they are spelled the same way everywhere.
        </p>
      </div>
      <div class="ss-pagehead-actions">
        <router-link to="/self-service/products/new" class="btn btn-primary">
          <b-icon-plus-lg aria-hidden="true" /> New product
        </router-link>
      </div>
    </div>

    <div v-if="products.length === 0" class="ss-empty">
      <p>No products yet.</p>
      <router-link to="/self-service/products/new" class="btn btn-primary">Create the first product</router-link>
    </div>

    <ul v-else class="ss-product-list">
      <li v-for="product in products" :key="product.id" class="ss-product">
        <div class="ss-product-main">
          <div class="ss-product-title">
            <router-link :to="`/self-service/products/${product.id}`">{{ product.title || 'Untitled product' }}</router-link>
            <span class="badge" :class="product.status === 'published' ? 'text-bg-success' : 'text-bg-secondary'">
              {{ product.status === 'published' ? 'Published' : 'Draft' }}
            </span>
          </div>
          <div class="ss-mono ss-muted">{{ product.collectionId }}</div>
          <p class="ss-product-desc">{{ product.description }}</p>
          <dl class="ss-product-facts">
            <div>
              <dt>Providers</dt>
              <dd>
                <span v-for="name in names('providers', product.providers.map(p => p.providerId))" :key="name" class="ss-chip ss-chip-plain">{{ name }}</span>
              </dd>
            </div>
            <div>
              <dt>Platforms</dt>
              <dd>
                <span v-for="name in names('platforms', product.platformIds)" :key="name" class="ss-chip">{{ name }}</span>
              </dd>
            </div>
            <div>
              <dt>Instruments</dt>
              <dd>
                <span v-for="name in names('instruments', product.instrumentIds)" :key="name" class="ss-chip">{{ name }}</span>
              </dd>
            </div>
          </dl>
        </div>
        <div class="ss-product-side">
          <div class="small ss-muted">Updated {{ formatDate(product.updated) }}</div>
          <router-link :to="`/self-service/products/${product.id}`" class="btn btn-sm btn-outline-primary">
            <b-icon-pencil aria-hidden="true" /> Edit
          </router-link>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="showJson = product">
            <b-icon-braces aria-hidden="true" /> View STAC
          </button>
          <button type="button" class="btn btn-sm btn-outline-danger" @click="toRemove = product">
            <b-icon-trash aria-hidden="true" /> Delete
          </button>
        </div>
      </li>
    </ul>

    <b-modal :model-value="Boolean(showJson)" size="lg" :title="showJson ? `STAC Collection: ${showJson.title}` : ''" @update:model-value="showJson = null">
      <p class="small text-body-secondary">This is the STAC Collection that would be sent to the catalog API.</p>
      <pre v-if="showJson" class="ss-json">{{ json(showJson) }}</pre>
      <template #footer>
        <button type="button" class="btn btn-primary" @click="showJson = null">Close</button>
      </template>
    </b-modal>

    <b-modal :model-value="Boolean(toRemove)" title="Delete product?" @update:model-value="toRemove = null">
      <p v-if="toRemove" class="mb-0"><strong>{{ toRemove.title }}</strong> will be removed from the catalog.</p>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="toRemove = null">Cancel</button>
        <button type="button" class="btn btn-danger" @click="confirmRemove">Delete</button>
      </template>
    </b-modal>
  </section>
</template>

<script>
import { defineComponent, defineAsyncComponent } from 'vue';
import { state, ui, byId, removeProduct, toStacCollection } from './store.js';

export default defineComponent({
  name: 'Products',
  components: {
    BModal: defineAsyncComponent(() => import('bootstrap-vue-next').then(m => m.BModal))
  },
  data() {
    return {
      state,
      showJson: null,
      toRemove: null
    };
  },
  computed: {
    products() {
      return [...this.state.products].sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
    }
  },
  methods: {
    names(kind, ids) {
      return ids.map(id => byId(kind, id)?.name).filter(Boolean);
    },
    formatDate(iso) {
      return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
    },
    json(product) {
      return JSON.stringify(toStacCollection(product), null, 2);
    },
    confirmRemove() {
      const product = this.toRemove;
      this.toRemove = null;
      removeProduct(product.id);
      ui.flash = `Product “${product.title}” deleted.`;
    }
  }
});
</script>

<style lang="scss" scoped>
.ss-products {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.ss-product-list {
  display: flex;
  flex-direction: column;
  gap: .75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ss-product {
  display: flex;
  gap: 1.5rem;
  padding: 1rem 1.25rem;
  border: 1px solid var(--bs-border-color);
  border-radius: .4rem;
  background: var(--bs-body-bg);

  &:hover {
    border-color: var(--bs-primary-border-subtle);
    box-shadow: 0 1px 4px rgba(0, 0, 0, .08);
  }
}

.ss-product-main {
  flex: 1;
  min-width: 0;
}

.ss-product-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .6rem;

  a {
    font-family: var(--nccf-font-nav, inherit);
    font-size: 1.25rem;
    font-weight: 700;
    text-decoration: none;
  }
}

.ss-product-desc {
  margin: .4rem 0 .6rem;
}

.ss-product-facts {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem 2rem;
  margin: 0;

  dt {
    font-size: .72rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: .03em;
    color: var(--bs-secondary-color);
  }

  dd {
    display: flex;
    flex-wrap: wrap;
    gap: .25rem;
    margin: .15rem 0 0;
  }
}

.ss-product-side {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: .4rem;
  min-width: 9rem;
  text-align: right;
}

@media (max-width: 767.98px) {
  .ss-product {
    flex-direction: column;
    gap: .75rem;
  }

  .ss-product-side {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    text-align: left;
  }
}
</style>
