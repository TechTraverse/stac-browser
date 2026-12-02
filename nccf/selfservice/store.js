// Self-service PROTOTYPE store.
//
// Everything here is mocked: nothing is sent to a STAC API. The registries
// (providers, platforms, instruments) and the products live in this browser's
// localStorage so a demo survives a page reload. "Reset demo data" in the UI
// restores the seed below.
import { reactive, watch } from 'vue';
import seedVocab from './data/seed-vocab.json';

const STORAGE_KEY = 'nccf-selfservice-prototype-v1';

export const PROVIDER_ROLES = [
  { value: 'producer', label: 'Producer', help: 'Captured or created the data' },
  { value: 'processor', label: 'Processor', help: 'Processed the data into this product' },
  { value: 'licensor', label: 'Licensor', help: 'Owns or licenses the data' },
  { value: 'host', label: 'Host', help: 'Stores and serves the data' }
];

export const LICENSES = [
  { value: 'CC0-1.0', label: 'CC0 1.0 – Public domain dedication' },
  { value: 'CC-BY-4.0', label: 'CC BY 4.0 – Attribution' },
  { value: 'other', label: 'Other (described in the product documentation)' }
];

export const BBOX_PRESETS = [
  { label: 'Global', bbox: [-180, -90, 180, 90] },
  { label: 'CONUS', bbox: [-125, 24, -66, 50] },
  { label: 'Alaska', bbox: [-180, 51, -129, 72] },
  { label: 'Hawaii', bbox: [-161, 18, -154, 23] },
  { label: 'GOES-East full disk', bbox: [-156, -81, 6, 81] }
];

export const KINDS = {
  providers: { singular: 'provider', plural: 'providers', label: 'Provider', labelPlural: 'Providers' },
  platforms: { singular: 'platform', plural: 'platforms', label: 'Platform', labelPlural: 'Platforms' },
  instruments: { singular: 'instrument', plural: 'instruments', label: 'Instrument', labelPlural: 'Instruments' }
};

export function newId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function vocabEntry(concept, extra = {}) {
  return {
    id: concept.uuid,
    name: concept.name,
    longName: concept.longName,
    description: '',
    category: concept.category,
    source: 'gcmd',
    gcmdUuid: concept.uuid,
    ...extra
  };
}

function seed() {
  const platforms = seedVocab.platforms.map(c => vocabEntry(c));
  const platformId = name => platforms.find(p => p.name === name)?.id;
  const flownOn = {
    VIIRS: ['NOAA-20', 'NOAA-21', 'Suomi-NPP'],
    ATMS: ['NOAA-20', 'NOAA-21', 'Suomi-NPP'],
    CrIS: ['NOAA-20', 'NOAA-21', 'Suomi-NPP'],
    OMPS: ['NOAA-20', 'NOAA-21', 'Suomi-NPP'],
    ABI: ['GOES-16', 'GOES-18', 'GOES-19'],
    GLM: ['GOES-16', 'GOES-18', 'GOES-19'],
    AVHRR: ['METOP-B', 'METOP-C']
  };
  const instruments = seedVocab.instruments.map(c => vocabEntry(c, {
    platformIds: (flownOn[c.name] || []).map(platformId).filter(Boolean)
  }));
  const instrumentId = name => instruments.find(i => i.name === name)?.id;

  const providers = [
    {
      id: 'prov-nesdis',
      name: 'NOAA NESDIS',
      description: 'National Environmental Satellite, Data, and Information Service.',
      url: 'https://www.nesdis.noaa.gov/',
      roles: ['producer', 'licensor'],
      contactName: 'NESDIS Product Support (sample)',
      contactEmail: 'product.support@example.gov'
    },
    {
      id: 'prov-nccf',
      name: 'NOAA NCCF',
      description: 'NESDIS Common Cloud Framework: processes and hosts NESDIS products in the cloud.',
      url: 'https://www.nesdis.noaa.gov/',
      roles: ['processor', 'host'],
      contactName: 'NCCF Data Management (sample)',
      contactEmail: 'nccf.data@example.gov'
    }
  ];

  const now = new Date().toISOString();
  const products = [
    {
      id: newId(),
      collectionId: 'viirs-active-fires-sample',
      title: 'VIIRS Active Fires (sample)',
      description: 'Sample product for the self-service prototype: fire detections from the VIIRS instrument on the JPSS satellites.',
      keywords: ['fire', 'hazards', 'JPSS'],
      license: 'CC0-1.0',
      providers: [
        { providerId: 'prov-nesdis', roles: ['producer', 'licensor'] },
        { providerId: 'prov-nccf', roles: ['processor', 'host'] }
      ],
      platformIds: ['NOAA-20', 'NOAA-21'].map(platformId),
      instrumentIds: [instrumentId('VIIRS')],
      bbox: [-180, -90, 180, 90],
      start: '2023-02-10',
      end: '',
      status: 'published',
      updated: now
    },
    {
      id: newId(),
      collectionId: 'abi-cloud-moisture-imagery-sample',
      title: 'ABI Cloud and Moisture Imagery (sample)',
      description: 'Sample product for the self-service prototype: imagery from the Advanced Baseline Imager on GOES-East.',
      keywords: ['imagery', 'clouds', 'GOES'],
      license: 'CC0-1.0',
      providers: [
        { providerId: 'prov-nesdis', roles: ['producer', 'licensor'] }
      ],
      platformIds: [platformId('GOES-19')],
      instrumentIds: [instrumentId('ABI')],
      bbox: [-156, -81, 6, 81],
      start: '2025-04-07',
      end: '',
      status: 'draft',
      updated: now
    }
  ];

  return { providers, platforms, instruments, products };
}

