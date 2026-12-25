/** What a list too long to be read whole says, for a provider that can ask in another way. */
import { ProjectError } from '../core/internal/checks';

/** A list holds more pages than are read of one. No part of it was answered. */
export class LongListError extends ProjectError {
  override readonly name = 'LongListError';
}
