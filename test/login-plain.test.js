// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "login.html"), "utf8");
// Markup with HTML comments removed, so commented-out code cannot satisfy or dodge a check.
const live = html.replace(/<!--[\s\S]*?-->/g, "");

test("login.html has the basic document structure", () => {
  assert.match(html, /^<!DOCTYPE html>/i);
  assert.match(live, /<html lang="en">/);
  assert.match(live, /<meta charset="UTF-8">/);
  assert.match(live, /<meta name="viewport" content="width=device-width, initial-scale=1\.0">/);
  assert.match(live, /<title>Sign in<\/title>/);
  assert.match(live, /<h1>Sign in<\/h1>/);
});

test("form posts to the same page and has no action", () => {
  assert.match(live, /<form id="login-form" method="post">/);
  assert.doesNotMatch(live, /<form[^>]*\saction\s*=/i);
  assert.doesNotMatch(live, /[\s/]formaction\s*=/i);
});

test("email field has a label and built-in validation", () => {
  assert.match(live, /<label for="email">Email<\/label>/);
  assert.match(
    live,
    /<input type="email" id="email" name="email" autocomplete="username" required>/
  );
});

test("password field has a label and requires at least 8 characters", () => {
  assert.match(live, /<label for="password">Password<\/label>/);
  assert.match(
    live,
    /<input type="password" id="password" name="password" autocomplete="current-password" required minlength="8">/
  );
});

test("remember me checkbox has a label", () => {
  assert.match(live, /<input type="checkbox" id="remember" name="remember">/);
  assert.match(live, /<label for="remember">Remember me<\/label>/);
});

test("submit button, forgot password link and register link", () => {
  assert.match(live, /<button type="submit">Sign in<\/button>/);
  assert.match(live, /<a href="#">Forgot password\?<\/a>/);
  assert.match(live, /No account\? <a href="register\.html">Register<\/a>/);
});

test("register.html (the link target) exists", () => {
  assert.ok(fs.existsSync(path.join(root, "register.html")));
});

test("inputs and submit button are inside the single form", () => {
  assert.strictEqual(live.match(/<form/gi).length, 1);
  assert.strictEqual(live.match(/<\/form>/gi).length, 1);
  const start = live.indexOf('<form id="login-form"');
  const end = live.indexOf("</form>");
  assert.ok(start !== -1 && end > start, "form opens before it closes");
  const form = live.slice(start, end);
  assert.match(form, /<input type="email" id="email"[^>]*>/);
  assert.match(form, /<input type="password" id="password"[^>]*>/);
  assert.match(form, /<input type="checkbox" id="remember"[^>]*>/);
  assert.match(form, /<button type="submit">Sign in<\/button>/);
});

test("no presentational markup: semantic HTML only", () => {
  assert.doesNotMatch(
    live,
    /[\s/](align|bgcolor|border|width|height|color|face|valign|cellpadding|cellspacing)\s*=/i
  );
  assert.doesNotMatch(live, /<(center|font|table|marquee|big|tt|strike)\b/i);
});

test("ids are unique and every label points at an existing id", () => {
  const ids = [...live.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
  assert.ok(ids.length > 0);
  for (const id of ids) {
    assert.strictEqual(ids.filter((x) => x === id).length, 1, `id "${id}" is used once`);
  }
  const fors = [...live.matchAll(/<label\s[^>]*for="([^"]*)"/g)].map((m) => m[1]);
  assert.ok(fors.length > 0);
  for (const f of fors) {
    assert.ok(ids.includes(f), `label for="${f}" has a matching id`);
  }
});

test("page is plain HTML: no CSS and no JavaScript", () => {
  assert.doesNotMatch(live, /<script/i);
  assert.doesNotMatch(live, /<style/i);
  assert.doesNotMatch(live, /<link/i);
  assert.doesNotMatch(live, /[\s/]style\s*=/i);
  assert.doesNotMatch(live, /[\s/]on[a-z]+\s*=/i);
  assert.doesNotMatch(live, /javascript:/i);
  // No character references that could hide "javascript:".
  assert.doesNotMatch(live, /&#|&colon;/i);
  assert.doesNotMatch(live, /<(iframe|object|embed|svg|math)\b/i);
  assert.doesNotMatch(live, /http-equiv/i);
});
