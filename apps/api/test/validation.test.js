import test from "node:test";
import assert from "node:assert/strict";
import { parseLocationFilters } from "../src/validation.js";

test("empty filters are accepted", () => {
  assert.deepEqual(parseLocationFilters({}), { search: "", state: "" });
});

test("valid filters are trimmed", () => {
  assert.deepEqual(
    parseLocationFilters({ search: "  Basara ", state: " Telangana " }),
    { search: "Basara", state: "Telangana" }
  );
});

test("unsupported state is rejected", () => {
  assert.match(parseLocationFilters({ state: "Karnataka" }).error, /State must be/);
});

test("array query values are rejected", () => {
  assert.match(parseLocationFilters({ search: ["Basara", "Kovvur"] }).error, /single text values/);
});

test("oversized search is rejected", () => {
  assert.match(parseLocationFilters({ search: "x".repeat(101) }).error, /100 characters/);
});
