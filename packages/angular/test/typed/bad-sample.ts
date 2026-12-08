import { Component, signal } from "@angular/core";
import { SkeletonDirective } from "@ngx-skullet/angular";

/** Must NOT compile: the sample is not the same type as the data. */
@Component({
  selector: "typed-bad-sample",
  imports: [SkeletonDirective],
  template: `<p *skSkeleton="user(); sample: 42; let u">{{ u.name }}</p>`,
})
export class TypedBadSample {
  user = signal<{ name: string } | null>(null);
}
