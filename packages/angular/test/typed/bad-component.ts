import { Component, signal } from "@angular/core";
import { SkContent, SkeletonComponent } from "@ngx-skullet/angular";

/** Must NOT compile: `nope` is not a property of the data type. */
@Component({
  selector: "typed-bad-component",
  imports: [SkeletonComponent, SkContent],
  template: `
    <sk-skeleton [data]="user()">
      <ng-template [skContent]="user()" let-u>{{ u.nope }}</ng-template>
    </sk-skeleton>
  `,
})
export class TypedBadComponent {
  user = signal<{ name: string } | null>(null);
}
