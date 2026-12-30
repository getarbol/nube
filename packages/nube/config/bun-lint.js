import core from './bun-core.json' with { type: 'json' };
import { withNubeRules } from './guardrails.js';

/** Ultracite 8.4.0's core syntax rules with JSDoc provided by the JavaScript plugin.
 * The omitted no-unsafe-class-instance-assignment rule requires type-aware lint, disabled in this preset.
 */
export default withNubeRules(core);
