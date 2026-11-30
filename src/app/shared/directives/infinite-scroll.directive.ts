import { AfterViewInit, Directive, ElementRef, inject, OnDestroy, output } from '@angular/core';

/** Emits `reached` when the host element scrolls into (or near) view. */
@Directive({ selector: '[appInfiniteScroll]' })
export class InfiniteScrollDirective implements AfterViewInit, OnDestroy {
  private el = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;
  readonly reached = output<void>();

  ngAfterViewInit() {
    this.observer = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) this.reached.emit(); },
      { rootMargin: '400px 0px' },
    );
    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy() {
    this.observer?.disconnect();
  }
}
