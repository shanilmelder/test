// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "login.html"), "utf8");

test("login.html has the basic document structure", () => {
  assert.match(html, /^<!DOCTYPE html>/i);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<meta charset="UTF-8">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1\.0">/);
  assert.match(html, /<title>Sign in<\/title>/);
  assert.match(html, /<h1>Sign in<\/h1>/);
});

test("form posts to the same page and has no action", () => {
  assert.match(html, /<form id="login-form" method="post">/);
  assert.doesNotMatch(html, /<form[^>]*\saction\s*=/i);
});

test("email field has a label and built-in validation", () => {
  assert.match(html, /<label for="email">Email<\/label>/);
  assert.match(
    html,
    /<input type="email" id="email" name="email" autocomplete="username" required>/
  );
});

test("password field has a label and requires at least 8 characters", () => {
  assert.match(html, /<label for="password">Password<\/label>/);
  assert.match(
    html,
    /<input type="password" id="password" name="password" autocomplete="current-password" required minlength="8">/
  );
});

test("remember me checkbox has a label", () => {
  assert.match(html, /<input type="checkbox" id="remember" name="remember">/);
  assert.match(html, /<label for="remember">Remember me<\/label>/);
});

test("submit button, forgot password link and register link", () => {
  assert.match(html, /<button type="submit">Sign in<\/button>/);
  assert.match(html, /<a href="#">Forgot password\?<\/a>/);
  assert.match(html, /No account\? <a href="register\.html">Register<\/a>/);
});

test("register.html (the link target) exists", () => {
  assert.ok(fs.existsSync(path.join(root, "register.html")));
});

test("page is plain HTML: no CSS and no JavaScript", () => {
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /<style/i);
  assert.doesNotMatch(html, /<link/i);
  assert.doesNotMatch(html, /\sstyle\s*=/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(html, /javascript:/i);
});
