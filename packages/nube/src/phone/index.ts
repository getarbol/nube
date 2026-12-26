/**
 * `@arbol-ai/nube/phone`: the phone numbers that another system writes its own way, as the `PhoneNumber` that Nube takes and answers. It
 * needs `libphonenumber-js`, which has the rules of every country, and no Worker runtime.
 *
 * @see [docs/guides/payers.md](https://github.com/getarbol/nube/blob/main/docs/guides/payers.md#days-and-phone-numbers)
 */
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import type { CountryCode } from 'libphonenumber-js';

/**
 * Reads the phone numbers of a country in E.164: `readPhone('CO')('300 123 4567')` is `+573001234567`, and `readPhone('US')('(212)
 * 555-0123')` is `+12125550123`. A number that says its own country keeps it. A text that is no number of today, that has two, or that
 * has an extension stays as it is, so a `PhoneNumber` refuses it.
 */
export const readPhone =
  (
    /** The country of a number that does not say it, by its ISO 3166-1 code. */
    country: CountryCode
  ) =>
  (text: string): string => {
    const phone = parsePhoneNumberFromString(text, { defaultCountry: country, extract: false });
    return phone?.isValid() && phone.ext === undefined ? phone.number : text;
  };
