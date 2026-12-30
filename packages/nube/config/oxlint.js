import { defineConfig } from 'oxlint';
import core from 'ultracite/oxlint/core';

import { withNubeRules } from './guardrails.js';

/** The Vite+ preset for existing Nube projects. */
export default defineConfig(withNubeRules(core));
