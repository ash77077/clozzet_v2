import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'amd', standalone: true })
export class AmdPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null || isNaN(value)) return '—';
    return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ֏';
  }
}
