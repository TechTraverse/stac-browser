// Routes of the self-service PROTOTYPE (see nccf/selfservice/README.md).
// Registered from src/router/index.js, ahead of the catch-all browse route.
export const selfServicePathSegment = 'self-service';

export default function getSelfServiceRoutes() {
  return [
    {
      path: '/self-service',
      component: () => import('./SelfService.vue'),
      children: [
        { path: '', redirect: '/self-service/products' },
        { path: 'products', name: 'selfServiceProducts', component: () => import('./Products.vue') },
        { path: 'products/new', name: 'selfServiceProductNew', component: () => import('./ProductEdit.vue') },
        { path: 'products/:id', name: 'selfServiceProductEdit', component: () => import('./ProductEdit.vue'), props: true },
        { path: 'providers', name: 'selfServiceProviders', component: () => import('./Registry.vue'), props: { kind: 'providers' } },
        { path: 'platforms', name: 'selfServicePlatforms', component: () => import('./Registry.vue'), props: { kind: 'platforms' } },
        { path: 'instruments', name: 'selfServiceInstruments', component: () => import('./Registry.vue'), props: { kind: 'instruments' } }
      ]
    }
  ];
}
