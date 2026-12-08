import { Component, signal } from "@angular/core";
import { SkContent, SkeletonComponent } from "@ngx-skullet/angular";

/** Must NOT compile: the sample is not the same type as the data. */
@Component({
  selector: "typed-bad-component-sample",
  imports: [SkeletonComponent, SkContent],
  template: `
    <sk-skeleton [data]="user()" [sample]="42">
      <ng-template [skContent]="user()" let-u>{{ u.name }}</ng-template>
    </sk-skeleton>
  `,
})
export class TypedBadComponentSample {
  user = signal<{ name: string } | null>(null);
}
