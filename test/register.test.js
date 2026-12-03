// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "..", "register.html"), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

const context = {};
vm.runInNewContext(script, context);
const validate = (...args) => ({ ...context.validateRegistration(...args) });

test("page has a registration form with full name, email and contact number", () => {
  assert.match(html, /<form id="register-form"/);
  assert.match(html, /<label for="fullName">Full Name<\/label>/);
  assert.match(html, /<input type="text" id="fullName"/);
  assert.match(html, /<label for="email">Email<\/label>/);
  assert.match(html, /<input type="email" id="email"/);
  assert.match(html, /<label for="contactNo">Contact No<\/label>/);
  assert.match(html, /<input type="tel" id="contactNo"/);
  assert.match(html, /<button type="submit">Register<\/button>/);
});

test("page has no backend: form has no action and no network calls", () => {
  assert.doesNotMatch(html, /<form[^>]*action=/);
  assert.doesNotMatch(html, /fetch\(|XMLHttpRequest/);
});

test("login and registration pages link to each other", () => {
  assert.match(html, /<a href="index.html">Sign in<\/a>/);
  const login = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(login, /<a href="register.html">Register<\/a>/);
});

test("valid input produces no errors", () => {
  assert.deepStrictEqual(validate("Jane Doe", "jane@example.com", "+1 555 123 4567"), {});
  assert.deepStrictEqual(validate("  O'Brien-Smith Jr.  ", " a@b.co ", "(021) 555-0199"), {});
  assert.deepStrictEqual(validate("José Núñez", "jose@example.com", "0771234567"), {});
});

test("all fields are required", () => {
  assert.deepStrictEqual(validate("", "", ""), {
    fullName: "Full name is required.",
    email: "Email is required.",
    contactNo: "Contact number is required.",
  });
  assert.deepStrictEqual(Object.keys(validate("   ", "  ", "  ")).sort(), ["contactNo", "email", "fullName"]);
});

test("invalid full name is rejected", () => {
  assert.strictEqual(validate("J", "a@b.co", "5551234").fullName, "Full name must be at least 2 characters.");
  for (const bad of ["Jane2", "Jane@Doe", "-Jane", "<b>x</b>"]) {
    assert.match(validate(bad, "a@b.co", "5551234").fullName, /can only contain/, bad);
  }
});

test("invalid email is rejected", () => {
  for (const bad of ["user", "user@", "@example.com", "user@example", "a b@c.com"]) {
    assert.strictEqual(validate("Jane Doe", bad, "5551234").email, "Enter a valid email address.", bad);
  }
});

test("invalid contact number is rejected", () => {
  for (const bad of ["123456", "1234567890123456", "555-abc-1234", "++15551234567", "555+1234567"]) {
    assert.strictEqual(
      validate("Jane Doe", "a@b.co", bad).contactNo,
      "Enter a valid contact number (7 to 15 digits).",
      bad
    );
  }
  assert.strictEqual(validate("Jane Doe", "a@b.co", "1234567").contactNo, undefined);
  assert.strictEqual(validate("Jane Doe", "a@b.co", "+123456789012345").contactNo, undefined);
});

function submit(values) {
  const make = (value) => ({
    value, textContent: "", attrs: {}, focused: false,
    setAttribute(k, v) { this.attrs[k] = v; },
    focus() { this.focused = true; },
    addEventListener(type, fn) { this.handler = fn; },
  });
  const els = {
    fullName: make(values[0]), email: make(values[1]), contactNo: make(values[2]),
    "fullName-error": make(), "email-error": make(), "contactNo-error": make(), "form-message": make(),
  };
  els["register-form"] = Object.assign(make(), {
    resetCalled: false,
    reset() { this.resetCalled = true; els.fullName.value = els.email.value = els.contactNo.value = ""; },
  });
  vm.runInNewContext(script, { document: { getElementById: (id) => els[id] } });
  let prevented = false;
  els["register-form"].handler({ preventDefault() { prevented = true; } });
  return { els, prevented };
}

test("submitting invalid input shows errors and focuses the first invalid field", () => {
  const { els, prevented } = submit(["Jane Doe", "bad", "12"]);
  assert.ok(prevented);
  assert.strictEqual(els["fullName-error"].textContent, "");
  assert.strictEqual(els.fullName.attrs["aria-invalid"], "false");
  assert.strictEqual(els["email-error"].textContent, "Enter a valid email address.");
  assert.strictEqual(els.email.attrs["aria-invalid"], "true");
  assert.strictEqual(els["contactNo-error"].textContent, "Enter a valid contact number (7 to 15 digits).");
  assert.ok(els.email.focused);
  assert.ok(!els.contactNo.focused);
  assert.strictEqual(els["form-message"].textContent, "");
  assert.ok(!els["register-form"].resetCalled);
});

test("submitting valid input shows success and clears the form", () => {
  const { els, prevented } = submit([" Jane Doe ", "jane@example.com", "+94 77 123 4567"]);
  assert.ok(prevented);
  for (const f of ["fullName", "email", "contactNo"]) {
    assert.strictEqual(els[f + "-error"].textContent, "");
    assert.strictEqual(els[f].attrs["aria-invalid"], "false");
  }
  assert.match(els["form-message"].textContent, /^Thanks, Jane Doe! Registration received/);
  assert.ok(els["register-form"].resetCalled);
});
