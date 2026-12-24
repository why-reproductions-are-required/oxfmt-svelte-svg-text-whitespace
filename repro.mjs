// Format each file in input/ with oxfmt and Prettier, and compare what Svelte renders before and after.
// Exits 0 when formatting SvgText.svelte with oxfmt changes the rendered output (the issue reproduces), 1 otherwise.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { format as oxfmt } from "oxfmt";
import * as prettier from "prettier";
import { compile } from "svelte/compiler";
import { render } from "svelte/server";

const { devDependencies } = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8"));
const outputDir = new URL(".output/", import.meta.url);
rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir);

const formatters = {
  input: (_file, source) => source,
  [`oxfmt ${devDependencies.oxfmt}`]: async (file, source) => {
    const { code, errors } = await oxfmt(file, source);
    if (errors.length > 0) throw new Error(JSON.stringify(errors));
    return code;
  },
  [`prettier ${devDependencies.prettier} + prettier-plugin-svelte ${devDependencies["prettier-plugin-svelte"]}`]: (file, source) =>
    prettier.format(source, { filepath: file, plugins: ["prettier-plugin-svelte"] }),
};

// Server-render a component and drop Svelte's hydration comments.
let id = 0;
async function renderComponent(file, source) {
  const { js } = compile(source, { filename: file, generate: "server" });
  const module = new URL(`${id++}-${file}.mjs`, outputDir);
  writeFileSync(module, js.code);
  const { default: Component } = await import(module);
  return render(Component).body.replace(/<!--.*?-->/g, "");
}

let reproduced = false;
for (const file of ["SvgText.svelte", "SvgTextNoBlock.svelte", "Html.svelte"]) {
  // A Windows checkout may use CRLF.
  const source = readFileSync(new URL(`input/${file}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const expected = await renderComponent(file, source);
  console.log(`=== ${file}`);
  for (const [name, format] of Object.entries(formatters)) {
    const code = await format(file, source);
    const html = await renderComponent(file, code);
    const changed = html !== expected;
    console.log(`\n--- ${name}\n${code}renders: ${html}${changed ? "  <-- CHANGED" : ""}`);
    if (changed && file === "SvgText.svelte" && name.startsWith("oxfmt")) reproduced = true;
  }
  console.log();
}

console.log(reproduced ? "Reproduced: oxfmt changes what SvgText.svelte renders." : "Not reproduced.");
process.exitCode = reproduced ? 0 : 1;
