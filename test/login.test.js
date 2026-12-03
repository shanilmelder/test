// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

function loadValidateLogin() {
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, "index.html should contain an inline script");
  const context = {};
  vm.runInNewContext(match[1], context);
  return context.validateLogin;
}

const validateLogin = loadValidateLogin();

test("page has a login form with email, password and submit button", () => {
  assert.match(html, /<form id="login-form"/);
  assert.match(html, /<input type="email" id="email"/);
  assert.match(html, /<input type="password" id="password"/);
  assert.match(html, /<button type="submit">Sign in<\/button>/);
  assert.match(html, /<label for="email">/);
  assert.match(html, /<label for="password">/);
});

test("page has no backend: form has no action and no network calls", () => {
  assert.doesNotMatch(html, /<form[^>]*action=/);
  assert.doesNotMatch(html, /fetch\(|XMLHttpRequest/);
});

test("valid credentials produce no errors", () => {
  assert.deepStrictEqual({ ...validateLogin("user@example.com", "password123") }, {});
  assert.deepStrictEqual({ ...validateLogin("  user@example.com  ", "12345678") }, {});
});

test("empty fields are required", () => {
  const errors = validateLogin("", "");
  assert.strictEqual(errors.email, "Email is required.");
  assert.strictEqual(errors.password, "Password is required.");
  assert.strictEqual(validateLogin("   ", "x").email, "Email is required.");
});

test("invalid email is rejected", () => {
  for (const bad of ["user", "user@", "@example.com", "user@example", "a b@c.com"]) {
    assert.strictEqual(validateLogin(bad, "password123").email, "Enter a valid email address.", bad);
  }
});

test("short password is rejected", () => {
  assert.strictEqual(
    validateLogin("user@example.com", "1234567").password,
    "Password must be at least 8 characters."
  );
});

function fakeDom(emailValue, passwordValue) {
  const make = (value) => ({
    value, textContent: "", attrs: {}, focused: false,
    setAttribute(k, v) { this.attrs[k] = v; },
    focus() { this.focused = true; },
    addEventListener(type, fn) { this.handler = fn; },
  });
  const els = {
    "login-form": make(), email: make(emailValue), password: make(passwordValue),
    "email-error": make(), "password-error": make(), "form-message": make(),
  };
  const document = { getElementById: (id) => els[id] };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script, { document });
  let prevented = false;
  els["login-form"].handler({ preventDefault() { prevented = true; } });
  return { els, prevented };
}

test("submitting invalid input shows errors and does not sign in", () => {
  const { els, prevented } = fakeDom("bad", "short");
  assert.ok(prevented);
  assert.strictEqual(els["email-error"].textContent, "Enter a valid email address.");
  assert.strictEqual(els["password-error"].textContent, "Password must be at least 8 characters.");
  assert.strictEqual(els.email.attrs["aria-invalid"], "true");
  assert.ok(els.email.focused);
  assert.strictEqual(els["form-message"].textContent, "");
});

test("submitting valid input shows success and clears the password", () => {
  const { els, prevented } = fakeDom(" user@example.com ", "password123");
  assert.ok(prevented);
  assert.strictEqual(els["email-error"].textContent, "");
  assert.strictEqual(els["password-error"].textContent, "");
  assert.strictEqual(els.password.attrs["aria-invalid"], "false");
  assert.match(els["form-message"].textContent, /Signed in as user@example\.com/);
  assert.strictEqual(els.password.value, "");
});
