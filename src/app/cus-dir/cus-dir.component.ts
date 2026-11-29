import { Component } from '@angular/core';
import { HighlightDirective } from '../highlight.directive';

@Component({
  selector: 'app-cus-dir',
  imports: [HighlightDirective],
  templateUrl: './cus-dir.component.html',
  styleUrl: './cus-dir.component.scss',
})
export class CusDirComponent {}
