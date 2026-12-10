// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const pages = fs.readdirSync(root).filter((f) => f.endsWith(".html"));
// Placeholder "Sign up" links (href="#") are allowed; they lead nowhere.
const PLACEHOLDER_SIGN_UP = /<a href="#">\s*Sign up\s*<\/a>/gi;

test("register.html no longer exists at the repo root", () => {
  assert.ok(!fs.existsSync(path.join(root, "register.html")));
});

test("the sign-in pages are still present", () => {
  assert.ok(pages.includes("index.html"));
  assert.ok(pages.includes("login.html"));
});

test("no page links to registration or uses sign-up wording", () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    // Markup with HTML comments removed, so commented-out code cannot dodge or trip a check.
    const live = html.replace(/<!--[\s\S]*?-->/g, "");
    assert.doesNotMatch(live, /register/i, `${page} mentions register`);
    const withoutPlaceholders = live.replace(PLACEHOLDER_SIGN_UP, "");
    assert.doesNotMatch(withoutPlaceholders, /sign[\s-]*up/i, `${page} mentions sign up`);
    assert.doesNotMatch(live, /create\s+(a\s+|an\s+|your\s+|new\s+)*account/i, `${page} offers to create an account`);
  }
});

test("only placeholder Sign up links are exempt", () => {
  const strip = (s) => s.replace(PLACEHOLDER_SIGN_UP, "");
  assert.strictEqual(strip('<p>New? <a href="#">Sign up</a></p>'), "<p>New? </p>");
  for (const sample of [
    '<a href="register.html">Sign up</a>',
    '<a href="/signup">Sign up</a>',
    '<a href="#">Sign up now</a>',
    '<button>Sign up</button>',
    '<a href="/signup" data-href="#">Sign up</a>',
    '<a href="/join" href="#">Sign up</a>',
    '<a href="#" onclick="go()">Sign up</a>',
  ]) {
    assert.match(strip(sample), /sign[\s-]*up/i, sample);
  }
});
