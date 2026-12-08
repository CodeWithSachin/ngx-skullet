import { afterNextRender, ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SkContent, SkeletonComponent, SkeletonDirective } from '@ngx-skullet/angular';

interface User {
  name: string;
  role: string;
  bio: string;
}

const SAMPLE: User = {
  name: 'Sample Person',
  role: 'Placeholder role',
  bio: 'Sample text that is about as long as a real biography, so the skeleton has the right number of lines before any data exists.',
};

const REAL: User = {
  name: 'Ada Lovelace',
  role: 'Mathematician',
  bio: 'Wrote the first published algorithm intended for a machine, and saw that such machines could do far more than calculate.',
};

interface BootRecord {
  layer: Element;
  root: ShadowRoot | null;
  bars: Element[];
}

/**
 * SSR + hydration check for @ngx-skullet/angular on Angular 22 (zoneless).
 * The server renders both skeletons in their loading state and
 * provideSkulletSsr() inlines the boot script, which paints them before
 * Angular starts. Data arrives 2.5s after hydration.
 */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SkeletonComponent, SkContent, SkeletonDirective],
  template: `
    <main>
      <h1>ngx-skullet on Angular 22 SSR</h1>

      <sk-skeleton
        [data]="user()"
        [sample]="sample"
        key="profile"
        label="Loading profile"
        (revealed)="note('component form revealed')"
      >
        <ng-template [skContent]="user()" let-u>
          <article class="card">
            <img class="avatar" [src]="avatar" width="56" height="56" alt="" />
            <div>
              <h2>{{ u.name }}</h2>
              <p class="role">{{ u.role }}</p>
              <p>{{ u.bio }}</p>
              <button type="button" (click)="clicks.set(clicks() + 1)">
                Follow ({{ clicks() }})
              </button>
            </div>
          </article>
        </ng-template>
      </sk-skeleton>

      <p class="line" *skSkeleton="user(); sample: sample; label: 'Loading summary'; let u">
        {{ u.name }} is a {{ u.role.toLowerCase() }}.
      </p>

      <pre id="report">{{ report() }}</pre>
    </main>
  `,
  styles: `
    main {
      font:
        16px/1.5 system-ui,
        sans-serif;
      max-width: 480px;
      margin: 32px auto;
      padding: 0 16px;
    }
    .card {
      display: flex;
      gap: 16px;
      padding: 16px;
      border: 1px solid #ddd;
      border-radius: 12px;
    }
    .avatar {
      border-radius: 50%;
      flex: none;
      background: #c9d4ff;
    }
    h2 {
      margin: 0;
      font-size: 20px;
    }
    p {
      margin: 4px 0 12px;
    }
    .role {
      color: #666;
      margin: 0 0 4px;
    }
    .line {
      margin: 16px 0 0;
    }
    pre {
      margin-top: 24px;
      font-size: 13px;
      white-space: pre-wrap;
    }
  `,
})
export class App {
  protected readonly user = signal<User | null>(null);
  protected readonly clicks = signal(0);
  protected readonly report = signal('server render');
  protected readonly sample = SAMPLE;
  protected readonly avatar =
    'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

  constructor() {
    if (typeof document === 'undefined') return;
    // This constructor runs before Angular hydrates anything, so what it sees
    // was painted by the boot script alone.
    const boot: BootRecord[] = [...document.querySelectorAll('[data-sk-layer]')].map((layer) => ({
      layer,
      root: layer.shadowRoot,
      bars: [...(layer.shadowRoot?.querySelectorAll('.b') ?? [])],
    }));
    const violations: string[] = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      violations.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
    let shift = 0;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          shift += (entry as unknown as { value: number }).value;
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {
      shift = NaN; // not supported in this browser
    }

    const facts = () => {
      const layers = [...document.querySelectorAll('[data-sk-layer]')];
      return {
        bootPaintedBeforeAngular: boot.map((b) => b.bars.length),
        layerElementsSurvived: boot.every((b, i) => b.layer === layers[i]),
        shadowRootsSurvived: boot.every((b) => b.root !== null && b.root === b.layer.shadowRoot),
        bootBarsStillAttached: boot.map((b) => b.bars.filter((bar) => bar.isConnected).length),
        barsNow: layers.map((l) => l.shadowRoot?.querySelectorAll('.b').length ?? 0),
        stylesheetsPerLayer: layers.map((l) => l.shadowRoot?.adoptedStyleSheets.length),
        cumulativeLayoutShift: shift,
        cspViolations: violations,
      };
    };

    afterNextRender(() => {
      setTimeout(() => this.report.set(`after hydration\n${JSON.stringify(facts(), null, 2)}`), 0);
      setTimeout(() => this.user.set(REAL), 2500);
      setTimeout(
        () => this.report.update((r) => `${r}\nat the end\n${JSON.stringify(facts(), null, 2)}`),
        4000,
      );
    });
  }

  protected note(line: string): void {
    this.report.update((r) => `${r}\n${line}`);
  }
}
