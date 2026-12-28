import {
  Directive,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  forwardRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import flatpickr from 'flatpickr';
import { French } from 'flatpickr/dist/l10n/fr.js';
import type { Instance } from 'flatpickr/dist/types/instance';

@Directive({
  selector: '[sysgsFlatpickr]',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FlatpickrDirective),
      multi: true,
    },
  ],
})
export class FlatpickrDirective
  implements OnInit, OnChanges, OnDestroy, ControlValueAccessor
{
  @Input() maxDate: Date | string = new Date();
  @Input() minDate?: Date | string;
  @Input() inputId?: string;

  private instance?: Instance;
  private pendingValue: string | Date | null = null;
  private pendingDisabled = false;

  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private readonly el: ElementRef<HTMLInputElement>) {}

  ngOnInit(): void {
    this.instance = flatpickr(this.el.nativeElement, {
      locale: French,
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'd/m/Y',
      maxDate: this.maxDate,
      minDate: this.minDate,
      disableMobile: true,
      onReady: (_dates, _str, fp) => {
        if (this.inputId && fp.altInput) {
          fp.altInput.id = this.inputId;
        }
        fp.altInput?.classList.add('sysgs-date-input');
        if (this.pendingDisabled) {
          this.applyDisabledState(true);
        }
        if (this.pendingValue !== null) {
          fp.setDate(this.pendingValue, false);
        }
      },
      onChange: (_dates, dateStr) => {
        this.onChange(dateStr || null);
      },
      onClose: () => {
        this.onTouched();
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.instance) {
      return;
    }
    if (changes['maxDate']) {
      this.instance.set('maxDate', this.maxDate);
    }
    if (changes['minDate']) {
      this.instance.set('minDate', this.minDate);
    }
  }

  writeValue(value: string | Date | null): void {
    this.pendingValue = value;
    this.instance?.setDate(value ?? '', false);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.pendingDisabled = isDisabled;
    this.applyDisabledState(isDisabled);
  }

  private applyDisabledState(isDisabled: boolean): void {
    if (!this.instance) {
      return;
    }
    this.instance.input.disabled = isDisabled;
    if (this.instance.altInput) {
      this.instance.altInput.disabled = isDisabled;
    }
  }

  ngOnDestroy(): void {
    this.instance?.destroy();
  }
}