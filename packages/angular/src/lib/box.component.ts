import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/** One skeleton bar, for hand-built loading templates. Sizes are any CSS length. */
@Component({
  selector: "sk-box",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: "",
  host: {
    "aria-hidden": "true",
    "[style.width]": "width()",
    "[style.height]": "height()",
    "[style.border-radius]": "radius()",
  },
  styles: `
    :host {
      display: block;
      width: 100%;
      height: 1em;
      background: var(--sk-base, #e4e5e9);
      border-radius: var(--sk-radius, 4px);
    }
  `,
})
export class SkeletonBoxComponent {
  readonly width = input<string | undefined>(undefined);
  readonly height = input<string | undefined>(undefined);
  readonly radius = input<string | undefined>(undefined);
}