function load() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.products) && Array.isArray(data.providers)) {
        return data;
      }
    }
  }
  catch (error) {
    console.warn('Self-service prototype: could not read saved demo data', error);
  }
  return seed();
}

export const state = reactive(load());

// Not persisted: the confirmation message shown at the top of the pages
export const ui = reactive({ flash: null });

watch(state, value => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  }
  catch (error) {
    console.warn('Self-service prototype: could not save demo data', error);
  }
}, { deep: true });

export function resetDemoData() {
  Object.assign(state, seed());
}

// ── Lookups ────────────────────────────────────────────────────────────────

export function byId(kind, id) {
  return state[kind].find(entry => entry.id === id) || null;
}

export function sorted(kind) {
  return [...state[kind]].sort((a, b) => (a.name || a.title).localeCompare(b.name || b.title, undefined, { sensitivity: 'base' }));
}

// Products that reference a registry entry
export function usedBy(kind, id) {
  return state.products.filter(product => {
    if (kind === 'providers') {
      return product.providers.some(p => p.providerId === id);
    }
    if (kind === 'platforms') {
      return product.platformIds.includes(id);
    }
    return product.instrumentIds.includes(id);
  });
}

export function nameTaken(kind, name, exceptId = null) {
  const wanted = String(name || '').trim().toLowerCase();
  return state[kind].some(entry => entry.id !== exceptId && entry.name.trim().toLowerCase() === wanted);
}

// ── Mutations (all local, see header) ──────────────────────────────────────

export function saveEntry(kind, entry) {
  const index = state[kind].findIndex(e => e.id === entry.id);
  if (index >= 0) {
    state[kind].splice(index, 1, { ...entry });
  }
  else {
    state[kind].push({ ...entry, id: entry.id || newId() });
  }
  return state[kind].find(e => e.id === entry.id) || state[kind][state[kind].length - 1];
}

export function removeEntry(kind, id) {
  const index = state[kind].findIndex(e => e.id === id);
  if (index >= 0) {
    state[kind].splice(index, 1);
  }
  if (kind === 'platforms') {
    state.instruments.forEach(instrument => {
      instrument.platformIds = (instrument.platformIds || []).filter(p => p !== id);
    });
  }
}

export function addFromGcmd(kind, concept) {
  const existing = state[kind].find(e => e.gcmdUuid === concept.uuid || e.name.toLowerCase() === concept.name.toLowerCase());
  if (existing) {
    return existing;
  }
  return saveEntry(kind, vocabEntry(concept, kind === 'instruments' ? { platformIds: [] } : {}));
}

export function emptyProduct() {
  return {
    id: null,
    collectionId: '',
    title: '',
    description: '',
    keywords: [],
    license: 'CC0-1.0',
    providers: [],
    platformIds: [],
    instrumentIds: [],
    bbox: [-180, -90, 180, 90],
    start: '',
    end: '',
    status: 'draft',
    updated: null
  };
}

export function saveProduct(product, status) {
  const record = JSON.parse(JSON.stringify(product));
  record.status = status;
  record.updated = new Date().toISOString();
  if (!record.id) {
    record.id = newId();
    state.products.push(record);
  }
  else {
    const index = state.products.findIndex(p => p.id === record.id);
    state.products.splice(index, 1, record);
  }
  return record;
}

export function removeProduct(id) {
  const index = state.products.findIndex(p => p.id === id);
  if (index >= 0) {
    state.products.splice(index, 1);
  }
}

