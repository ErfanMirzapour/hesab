import assert from "node:assert/strict";
import { test } from "node:test";
import appPackage from "../package.json";
import { releases } from "../src/lib/releases";

test("release notes start with the app version and contain one entry per version", () => {
  assert.equal(releases[0]?.version, appPackage.version, "Add release notes for the version in package.json first");
  assert.equal(new Set(releases.map((release) => release.version)).size, releases.length);
});
