/**
 * Form field validation utilities for StockHub
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates an email address.
 * @param email The email string to validate.
 * @param required Whether the field is mandatory (default: false).
 */
export function validateEmail(email: string, required: boolean = false): ValidationResult {
  const trimmed = email.trim();
  if (!trimmed) {
    if (required) {
      return {
        isValid: false,
        error: 'Customer email is required'
      };
    }
    return { isValid: true };
  }

  // Standard email regex requiring valid local part, @, domain, and at least 2 char TLD
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  
  if (!emailRegex.test(trimmed)) {
    return {
      isValid: false,
      error: 'Please enter a valid email address (e.g. customer@example.com)'
    };
  }

  return { isValid: true };
}

/**
 * Validates a telephone / mobile number.
 * @param phone The phone string to validate.
 * @param required Whether the field is mandatory (default: false).
 */
export function validatePhoneNumber(phone: string, required: boolean = false): ValidationResult {
  const trimmed = phone.trim();
  if (!trimmed) {
    if (required) {
      return {
        isValid: false,
        error: 'Phone number is required'
      };
    }
    return { isValid: true };
  }

  // Check for allowed characters only
  if (!/^[+]?[\d\s\-().]+$/.test(trimmed)) {
    return {
      isValid: false,
      error: 'Phone number can only contain digits, spaces, +, -, and ()'
    };
  }

  // Extract digits
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7) {
    return {
      isValid: false,
      error: `Phone number is too short (${digits.length}/7 digits min)`
    };
  }

  if (digits.length > 15) {
    return {
      isValid: false,
      error: `Phone number cannot exceed 15 digits (${digits.length}/15 max)`
    };
  }

  return { isValid: true };
}