// ── STAC ───────────────────────────────────────────────────────────────────

function toDatetime(date, endOfDay = false) {
  return date ? `${date}T${endOfDay ? '23:59:59' : '00:00:00'}Z` : null;
}

// The STAC Collection a product would be saved as.
// Registry entries are embedded by name, as STAC requires; the registry ids
// travel along in "nccf:registry" so a later rename can find every product.
export function toStacCollection(product) {
  const providers = product.providers
    .map(ref => ({ ref, provider: byId('providers', ref.providerId) }))
    .filter(({ provider }) => provider);
  const platforms = product.platformIds.map(id => byId('platforms', id)).filter(Boolean);
  const instruments = product.instrumentIds.map(id => byId('instruments', id)).filter(Boolean);

  const collection = {
    type: 'Collection',
    stac_version: '1.1.0',
    stac_extensions: [],
    id: product.collectionId || slugify(product.title) || 'untitled-product',
    title: product.title,
    description: product.description,
    keywords: product.keywords,
    license: product.license,
    providers: providers.map(({ ref, provider }) => {
      const out = { name: provider.name };
      if (provider.description) {
        out.description = provider.description;
      }
      out.roles = ref.roles;
      if (provider.url) {
        out.url = provider.url;
      }
      return out;
    }),
    extent: {
      spatial: { bbox: [product.bbox.map(Number)] },
      temporal: { interval: [[toDatetime(product.start), toDatetime(product.end, true)]] }
    },
    summaries: {},
    links: []
  };

  const contacts = providers
    .filter(({ provider }) => provider.contactName || provider.contactEmail)
    .map(({ provider }) => {
      const contact = { name: provider.contactName || provider.name, organization: provider.name };
      if (provider.contactEmail) {
        contact.emails = [{ value: provider.contactEmail }];
      }
      return contact;
    });
  if (contacts.length > 0) {
    collection.contacts = contacts;
    collection.stac_extensions.push('https://stac-extensions.github.io/contacts/v0.1.1/schema.json');
  }

  if (platforms.length > 0) {
    collection.summaries.platform = platforms.map(p => p.name);
  }
  if (instruments.length > 0) {
    collection.summaries.instruments = instruments.map(i => i.name);
  }

  collection['nccf:registry'] = {
    providers: providers.map(({ provider }) => provider.id),
    platforms: platforms.map(p => p.id),
    instruments: instruments.map(i => i.id)
  };

  if (collection.keywords.length === 0) {
    delete collection.keywords;
  }
  if (collection.stac_extensions.length === 0) {
    delete collection.stac_extensions;
  }
  return collection;
}

// What still has to be filled in before a product can be published
export function productIssues(product) {
  const issues = [];
  if (!product.title.trim()) {
    issues.push({ field: 'title', text: 'Give the product a title' });
  }
  if (!product.collectionId.trim()) {
    issues.push({ field: 'collectionId', text: 'Give the product an identifier' });
  }
  else if (!/^[a-z0-9][a-z0-9._-]*$/i.test(product.collectionId)) {
    issues.push({ field: 'collectionId', text: 'Identifier: letters, numbers, dashes, dots and underscores only' });
  }
  else if (state.products.some(p => p.id !== product.id && p.collectionId === product.collectionId)) {
    issues.push({ field: 'collectionId', text: 'Another product already uses this identifier' });
  }
  if (!product.description.trim()) {
    issues.push({ field: 'description', text: 'Describe the product' });
  }
  if (product.providers.length === 0) {
    issues.push({ field: 'providers', text: 'Choose at least one provider' });
  }
  else if (product.providers.some(p => p.roles.length === 0)) {
    issues.push({ field: 'providers', text: 'Give every provider at least one role' });
  }
  if (product.platformIds.length === 0) {
    issues.push({ field: 'platforms', text: 'Choose at least one platform' });
  }
  if (product.instrumentIds.length === 0) {
    issues.push({ field: 'instruments', text: 'Choose at least one instrument' });
  }
  const [w, s, e, n] = product.bbox.map(Number);
  if ([w, s, e, n].some(v => !Number.isFinite(v)) || s >= n || s < -90 || n > 90 || w < -180 || e > 180) {
    issues.push({ field: 'bbox', text: 'Check the bounding box' });
  }
  if (!product.start) {
    issues.push({ field: 'start', text: 'Set the start of the time range' });
  }
  else if (product.end && product.end < product.start) {
    issues.push({ field: 'start', text: 'The time range ends before it starts' });
  }
  return issues;
}
