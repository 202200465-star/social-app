import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Min 8 chars with upper, lower, digit and special character (matches the API's sample "Aa@123456"). */
export const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

/** Group validator: `b` must equal `a`. Sets `mismatch` on the second control. */
export function matchFields(a: string, b: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const first = group.get(a);
    const second = group.get(b);
    if (!first || !second) return null;
    const errors = { ...(second.errors ?? {}) };
    if (second.value && first.value !== second.value) errors['mismatch'] = true;
    else delete errors['mismatch'];
    second.setErrors(Object.keys(errors).length ? errors : null);
    return null;
  };
}

/** Group validator: `b` must differ from `a`. */
export function differentFrom(a: string, b: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const first = group.get(a);
    const second = group.get(b);
    if (!first || !second) return null;
    const errors = { ...(second.errors ?? {}) };
    if (second.value && first.value === second.value) errors['sameAsOld'] = true;
    else delete errors['sameAsOld'];
    second.setErrors(Object.keys(errors).length ? errors : null);
    return null;
  };
}

/** Date must be in the past and the user at least `minAge` years old. */
export function minAge(min: number): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    if (!c.value) return null;
    const d = new Date(c.value);
    if (isNaN(d.getTime())) return { date: true };
    const limit = new Date();
    limit.setFullYear(limit.getFullYear() - min);
    return d > limit ? { minAge: { min } } : null;
  };
}

export function passwordRules(value: string) {
  return [
    { label: '8+ characters', ok: value.length >= 8 },
    { label: 'Uppercase letter', ok: /[A-Z]/.test(value) },
    { label: 'Lowercase letter', ok: /[a-z]/.test(value) },
    { label: 'Number', ok: /\d/.test(value) },
    { label: 'Special character', ok: /[^A-Za-z0-9]/.test(value) },
  ];
}
