import { provideExperimentalZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  forgetShapes,
  RevealDirective,
  SkContent,
  SkeletonBoxComponent,
  SkeletonComponent,
  SkeletonDirective,
  SkEmpty,
  SkError,
  SkLoading,
} from "@ngx-skullet/angular";
import { afterEach, describe, expect, it } from "vitest";
import { bars, FAST, host, LOREM, render, settle, until } from "./helpers";

interface User {
  name: string;
  bio: string;
}
const SAMPLE: User = { name: "Sample Person", bio: LOREM };
const ADA: User = {
  name: "Ada Lovelace",
  bio: "Wrote the first published algorithm for a machine.",
};

afterEach(() => {
  TestBed.resetTestingModule();
  document.body.replaceChildren();
  forgetShapes();
});

const CARD = `<article><h3 style="margin:0">{{ u.name }}</h3><p style="margin:0">{{ u.bio }}</p></article>`;

describe("<sk-skeleton>", () => {
  class Profile {
    user = signal<User | null>(null);
    loading = signal<boolean | undefined>(undefined);
    error = signal<unknown>(undefined);
    list = signal<User[] | null>(null);
    reveals = signal(0);
    sample = SAMPLE;
  }
  const ProfileHost = host(
    `<sk-skeleton [data]="user()" [sample]="sample" [loading]="loading()" [error]="error()"
        key="profile" label="Loading profile" (revealed)="reveals.set(reveals() + 1)">
       <ng-template [skContent]="user()" let-u>${CARD}</ng-template>
       <ng-template skError let-e><p class="err">Failed: {{ e }}</p></ng-template>
     </sk-skeleton>
     <output>{{ reveals() }}</output>`,
    [SkeletonComponent, SkContent, SkError],
    Profile,
  );

  it("exposes its key and hides the ghost without an inline style, for the boot script and CSP", async () => {
    const Bare = host(
      `<sk-skeleton [data]="user()" [sample]="sample" key="profile">
         <ng-template [skContent]="user()" let-u>${CARD}</ng-template>
       </sk-skeleton>`,
      [SkeletonComponent, SkContent],
      class extends Profile {},
    );
    TestBed.configureTestingModule({ providers: [provideExperimentalZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(Bare);
    const el = fixture.nativeElement as HTMLElement;
    document.body.append(el);
    fixture.detectChanges();
    const content = el.querySelector<HTMLElement>("[data-sk-content]")!;
    expect(el.querySelector("sk-skeleton")!.getAttribute("data-sk-key")).toBe("profile");
    expect(content.hasAttribute("data-sk-ghost")).toBe(true);
    // The engine has hidden it inline by now; the server-rendered attribute alone must be enough.
    content.style.visibility = "";
    expect(getComputedStyle(content).visibility).toBe("hidden");
  });

  it("renders the sample hidden and paints its skeleton while there is no data", async () => {
    const fixture = await render(ProfileHost);
    const el = fixture.nativeElement as HTMLElement;
    const sk = el.querySelector("sk-skeleton")!;
    const content = el.querySelector<HTMLElement>("[data-sk-content]")!;
    expect(content.textContent).toContain("Sample Person");
    expect(getComputedStyle(content).visibility).toBe("hidden");
    expect(content.inert).toBe(true);
    expect(content.getAttribute("aria-hidden")).toBe("true");
    expect(bars(el)).toBeGreaterThan(2);
    expect(sk.getAttribute("aria-busy")).toBe("true");
    expect(sk.getAttribute("aria-label")).toBe("Loading profile");
    expect(getComputedStyle(sk).position).toBe("relative");
    expect(el.querySelector("[data-sk-layer]")!.childNodes).toHaveLength(0);
  });

  it("reveals the real data in the same element and emits revealed once", async () => {
    const fixture = await render(ProfileHost);
    const el = fixture.nativeElement as HTMLElement;
    const content = el.querySelector<HTMLElement>("[data-sk-content]")!;
    const heading = el.querySelector("h3")!;

    fixture.componentInstance.user.set(ADA);
    await until(() => fixture.componentInstance.reveals() === 1, "revealed");
    await settle(fixture);

    expect(el.querySelector("[data-sk-content]")).toBe(content);
    expect(el.querySelector("h3")).toBe(heading);
    expect(heading.textContent).toBe("Ada Lovelace");
    expect(getComputedStyle(content).visibility).toBe("visible");
    expect(content.inert).toBe(false);
    expect(content.hasAttribute("aria-hidden")).toBe(false);
    expect(content.hasAttribute("data-sk-ghost")).toBe(false);
    expect(bars(el)).toBe(0);
    const sk = el.querySelector("sk-skeleton")!;
    expect(sk.hasAttribute("aria-busy")).toBe(false);
    expect(sk.hasAttribute("aria-label")).toBe(false);
    // The handler ran inside Angular: the view shows the new count.
    expect(el.querySelector("output")!.textContent).toBe("1");

    // Later data changes update in place with no new reveal.
    fixture.componentInstance.user.set({ ...ADA, name: "Grace Hopper" });
    await settle(fixture);
    expect(heading.textContent).toBe("Grace Hopper");
    expect(fixture.componentInstance.reveals()).toBe(1);
  });

  it("goes back to a skeleton when loading is forced on, keeping the real content as the ghost", async () => {
    const fixture = await render(ProfileHost);
    const el = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.user.set(ADA);
    await until(() => fixture.componentInstance.reveals() === 1, "first reveal");

    fixture.componentInstance.loading.set(true);
    await settle(fixture);
    const content = el.querySelector<HTMLElement>("[data-sk-content]")!;
    expect(getComputedStyle(content).visibility).toBe("hidden");
    expect(content.textContent).toContain("Ada Lovelace");
    expect(bars(el)).toBeGreaterThan(1);

    fixture.componentInstance.loading.set(false);
    await until(() => fixture.componentInstance.reveals() === 2, "second reveal");
    expect(getComputedStyle(content).visibility).toBe("visible");
  });

  it("shows the error template, and recovers from it", async () => {
    const fixture = await render(ProfileHost);
    const el = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.error.set("offline");
    await settle(fixture);
    expect(el.querySelector(".err")!.textContent).toBe("Failed: offline");
    expect(el.querySelector("[data-sk-content]")).toBeNull();
    expect(el.querySelector("sk-skeleton")!.hasAttribute("aria-busy")).toBe(false);

    fixture.componentInstance.error.set(undefined);
    fixture.componentInstance.user.set(ADA);
    await settle(fixture);
    const content = el.querySelector<HTMLElement>("[data-sk-content]")!;
    expect(content.textContent).toContain("Ada Lovelace");
    expect(getComputedStyle(content).visibility).toBe("visible");
    expect(content.inert).toBe(false);
    expect(bars(el)).toBe(0);
  });

  it("remembers the shape under its key", async () => {
    const fixture = await render(ProfileHost);
    fixture.componentInstance.user.set(ADA);
    await until(() => fixture.componentInstance.reveals() === 1, "revealed");
    expect(localStorage.getItem("ngx-skullet:profile")).toContain('"v":1');
  });

  it("can be destroyed while loading or mid-reveal without errors", async () => {
    const fixture = await render(ProfileHost);
    fixture.componentInstance.user.set(ADA);
    await fixture.whenStable();
    fixture.destroy();
    // The engine let go: nothing painted, content no longer a ghost.
    expect(bars(document.body)).toBe(0);
    expect(document.querySelector<HTMLElement>("[data-sk-content]")?.inert ?? false).toBe(false);
    TestBed.resetTestingModule();
    const again = await render(ProfileHost);
    again.destroy();
  });

  it("renders straight into content when data is there from the start", async () => {
    class Ready {
      user = signal<User | null>(ADA);
      reveals = signal(0);
    }
    const ReadyHost = host(
      `<sk-skeleton [data]="user()" (revealed)="reveals.set(reveals() + 1)">
         <ng-template [skContent]="user()" let-u>${CARD}</ng-template>
       </sk-skeleton>`,
      [SkeletonComponent, SkContent],
      Ready,
    );
    const fixture = await render(ReadyHost);
    const el = fixture.nativeElement as HTMLElement;
    const content = el.querySelector<HTMLElement>("[data-sk-content]")!;
    expect(content.textContent).toContain("Ada Lovelace");
    expect(getComputedStyle(content).visibility).toBe("visible");
    expect(content.hasAttribute("data-sk-ghost")).toBe(false);
    expect(content.hasAttribute("inert")).toBe(false);
    expect(bars(el)).toBe(0);
    expect(fixture.componentInstance.reveals()).toBe(0);
  });

  it("shows the empty template for an empty list, and a custom loading template when given", async () => {
    class List {
      items = signal<string[] | null>(null);
    }
    const ListHost = host(
      `<sk-skeleton [data]="items()">
         <ng-template [skContent]="items()" let-items>
           <ul>@for (item of items; track item) {<li>{{ item }}</li>}</ul>
         </ng-template>
         <ng-template skLoading><sk-box width="120px" height="14px" radius="7px" /></ng-template>
         <ng-template skEmpty><p class="empty">Nothing yet</p></ng-template>
       </sk-skeleton>`,
      [SkeletonComponent, SkContent, SkLoading, SkEmpty, SkeletonBoxComponent],
      List,
    );
    const fixture = await render(ListHost);
    const el = fixture.nativeElement as HTMLElement;
    const box = el.querySelector<HTMLElement>("sk-box")!;
    expect(box.getBoundingClientRect().width).toBe(120);
    expect(box.getBoundingClientRect().height).toBe(14);
    expect(getComputedStyle(box).borderTopLeftRadius).toBe("7px");
    expect(el.querySelector("[data-sk-layer]")).toBeNull();

    fixture.componentInstance.items.set([]);
    await settle(fixture);
    expect(el.querySelector(".empty")!.textContent).toBe("Nothing yet");
    expect(el.querySelector("sk-box")).toBeNull();

    fixture.componentInstance.items.set(["one", "two"]);
    await settle(fixture);
    expect([...el.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["one", "two"]);
    expect(getComputedStyle(el.querySelector("[data-sk-content]")!).visibility).toBe("visible");
  });

  it("reads data, loading and error from a resource", async () => {
    class WithResource {
      state = signal<{ loading: boolean; error?: unknown; value?: User }>({ loading: true });
      resource = {
        isLoading: () => this.state().loading,
        error: () => this.state().error,
        value: () => {
          // Angular 20+ throws from value() in the error state.
          if (this.state().error) throw new Error("resource is in error state");
          return this.state().value;
        },
      };
      sample = SAMPLE;
      reveals = signal(0);
    }
    const ResourceHost = host(
      `<sk-skeleton [resource]="resource" [sample]="sample" (revealed)="reveals.set(reveals() + 1)">
         <ng-template skContent let-u>${CARD}</ng-template>
         <ng-template skError let-e><p class="err">{{ e }}</p></ng-template>
       </sk-skeleton>`,
      [SkeletonComponent, SkContent, SkError],
      WithResource,
    );
    const fixture = await render(ResourceHost);
    const el = fixture.nativeElement as HTMLElement;
    expect(bars(el)).toBeGreaterThan(1);

    fixture.componentInstance.state.set({ loading: false, value: ADA });
    await until(() => fixture.componentInstance.reveals() === 1, "revealed");
    expect(el.querySelector("h3")!.textContent).toBe("Ada Lovelace");

    fixture.componentInstance.state.set({ loading: false, error: "boom" });
    await settle(fixture);
    expect(el.querySelector(".err")!.textContent).toBe("boom");
  });

  it("applies configuration: theme, mode and animation", async () => {
    const fixture = await render(ProfileHost, {
      ...FAST,
      theme: { base: "rgb(10, 20, 30)", radius: "9px" },
      animation: "none",
      mode: "dark",
    });
    const el = fixture.nativeElement as HTMLElement;
    const layer = el.querySelector("[data-sk-layer]")!;
    const bar = layer.shadowRoot!.querySelector(".b")!;
    expect(getComputedStyle(bar).backgroundColor).toBe("rgb(10, 20, 30)");
    expect(getComputedStyle(bar).borderTopLeftRadius).toBe("9px");
    expect(layer.getAttribute("data-sk-mode")).toBe("dark");
    expect(layer.shadowRoot!.getAnimations()).toHaveLength(0);
  });
});

describe("*skSkeleton", () => {
  class Short {
    user = signal<User | null>(null);
    sample = SAMPLE;
  }
  const ShortHost = host(
    `<article *skSkeleton="user(); sample: sample; key: 'short'; label: 'Loading'; let u">
       <h3 style="margin:0">{{ u.name }}</h3><p style="margin:0">{{ u.bio }}</p>
     </article>`,
    [SkeletonDirective],
    Short,
  );

  it("wraps the element in a skeleton and reveals it when data arrives", async () => {
    const fixture = await render(ShortHost);
    const el = fixture.nativeElement as HTMLElement;
    const sk = el.querySelector("sk-skeleton")!;
    expect(sk.querySelector("article h3")!.textContent).toBe("Sample Person");
    expect(sk.getAttribute("aria-label")).toBe("Loading");
    expect(bars(el)).toBeGreaterThan(2);

    fixture.componentInstance.user.set(ADA);
    await until(() => bars(el) === 0 && !sk.hasAttribute("aria-busy"), "reveal");
    await until(() => !el.querySelector<HTMLElement>("[data-sk-content]")!.inert, "content shown");
    expect(sk.querySelector("article h3")!.textContent).toBe("Ada Lovelace");
    expect(localStorage.getItem("ngx-skullet:short")).not.toBeNull();
  });

  it("removes everything when destroyed", async () => {
    const fixture = await render(ShortHost);
    fixture.destroy();
    expect(document.querySelector("sk-skeleton")).toBeNull();
  });
});

describe("[skReveal]", () => {
  class Section {
    loading = signal(true);
    reveals = signal(0);
  }
  const SectionHost = host(
    `<section [skReveal]="loading()" skRevealLabel="Loading section" (revealed)="reveals.set(reveals() + 1)">
       <p style="margin:0">${LOREM}</p>
     </section>`,
    [RevealDirective],
    Section,
  );

  it("skeletonizes existing markup while loading and reveals it after", async () => {
    const fixture = await render(SectionHost);
    const el = fixture.nativeElement as HTMLElement;
    const section = el.querySelector("section")!;
    expect(bars(section)).toBeGreaterThan(1);
    expect(getComputedStyle(section.querySelector("p")!).visibility).toBe("hidden");
    expect(section.getAttribute("aria-label")).toBe("Loading section");

    fixture.componentInstance.loading.set(false);
    await until(() => fixture.componentInstance.reveals() === 1, "revealed");
    expect(getComputedStyle(section.querySelector("p")!).visibility).toBe("visible");
    expect(bars(section)).toBe(0);
    expect(section.hasAttribute("aria-label")).toBe(false);
  });
});
