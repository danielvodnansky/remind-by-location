// @ts-check
import { createConfigForNuxt } from '@nuxt/eslint-config/flat'

export default createConfigForNuxt({
  features: {
    stylistic: false,
  },
}).append({
  ignores: [
    'android/**',
    'packages/mcp/dist/**',
    '.output/**',
    '.nuxt/**',
  ],
})
