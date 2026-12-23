import assert from "node:assert/strict";
import { test } from "node:test";

import { toJsonLd } from "../../src/lib/json-ld.ts";

test("client text cannot close the script tag", () => {
  const output = toJsonLd({ name: "</script><script>alert(1)" });
  assert.ok(!output.includes("<"));
  const parsed = JSON.parse(output) as { name: string };
  assert.equal(parsed.name, "</script><script>alert(1)");
});
