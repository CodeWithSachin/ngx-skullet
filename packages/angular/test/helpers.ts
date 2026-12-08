import {
  Component,
  provideExperimentalZonelessChangeDetection,
  type Provider,
  type Type,
} from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { provideSkullet, type SkulletConfig } from "@ngx-skullet/angular";

/**
 * Define a host component without decorator syntax, so tests need no
 * TypeScript decorator transform. Angular compiles it at runtime (JIT).
 */
export function host<C extends object>(
  template: string,
  imports: unknown[],
  cls: new () => C,
  providers: Provider[] = [],
): Type<C> {
  return Component({ template, imports: imports as Type<unknown>[], providers })(cls) as Type<C>;
}

/** Fast fades keep tests quick while still running the real reveal path. */
export const FAST: SkulletConfig = { reveal: { order: "together", duration: 20 } };

export async function render<C>(
  type: Type<C>,
  config: SkulletConfig = FAST,
): Promise<ComponentFixture<C>> {
  TestBed.configureTestingModule({
    providers: [provideExperimentalZonelessChangeDetection(), provideSkullet(config)],
  });
  const fixture = TestBed.createComponent(type);
  const el = fixture.nativeElement as HTMLElement;
  el.style.cssText = "display:block;width:320px;font:16px/1.5 Arial,Helvetica,sans-serif";
  document.body.append(el);
  await settle(fixture);
  return fixture;
}

/** Let change detection, afterNextRender and a couple of frames run. */
export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await fixture.whenStable();
  await frames(2);
  await fixture.whenStable();
}

export const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- > 0 ? requestAnimationFrame(step) : resolve());
    step();
  });

/** Wait until `check` is true, or fail after a second. */
export async function until(check: () => boolean, what = "condition"): Promise<void> {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > 1500) throw new Error(`timed out waiting for ${what}`);
    await frames(1);
  }
}

export const bars = (root: Element) =>
  root.querySelector("[data-sk-layer]")?.shadowRoot?.querySelectorAll(".b").length ?? 0;

export const LOREM =
  "Skeletons should take exactly the space of the content they stand in for, so nothing moves when the real thing arrives.";
