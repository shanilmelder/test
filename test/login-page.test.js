// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const html = read("login.html");
const css = read("styles.css");
const js = read("login.js");
// Markup with HTML comments removed, so commented-out code cannot satisfy or dodge a check.
const live = html.replace(/<!--[\s\S]*?-->/g, "");
// CSS with comments removed.
const liveCss = css.replace(/\/\*[\s\S]*?\*\//g, "");

function formMarkup() {
  assert.strictEqual((live.match(/<form\b/gi) || []).length, 1, "exactly one form");
  const start = live.indexOf('<form id="login-form"');
  const end = live.indexOf("</form>");
  assert.ok(start !== -1 && end > start, "form opens before it closes");
  return live.slice(start, end);
}

function tag(markup, re, what) {
  const m = markup.match(re);
  assert.ok(m, `${what} is present`);
  return m[0];
}

const SUCCESS = "Signed in successfully (demo only, no backend).";

// 1
test("page files exist and the old plain-page test is gone", () => {
  for (const f of ["login.html", "styles.css", "login.js"]) {
    assert.ok(fs.existsSync(path.join(root, f)), `${f} exists`);
  }
  assert.ok(!fs.existsSync(path.join(root, "test", "login-plain.test.js")));
});

// 2
test("document structure and form", () => {
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(live, /<html lang="en">/);
  assert.match(live, /<meta name="viewport"[^>]*>/);
  assert.match(live, /<title>[^<]+<\/title>/);
  assert.strictEqual((live.match(/<main\b/gi) || []).length, 1, "one <main>");
  assert.match(live, /<h1>[^<]+<\/h1>/);
  assert.match(live, /<form id="login-form" novalidate>/);
  assert.doesNotMatch(live, /<form[^>]*\s(action|method)\s*=/i);
  assert.doesNotMatch(live, /[\s/]formaction\s*=/i);
  assert.match(formMarkup(), /<button type="submit" id="submit"[^>]*>Sign in<\/button>/);
});

// 3
test("inputs have the right types, constraints and autocomplete, inside the form", () => {
  const form = formMarkup();
  const email = tag(form, /<input[^>]*\bid="email"[^>]*>/, "email input");
  assert.match(email, /\stype="email"/);
  assert.match(email, /\srequired[\s>]/);
  assert.match(email, /\sautocomplete="username"/);
  const pwd = tag(form, /<input[^>]*\bid="password"[^>]*>/, "password input");
  assert.match(pwd, /\stype="password"/);
  assert.match(pwd, /\srequired[\s>]/);
  assert.match(pwd, /\sminlength="8"/);
  assert.match(pwd, /\sautocomplete="current-password"/);
  const remember = tag(form, /<input[^>]*\bid="remember"[^>]*>/, "remember checkbox");
  assert.match(remember, /\stype="checkbox"/);
  assert.doesNotMatch(remember, /\srequired\b/);
  const toggle = tag(form, /<button[^>]*\bid="toggle-password"[^>]*>/, "toggle");
  assert.match(toggle, /\stype="button"/);
  assert.match(toggle, /\saria-controls="password"/);
  assert.doesNotMatch(toggle, /aria-pressed/);
});

// 4
test("every input has a matching label", () => {
  for (const id of ["email", "password", "remember"]) {
    assert.match(live, new RegExp(`<label for="${id}">[^<]+</label>`), `label for ${id}`);
    assert.match(live, new RegExp(`<input[^>]*\\sid="${id}"`), `input ${id}`);
  }
});

// 5
test("error regions are wired with aria-describedby and aria-live", () => {
  for (const id of ["email", "password"]) {
    const input = tag(live, new RegExp(`<input[^>]*\\sid="${id}"[^>]*>`), id);
    assert.match(input, new RegExp(`\\saria-describedby="${id}-error"`));
    assert.match(
      live,
      new RegExp(`<div class="error" id="${id}-error" aria-live="polite"></div>`),
      `${id}-error exists, empty, polite`
    );
  }
  assert.doesNotMatch(live, /remember-error/);
  assert.doesNotMatch(live, /aria-invalid/);
  assert.match(live, /<div id="form-status" class="status" role="status" aria-live="polite"><\/div>/);
});

test("every for, aria-describedby and aria-controls names an existing id", () => {
  const ids = new Set([...live.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const refs = [];
  for (const m of live.matchAll(/\s(for|aria-describedby|aria-controls)="([^"]*)"/g)) {
    for (const id of m[2].split(/\s+/).filter(Boolean)) refs.push([m[1], id]);
  }
  assert.ok(refs.length >= 5, "references were found");
  for (const [attr, id] of refs) {
    assert.ok(ids.has(id), `${attr}="${id}" has no matching id`);
  }
});

// 6
test("placeholder links", () => {
  assert.match(live, /<a href="#">Forgot password\?<\/a>/);
  assert.match(live, /<a href="#">Sign up<\/a>/);
});

// 7
test("assets are linked by relative paths and no absolute URLs appear", () => {
  assert.match(live, /<link rel="stylesheet" href="styles\.css">/);
  assert.match(live, /<script src="login\.js" defer><\/script>/);
  assert.doesNotMatch(live, /type="module"/);
  for (const [name, text] of [["login.html", html], ["styles.css", css], ["login.js", js]]) {
    assert.doesNotMatch(text, /https?:/i, `${name} has no http(s) URL`);
    assert.doesNotMatch(text, /["'(]\s*\/\//, `${name} has no protocol-relative URL`);
  }
  assert.doesNotMatch(liveCss, /@import/i);
});

// 8
test("script uses no network, storage, console, eval or modules", () => {
  for (const word of [
    /fetch/, /XMLHttpRequest/, /localStorage/, /sessionStorage/, /document\.cookie/,
    /console\./, /eval\(/, /import /, /export /, /innerHTML/,
  ]) {
    assert.doesNotMatch(js, word, `login.js contains ${word}`);
  }
  for (const m of live.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    assert.strictEqual(m[1].trim(), "", "no inline script body");
  }
  assert.doesNotMatch(live, /[\s/]on[a-z]+\s*=/i, "no inline event handlers");
});

// Fake DOM -----------------------------------------------------------------

function makeEl(props = {}) {
  return {
    value: "", type: "", textContent: "", disabled: false, attributes: {}, handlers: {},
    focusCount: 0,
    ...props,
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; },
    removeAttribute(k) { delete this.attributes[k]; },
    addEventListener(type, fn) { (this.handlers[type] = this.handlers[type] || []).push(fn); },
    focus() { this.focusCount += 1; },
    fire(type, event = {}) { for (const fn of this.handlers[type] || []) fn(event); },
  };
}

function load() {
  const els = {
    "login-form": makeEl(),
    email: makeEl({ type: "email" }),
    password: makeEl({ type: "password" }),
    "email-error": makeEl(),
    "password-error": makeEl(),
    "toggle-password": makeEl({ type: "button", textContent: "Show" }),
    submit: makeEl({ type: "submit", textContent: "Sign in" }),
    "form-status": makeEl(),
  };
  const timers = [];
  const context = {
    document: { getElementById: (id) => els[id] || null },
    setTimeout(fn, delay) { timers.push({ fn, delay }); return timers.length; },
  };
  vm.runInNewContext(js, context);
  const submit = () => {
    let prevented = false;
    els["login-form"].fire("submit", { preventDefault() { prevented = true; } });
    return prevented;
  };
  return { els, timers, submit, context };
}

function loadPure() {
  const context = {};
  vm.runInNewContext(js, context);
  return context;
}

// 9
test("validateEmail", () => {
  const { validateEmail } = loadPure();
  for (const v of ["", "   ", undefined, null, 42]) {
    assert.strictEqual(validateEmail(v), "Email is required.", String(v));
  }
  assert.strictEqual(validateEmail(), "Email is required.");
  for (const v of ["a", "a@b", "a b@c.com", "@c.com"]) {
    assert.strictEqual(validateEmail(v), "Enter a valid email address.", v);
  }
  assert.strictEqual(validateEmail("user@example.com"), "");
  assert.strictEqual(validateEmail("  user@example.com  "), "");
});

// 10
test("validatePassword", () => {
  const { validatePassword } = loadPure();
  assert.strictEqual(validatePassword(""), "Password is required.");
  assert.strictEqual(validatePassword(undefined), "Password is required.");
  assert.strictEqual(validatePassword("1234567"), "Password must be at least 8 characters.");
  assert.strictEqual(validatePassword("12345678"), "");
  // Not trimmed: spaces count toward the length.
  assert.strictEqual(validatePassword("    1234"), "");
});

test("script loads without a document and without the form", () => {
  assert.doesNotThrow(() => loadPure());
  assert.doesNotThrow(() => vm.runInNewContext(js, { document: { getElementById: () => null } }));
});

// 11
test("typing into a pristine field shows no error; blur does", () => {
  const { els } = load();
  els.email.value = "a";
  els.email.fire("input");
  assert.strictEqual(els["email-error"].textContent, "");
  assert.strictEqual(els.email.getAttribute("aria-invalid"), null);

  els.email.value = "";
  els.email.fire("blur");
  assert.strictEqual(els["email-error"].textContent, "Email is required.");
  assert.strictEqual(els.email.getAttribute("aria-invalid"), "true");

  els.password.value = "short";
  els.password.fire("blur");
  assert.strictEqual(els["password-error"].textContent, "Password must be at least 8 characters.");
  assert.strictEqual(els.password.getAttribute("aria-invalid"), "true");
});

// 12
test("typing re-validates an error that is already shown", () => {
  const { els } = load();
  els.email.fire("blur");
  assert.strictEqual(els["email-error"].textContent, "Email is required.");

  els.email.value = "user@";
  els.email.fire("input");
  assert.strictEqual(els["email-error"].textContent, "Enter a valid email address.");
  assert.strictEqual(els.email.getAttribute("aria-invalid"), "true");

  els.email.value = "user@example.com";
  els.email.fire("input");
  assert.strictEqual(els["email-error"].textContent, "");
  assert.notStrictEqual(els.email.getAttribute("aria-invalid"), "true");

  els.password.fire("blur");
  els.password.value = "12345678";
  els.password.fire("input");
  assert.strictEqual(els["password-error"].textContent, "");
  assert.notStrictEqual(els.password.getAttribute("aria-invalid"), "true");
});

// 13
test("invalid submit shows all errors, focuses the first invalid field, starts no timer", () => {
  const { els, timers, submit } = load();
  els.email.value = "bad";
  els.password.value = "short";
  assert.ok(submit(), "preventDefault called");
  assert.strictEqual(els["email-error"].textContent, "Enter a valid email address.");
  assert.strictEqual(els["password-error"].textContent, "Password must be at least 8 characters.");
  assert.strictEqual(els.email.getAttribute("aria-invalid"), "true");
  assert.strictEqual(els.password.getAttribute("aria-invalid"), "true");
  assert.strictEqual(els.email.focusCount, 1);
  assert.strictEqual(els.password.focusCount, 0);
  assert.strictEqual(timers.length, 0);
  assert.strictEqual(els.submit.disabled, false);

  // Only the password invalid: focus goes to the password.
  els.email.value = "user@example.com";
  submit();
  assert.strictEqual(els["email-error"].textContent, "");
  assert.strictEqual(els.password.focusCount, 1);
  assert.strictEqual(timers.length, 0);
});

// 14
test("valid submit shows a loading state, ignores repeats, then succeeds", () => {
  const { els, timers, submit } = load();
  els.email.value = " user@example.com ";
  els.password.value = "password123";
  assert.ok(submit());
  assert.strictEqual(els.submit.disabled, false, "not disabled, so focus stays");
  assert.strictEqual(els.submit.getAttribute("aria-disabled"), "true");
  assert.strictEqual(els.submit.getAttribute("aria-busy"), "true");
  assert.strictEqual(els.submit.textContent, "Signing in…");
  assert.strictEqual(timers.length, 1);
  assert.strictEqual(timers[0].delay, 1000);

  assert.ok(submit(), "repeat submit is still prevented");
  assert.strictEqual(timers.length, 1, "repeat submit during loading is ignored");

  assert.strictEqual(els.submit.disabled, false);

  timers[0].fn();
  assert.strictEqual(els.submit.disabled, false);
  assert.strictEqual(els.submit.getAttribute("aria-disabled"), null);
  assert.strictEqual(els.submit.textContent, "Sign in");
  assert.strictEqual(els.submit.getAttribute("aria-busy"), null);
  assert.strictEqual(els["form-status"].textContent, SUCCESS);
  assert.ok(!els["form-status"].textContent.includes("password123"));
  assert.strictEqual(els.email.value, " user@example.com ", "values are kept");
  assert.strictEqual(els.password.value, "password123", "values are kept");

  // A new submit clears the old status first and can run again.
  submit();
  assert.strictEqual(els["form-status"].textContent, "");
  assert.strictEqual(timers.length, 2);
  timers[1].fn();
  assert.strictEqual(els["form-status"].textContent, SUCCESS);

  // An invalid submit clears the old success message.
  els.password.value = "";
  submit();
  assert.strictEqual(els["form-status"].textContent, "");
  assert.strictEqual(timers.length, 2);
});

test("editing a field after success clears the success message", () => {
  const { els, timers, submit } = load();
  els.email.value = "user@example.com";
  els.password.value = "password123";
  submit();
  timers[0].fn();
  assert.strictEqual(els["form-status"].textContent, SUCCESS);
  els.email.value = "user@example.co";
  els.email.fire("input");
  assert.strictEqual(els["form-status"].textContent, "");
});

// 15
test("show password toggle flips type and text", () => {
  const { els, timers } = load();
  const toggle = els["toggle-password"];
  toggle.fire("click");
  assert.strictEqual(els.password.type, "text");
  assert.strictEqual(toggle.textContent, "Hide");
  toggle.fire("click");
  assert.strictEqual(els.password.type, "password");
  assert.strictEqual(toggle.textContent, "Show");
  assert.strictEqual(toggle.getAttribute("aria-pressed"), null);
  assert.strictEqual(els.password.focusCount + els.email.focusCount, 0, "focus not moved");
  assert.strictEqual(timers.length, 0);
});

// 16
function rootVars() {
  const block = liveCss.match(/:root\s*\{([^}]*)\}/);
  assert.ok(block, ":root block exists");
  const vars = {};
  for (const m of block[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  return vars;
}

function luminance(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  assert.match(h, /^[0-9a-f]{6}$/i, `${hex} is a hex colour`);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

test("contrast helper matches known values", () => {
  assert.ok(Math.abs(contrast("#000000", "#ffffff") - 21) < 1e-9);
  assert.ok(Math.abs(contrast("#777777", "#ffffff") - 4.48) < 0.01);
});

test("palette meets WCAG contrast", () => {
  const v = rootVars();
  const pairs = [
    ["text", "card", 4.5], ["muted", "card", 4.5], ["link", "card", 4.5], ["error", "card", 4.5],
    ["text", "bg", 4.5], ["muted", "bg", 4.5],
    ["on-primary", "primary", 4.5], ["success-text", "success-bg", 4.5],
    ["border", "card", 3], ["focus", "card", 3],
  ];
  for (const [fg, bg, min] of pairs) {
    assert.ok(v[fg] && v[bg], `--${fg} and --${bg} are defined`);
    const ratio = contrast(v[fg], v[bg]);
    assert.ok(ratio >= min, `--${fg} on --${bg} is ${ratio.toFixed(2)}:1, needs ${min}:1`);
  }
});

// 17
test("stylesheet rules: focus ring, variables, box-sizing, fluid card", () => {
  const focus = liveCss.match(/:focus-visible\s*\{([^}]*)\}/);
  assert.ok(focus, ":focus-visible rule exists");
  assert.match(focus[1], /outline\s*:\s*3px solid var\(--focus\)/);
  assert.match(focus[1], /outline-offset\s*:\s*2px/);
  for (const sel of ["a:focus-visible", "button:focus-visible", "input:focus-visible"]) {
    assert.ok(liveCss.includes(sel), `${sel} is covered`);
  }
  assert.doesNotMatch(liveCss, /outline\s*:\s*(none|0)\b/);

  const outsideRoot = liveCss.replace(/:root\s*\{[^}]*\}/, "");
  assert.doesNotMatch(outsideRoot, /#[0-9a-f]{3,8}\b/i, "hex colours only inside :root");
  assert.doesNotMatch(outsideRoot, /\b(rgb|rgba|hsl|hsla)\(/i, "colours use var(--...)");

  assert.match(liveCss, /box-sizing\s*:\s*border-box/);
  const card = liveCss.match(/\.card\s*\{([^}]*)\}/);
  assert.ok(card, ".card rule exists");
  assert.match(card[1], /max-width\s*:\s*400px/);
  assert.match(card[1], /(^|[\s;])width\s*:\s*100%/);
  for (const m of liveCss.matchAll(/(?:^|[\s;{])(?:min-)?width\s*:\s*(\d+)px/g)) {
    assert.ok(Number(m[1]) <= 320, `fixed width ${m[1]}px exceeds 320px`);
  }
  assert.ok((liveCss.match(/@media/g) || []).length <= 1, "at most one media query");
  assert.match(liveCss, /@media \(min-width: 768px\)/);
});
