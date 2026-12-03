import { test } from "node:test";
import assert from "node:assert/strict";
import { storageMediaPath } from "../server/utils/storageMedia.ts";

test("raster CMS images under /storage are allowed", () => {
  assert.equal(storageMediaPath("/storage/blogs/main-images/6.webp"), "/storage/blogs/main-images/6.webp");
  assert.equal(storageMediaPath("/storage/portfolios/11/tgYAhip-Hd_P.JPG"), "/storage/portfolios/11/tgYAhip-Hd_P.JPG");
  for (const ext of ["jpg", "jpeg", "png", "gif", "avif"]) {
    assert.ok(storageMediaPath(`/storage/a/b.${ext}`));
  }
});

test("traversal, encoded tricks, SVG and non-images are rejected", () => {
  for (const path of [
    "/storage/../admin/login.png",
    "/storage/a/../../x.png",
    "/storage/..%2f..%2fadmin.png",
    "/storage/a%2e%2e/x.png",
    "/storage/a//b.png",
    "/storage/logo.svg",
    "/storage/requests/brief.pdf",
    "/storage/a.php",
    "/storage/a.png?x=1",
    "/storage/.env",
    "/storage/",
    "/other/a.png",
  ]) {
    assert.equal(storageMediaPath(path), null, path);
  }
});
