import assert from "node:assert/strict";
import test from "node:test";

import {
  getYouTubeEmbedUrl,
  getYouTubeVideoId,
  normalizeYouTubeUrl,
} from "./youtube.ts";

test("parses standard YouTube watch and short links", () => {
  assert.equal(
    getYouTubeVideoId("https://www.youtube.com/watch?v=abcDEF_1234&t=20"),
    "abcDEF_1234",
  );
  assert.equal(getYouTubeVideoId("youtu.be/abcDEF_1234"), "abcDEF_1234");
});

test("supports embed and Shorts links", () => {
  assert.equal(
    getYouTubeVideoId("https://youtube.com/embed/abcDEF_1234"),
    "abcDEF_1234",
  );
  assert.equal(
    getYouTubeVideoId("https://youtube.com/shorts/abcDEF_1234"),
    "abcDEF_1234",
  );
});

test("rejects unrelated hosts and invalid video IDs", () => {
  assert.equal(getYouTubeVideoId("https://youtube.com.example.org/watch?v=abcDEF_1234"), null);
  assert.equal(getYouTubeVideoId("https://youtube.com/watch?v=short"), null);
});

test("builds a standard embed URL and canonical watch URL", () => {
  assert.equal(
    getYouTubeEmbedUrl("https://youtu.be/abcDEF_1234"),
    "https://www.youtube.com/embed/abcDEF_1234?rel=0&modestbranding=1",
  );
  assert.equal(
    normalizeYouTubeUrl("youtu.be/abcDEF_1234"),
    "https://www.youtube.com/watch?v=abcDEF_1234",
  );
});
