import { Pipe, PipeTransform } from '@angular/core';

export type AppDateFormat = 'full' | 'short' | 'time';

@Pipe({ name: 'appDate', standalone: true })
export class AppDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined, format: AppDateFormat = 'full'): string {
    if (!value) return '—';
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return '—';

    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const HH = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');

    if (format === 'short') return `${dd}.${mm}`;
    if (format === 'time')  return `${dd}.${mm}.${yyyy}, ${HH}:${min}`;
    return `${dd}.${mm}.${yyyy}`;
  }
}
