import { Component, signal } from "@angular/core";
import { SkeletonDirective } from "@ngx-skullet/angular";

/** Must NOT compile: `nope` is not a property of the data type. */
@Component({
  selector: "typed-bad-directive",
  imports: [SkeletonDirective],
  template: `<p *skSkeleton="user(); let u">{{ u.nope }}</p>`,
})
export class TypedBadDirective {
  user = signal<{ name: string } | null>(null);
}
