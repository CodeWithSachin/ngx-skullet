/** Code shown in the docs. Kept as plain strings so the templates stay readable. */
export const SAMPLES = {
  install: `pnpm add @ngx-skullet/angular`,

  component: `import { Component, signal } from '@angular/core';
import { SkContent, SkeletonComponent } from '@ngx-skullet/angular';

@Component({
  selector: 'app-profile',
  imports: [SkeletonComponent, SkContent],
  template: \`
    <sk-skeleton [data]="user()" [sample]="sample" label="Loading profile">
      <ng-template [skContent]="user()" let-user>
        <h2>{{ user.name }}</h2>
        <p>{{ user.bio }}</p>
      </ng-template>
    </sk-skeleton>
  \`,
})
export class Profile {
  readonly user = signal<User | null>(null);
  // Stand-in data with realistic lengths. It is measured, never shown.
  readonly sample: User = { name: 'Sample Person', bio: 'About two lines of text…' };
}`,

  structural: `<p *skSkeleton="user(); sample: sample; let user">
  {{ user.name }} joined in {{ user.year }}.
</p>`,

  reveal: `<section [skReveal]="loading()" skRevealLabel="Loading notes">
  <h3>Release notes</h3>
  <p>Markup that is already on the page is measured as it is.</p>
</section>`,

  states: `<sk-skeleton [resource]="orders" [sample]="sampleOrders" key="orders">
  <ng-template [skContent]="orders.value()" let-orders>
    @for (order of orders; track order.id) {
      <app-order-row [order]="order" />
    }
  </ng-template>
  <ng-template skEmpty>No orders yet.</ng-template>
  <ng-template skError let-error>Could not load orders: {{ error }}</ng-template>
</sk-skeleton>`,

  config: `import { provideSkullet } from '@ngx-skullet/angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideSkullet({
      mode: 'auto',          // 'light' (default) | 'dark' | 'auto'
      animation: 'shimmer',  // 'shimmer' (default) | 'pulse' | 'none'
      reveal: 'smart',       // 'smart' (default) | 'together' | 'sequence' | 'sweep'
      theme: { base: 'var(--surface-2)', radius: '6px' },
    }),
  ],
};`,

  theme: `.card {
  --sk-base: #c7d2fe;       /* bar colour */
  --sk-highlight: #e0e7ff;  /* shimmer band */
  --sk-radius: 999px;       /* corners of text bars */
  --sk-speed: 1.2s;         /* shimmer cycle */
}`,

  ssr: `// app.config.server.ts
import { provideSkulletSsr } from '@ngx-skullet/angular/ssr';

const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering(withRoutes(serverRoutes)), provideSkulletSsr()],
};`,

  element: `<script src="https://unpkg.com/@ngx-skullet/element"></script>

<skullet-reveal loading label="Loading profile">
  <h2>Sample Person</h2>
  <p>About two lines of text…</p>
</skullet-reveal>

<script>
  const el = document.querySelector('skullet-reveal');
  el.addEventListener('revealed', () => console.log('shown'));
  // Replace the content, then:
  el.loading = false;
</script>`,

  debug: `if (isDevMode()) {
  const { debugSkeletons } = await import('@ngx-skullet/angular/debug');
  const debug = debugSkeletons(); // bars outlined over the visible content
  // later: debug.stop();
}`,

  ignore: `<img data-sk-ignore src="decoration.svg" alt="" />   <!-- left out of the skeleton -->
<div data-sk-block class="chart"></div>             <!-- drawn as one solid block -->`,
} as const;
