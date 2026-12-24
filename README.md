# oxfmt adds a rendered space inside SVG `<text>` in Svelte files

Minimal reproduction with the unmodified npm releases of `oxfmt@0.84.0` and
`svelte@5.63.0`.

In a `.svelte` file, oxfmt moves an `{#if}` block that directly follows `</tspan>` to a
new line when both are inside an SVG `<text>`. Svelte renders that line break as a
space, so formatting changes the visible text.

## Run

Requires Node.js 20.19.0 or later and npm. The checked-in `.node-version` selects
Node.js 24.24.0.

```sh
git clone https://github.com/why-reproductions-are-required/oxfmt-svelte-svg-text-whitespace.git
cd oxfmt-svelte-svg-text-whitespace
npm ci
npm run repro
```

[`repro.mjs`](repro.mjs) formats each file in [`input/`](input) with oxfmt and with
Prettier (`prettier-plugin-svelte`), with the default options. It renders the input and
both outputs with `svelte/server`, and compares the HTML without Svelte's hydration
comments. It exits with code 0 when formatting `SvgText.svelte` with oxfmt changes the
rendered HTML, which means the issue reproduces.

## Observed behavior

```text
=== SvgText.svelte

--- input
<svg>
  <text>
    <tspan>1</tspan>{#if true}<tspan>2</tspan>{/if}
  </text>
</svg>
renders: <svg><text><tspan>1</tspan><tspan>2</tspan></text></svg>

--- oxfmt 0.84.0
<svg>
  <text>
    <tspan>1</tspan>
    {#if true}<tspan>2</tspan>{/if}
  </text>
</svg>
renders: <svg><text><tspan>1</tspan> <tspan>2</tspan></text></svg>  <-- CHANGED

--- prettier 3.10.2 + prettier-plugin-svelte 4.2.0
<svg>
  <text>
    <tspan>1</tspan>{#if true}<tspan>2</tspan>{/if}
  </text>
</svg>
renders: <svg><text><tspan>1</tspan><tspan>2</tspan></text></svg>
```

Two controls render the same before and after formatting:

- [`SvgTextNoBlock.svelte`](input/SvgTextNoBlock.svelte): the same `<text>` without the
  `{#if}` block.
- [`Html.svelte`](input/Html.svelte): the same `{#if}` block between `<span>` elements in
  a `<p>`.

## Expected behavior

oxfmt keeps `</tspan>{#if true}<tspan>` together, as it does for `</span>{#if true}<span>`
and as `prettier-plugin-svelte` does.
