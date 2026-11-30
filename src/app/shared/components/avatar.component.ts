import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';

const PALETTE = ['#5b5bd6', '#0e9f6e', '#e8590c', '#d6336c', '#1c7ed6', '#7048e8', '#0c8599', '#c2255c'];

/** Round avatar: shows the user's photo, or coloured initials if missing/broken. */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'avatar', '[style.width.px]': 'size()', '[style.height.px]': 'size()' },
  template: `
    @if (photo() && !failed()) {
      <img [src]="photo()" [alt]="name()" (error)="failed.set(true)" loading="lazy" />
    } @else {
      <span [style.background]="color()" [style.font-size.px]="size() * 0.4">{{ initials() }}</span>
    }
  `,
  styles: `
    :host { display:inline-flex; border-radius:50%; overflow:hidden; flex-shrink:0; background:var(--surface-2); }
    img { width:100%; height:100%; object-fit:cover; }
    span { width:100%; height:100%; display:grid; place-items:center; color:#fff; font-weight:600; letter-spacing:.02em; }
  `,
})
export class AvatarComponent {
  readonly name = input('');
  readonly photo = input<string | undefined | null>();
  readonly size = input(40);
  protected failed = linkedSignal({ source: this.photo, computation: () => false });

  protected initials = computed(() => {
    const parts = (this.name() || '?').trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  });

  protected color = computed(() => {
    let h = 0;
    for (const ch of this.name() || '?') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return PALETTE[h % PALETTE.length];
  });
}
