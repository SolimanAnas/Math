"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
const version = Number(source.match(/CACHE_PREFIX\}(\d+)`/)[1]);
const current = `number-clash-v${version}`;
const older = `number-clash-v${version - 1}`;

async function checkOfflineCache() {
  const url = "https://example.test/Math/";
  const request = { method: "GET", url };
  const cachesByName = new Map([
    ["sibling-app-v1", new Map([[url, "sibling response"]])],
    [older, new Map()],
    [current, new Map([[url, "Math response"]])],
  ]);
  const listeners = new Map();
  let claimed = false;

  vm.runInNewContext(source, {
    self: {
      addEventListener: (type, handler) => listeners.set(type, handler),
      clients: {
        claim: () => {
          claimed = true;
        },
      },
    },
    caches: {
      keys: async () => [...cachesByName.keys()],
      delete: async (key) => cachesByName.delete(key),
      open: async (key) => ({ match: async (req) => cachesByName.get(key).get(req.url) }),
    },
    fetch: () => {
      throw new Error("A precached resource should not fetch");
    },
  });

  let response;
  listeners.get("fetch")({
    request,
    respondWith: (result) => {
      response = result;
    },
  });
  assert.equal(await response, "Math response");

  let activation;
  listeners.get("activate")({
    waitUntil: (result) => {
      activation = result;
    },
  });
  await activation;
  assert.ok(claimed);
  assert.deepEqual([...cachesByName.keys()], ["sibling-app-v1", current]);
  assert.equal(cachesByName.get("sibling-app-v1").get(url), "sibling response");
  console.log("offline cache: sibling cache preserved and Math cache served");
}

checkOfflineCache().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
