import { Component, signal } from "@angular/core";
import { SkContent, SkeletonComponent, SkeletonDirective, SkError } from "@ngx-skullet/angular";

interface User {
  name: string;
  tags: string[];
}

/** Must compile under strictTemplates: `u` is User (never null) in both forms. */
@Component({
  selector: "typed-good",
  imports: [SkeletonComponent, SkContent, SkError, SkeletonDirective],
  template: `
    <sk-skeleton [data]="user()" [sample]="sample" key="k" (revealed)="done()">
      <ng-template [skContent]="user()" let-u>{{ upper(u.name) }} {{ u.tags.length }}</ng-template>
      <ng-template skError let-e>{{ e }}</ng-template>
    </sk-skeleton>
    <p *skSkeleton="user(); sample: sample; key: 'k'; let u">{{ upper(u.name) }}</p>
    <p *skSkeleton="user(); let u">{{ upper(u.name) }}</p>
    <sk-skeleton [resource]="res" [sample]="sample">
      <ng-template skContent>static</ng-template>
    </sk-skeleton>
  `,
})
export class TypedGood {
  user = signal<User | null>(null);
  sample: User = { name: "Sample", tags: [] };
  res = { isLoading: () => true, error: () => undefined, value: (): User | undefined => undefined };
  upper = (s: string) => s.toUpperCase();
  done(): void {}
}
