import { afterNextRender, ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
  RevealDirective,
  SkContent,
  SkeletonComponent,
  SkeletonDirective,
} from "@ngx-skullet/angular";
import { Playground } from "./playground";
import { SAMPLES } from "./samples";

interface User {
  name: string;
  role: string;
  bio: string;
}

const SAMPLE_USER: User = {
  name: "Sample Person",
  role: "Placeholder role",
  bio: "Sample text that is about as long as a real biography, so the skeleton has the right number of lines before any data exists.",
};

const USER: User = {
  name: "Ada Lovelace",
  role: "Mathematician",
  bio: "Wrote the first published algorithm intended for a machine, and saw that such machines could do far more than calculate.",
};

@Component({
  selector: "app-root",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SkeletonComponent, SkContent, SkeletonDirective, RevealDirective, Playground],
  templateUrl: "./app.html",
})
export class App {
  protected readonly code = SAMPLES;
  protected readonly pkg = {
    angular: "@ngx-skullet/angular",
    element: "@ngx-skullet/element",
    core: "@ngx-skullet/core",
  };
  protected readonly repo = "https://github.com/CodeWithSachin/ngx-skullet";

  protected readonly sampleUser = SAMPLE_USER;
  protected readonly user = signal<User | null>(null);
  protected readonly themed = signal(false);

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // The page is prerendered with the hero in its loading state; data "arrives" in the browser.
    afterNextRender(() => this.replay());
  }

  protected replay(): void {
    clearTimeout(this.timer);
    this.user.set(null);
    this.timer = setTimeout(() => this.user.set(USER), 1800);
  }

  protected replayThemed(): void {
    this.themed.set(true);
    setTimeout(() => this.themed.set(false), 2200);
  }
}
