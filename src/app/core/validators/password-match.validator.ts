import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Cross-field validator ensuring password and confirmPassword controls match
export const passwordMatchValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value as string | undefined;
  const confirm = group.get('confirmPassword')?.value as string | undefined;
  if (!confirm) return null;
  return password === confirm ? null : { passwordMismatch: true };
};
