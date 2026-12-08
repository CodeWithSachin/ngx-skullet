import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { type RevealMode, SkContent, SkeletonComponent } from "@ngx-skullet/angular";

interface Post {
  title: string;
  excerpt: string;
  author: string;
}

const SAMPLE: Post[] = [
  {
    title: "A sample headline of usual length",
    excerpt:
      "Sample excerpt that runs to roughly two lines of text so the skeleton has the right shape before data exists.",
    author: "Sample Author",
  },
  {
    title: "Another placeholder headline",
    excerpt: "A second sample excerpt, a little shorter than the first one.",
    author: "Sample Author",
  },
  {
    title: "Third sample headline, slightly longer than the others",
    excerpt:
      "Sample excerpt that runs to roughly two lines of text so the skeleton has the right shape before data exists.",
    author: "Sample Author",
  },
];

const POSTS: Post[] = [
  {
    title: "Skeletons that match the content",
    excerpt:
      "Every bar is measured from the rendered markup, line by line, so the page does not jump when the real thing arrives.",
    author: "Ada Lovelace",
  },
  {
    title: "One template, two states",
    excerpt:
      "The same template renders the sample and the data. There is no second, hand-drawn placeholder to keep in sync.",
    author: "Grace Hopper",
  },
  {
    title: "Server rendering without the blank frame",
    excerpt:
      "A small inline script paints the skeleton before Angular starts, and hydration adopts it instead of replacing it.",
    author: "Katherine Johnson",
  },
];

interface DebugHandle {
  stop(): void;
}

/** Live demo: reload it, pick how it reveals, and overlay the measured bars on the content. */
@Component({
  selector: "app-playground",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SkeletonComponent, SkContent],
  template: `
    <div class="controls" role="group" aria-label="Demo controls">
      <button type="button" class="primary" (click)="load()">Reload</button>
      <label>
        Reveal
        <select #mode (change)="reveal.set(asMode(mode.value))">
          @for (option of modes; track option) {
            <option [value]="option" [selected]="option === reveal()">{{ option }}</option>
          }
        </select>
      </label>
      <label class="check">
        <input type="checkbox" [checked]="outlines()" (change)="toggleOutlines()" />
        Show measured bars
      </label>
      <span class="status" aria-live="polite">{{ posts() ? "Loaded" : "Loading…" }}</span>
    </div>

    <sk-skeleton
      [data]="posts()"
      [sample]="sample"
      [revealMode]="reveal()"
      key="playground"
      label="Loading posts"
    >
      <ng-template [skContent]="posts()" let-posts>
        <ul class="posts">
          @for (post of posts; track $index) {
            <li>
              <div class="thumb"></div>
              <div>
                <h4>{{ post.title }}</h4>
                <p>{{ post.excerpt }}</p>
                <small>{{ post.author }}</small>
              </div>
            </li>
          }
        </ul>
      </ng-template>
    </sk-skeleton>
  `,
  styles: `
    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 16px;
      margin-bottom: 16px;
      font-size: 14px;
    }
    label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    select,
    button {
      font: inherit;
    }
    select {
      padding: 4px 8px;
      border-radius: 6px;
      border: 1px solid var(--line);
      background: var(--bg);
      color: inherit;
    }
    .status {
      margin-left: auto;
      color: var(--muted);
    }
    .posts {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 16px;
    }
    li {
      display: flex;
      gap: 14px;
    }
    .thumb {
      flex: none;
      width: 72px;
      height: 72px;
      border-radius: 10px;
      background: linear-gradient(135deg, #818cf8, #f472b6);
    }
    h4 {
      margin: 0 0 4px;
      font-size: 16px;
    }
    p {
      margin: 0 0 4px;
      color: var(--muted);
    }
    small {
      color: var(--muted);
    }
  `,
})
export class Playground {
  protected readonly modes: RevealMode[] = ["smart", "together", "sequence", "sweep"];
  protected readonly sample = SAMPLE;
  protected readonly posts = signal<Post[] | null>(POSTS);
  protected readonly reveal = signal<RevealMode>("smart");
  protected readonly outlines = signal(false);

  private timer: ReturnType<typeof setTimeout> | undefined;
  private debug: DebugHandle | null = null;

  protected asMode(value: string): RevealMode {
    return this.modes.find((mode) => mode === value) ?? "smart";
  }

  protected load(): void {
    clearTimeout(this.timer);
    this.posts.set(null);
    // Longer while the overlay is on, so there is time to look at it.
    this.timer = setTimeout(() => this.posts.set(POSTS), this.outlines() ? 6000 : 1500);
  }

  protected async toggleOutlines(): Promise<void> {
    const on = !this.outlines();
    this.outlines.set(on);
    if (on) {
      // Loaded on demand: the debug entry is never part of the main bundle.
      const { debugSkeletons } = await import("@ngx-skullet/angular/debug");
      if (!this.outlines()) return;
      this.debug = debugSkeletons();
      this.load();
    } else {
      this.debug?.stop();
      this.debug = null;
    }
  }
}
