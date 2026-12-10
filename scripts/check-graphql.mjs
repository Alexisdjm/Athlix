import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const temporaryTsconfig = join(root, `.hydrogen-gql-${randomUUID()}.json`);

// Hydrogen's `gql check` writes absolute schema paths. On Windows, gql.tada parses
// `C:\...` as a URL and the check fails before it reads the local schema. Relative
// paths use the same packaged schemas and the same gql.tada checker.
const tsconfig = {
  extends: "./tsconfig.json",
  compilerOptions: {
    plugins: [
      {
        name: "gql.tada/ts-plugin",
        trackFieldUsage: false,
        schemas: [
          {
            name: "storefront",
            schema: "./node_modules/@shopify/hydrogen/dist/storefront.schema.json",
            tadaOutputLocation: "storefront-graphql-env.d.ts",
          },
          {
            name: "customer-account",
            schema:
              "./node_modules/@shopify/hydrogen/dist/customer-account.schema.json",
            tadaOutputLocation: "customer-account-graphql-env.d.ts",
          },
        ],
      },
    ],
  },
};

writeFileSync(temporaryTsconfig, JSON.stringify(tsconfig));

const child = spawn(
  process.execPath,
  [
    join(root, "node_modules/gql.tada/bin/cli.js"),
    "check",
    "--tsconfig",
    temporaryTsconfig,
    "--level",
    "info",
    "--fail-on-warn",
  ],
  { cwd: root, stdio: "inherit" },
);

child.on("exit", (code) => {
  rmSync(temporaryTsconfig, { force: true });
  process.exit(code ?? 1);
});

child.on("error", (error) => {
  rmSync(temporaryTsconfig, { force: true });
  console.error(error.message);
  process.exit(1);
});
