// Fix lint and formatting in staged files before they are committed
export default {
  '*.{ts,js,mjs,cjs,json}': 'biome check --write --no-errors-on-unmatched',
}
