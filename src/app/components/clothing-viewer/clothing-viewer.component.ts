import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-clothing-viewer',
  standalone: true,
  imports: [],
  templateUrl: './clothing-viewer.component.html',
  styleUrl: './clothing-viewer.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class ClothingViewerComponent implements OnInit {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  ngOnInit(): void {
    // @google/model-viewer registers a custom element that requires a real DOM.
    if (this.isBrowser) {
      import('@google/model-viewer');
    }
  }
}
