const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

export const webLabStarter = {
  html: '<article class="card">\n  <h1>Салам, веб!</h1>\n  <p>Менин биринчи барагым.</p>\n</article>',
  css: 'body { font-family: system-ui, sans-serif; }\n.card { padding: 24px; border-radius: 16px; background: #e1f1fa; }',
};

let mountainImage;

function sampleImage() {
  if (mountainImage) return mountainImage;
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 180;
  const paint = canvas.getContext("2d");
  paint.fillStyle = "#e1f4fb";
  paint.fillRect(0, 0, 320, 180);
  paint.fillStyle = "#ffca76";
  paint.beginPath();
  paint.arc(258, 40, 19, 0, Math.PI * 2);
  paint.fill();
  const peaks = [
    ["#6988a1", [[0, 150], [73, 73], [122, 128], [199, 29], [319, 151], [320, 180], [0, 180]]],
    ["#f9fcff", [[162, 77], [199, 29], [247, 78], [224, 70], [208, 82], [189, 66]]],
    ["#507869", [[0, 146], [67, 132], [126, 155], [216, 131], [320, 143], [320, 180], [0, 180]]],
    ["#315a53", [[0, 168], [84, 151], [152, 172], [249, 146], [320, 156], [320, 180], [0, 180]]],
  ];
  for (const [color, points] of peaks) {
    paint.fillStyle = color;
    paint.beginPath();
    points.forEach(([x, y], index) => index ? paint.lineTo(x, y) : paint.moveTo(x, y));
    paint.closePath();
    paint.fill();
  }
  mountainImage = canvas.toDataURL("image/png");
  return mountainImage;
}

function documentFor({ html, css }, preview = true) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const title = template.content.querySelector("title")?.textContent || "Менин веб-барагым";
  const excluded = preview ? "base, embed, iframe, link, math, meta, object, portal, script, style, svg, template, title" : "title";
  for (const element of template.content.querySelectorAll(excluded)) {
    element.remove();
  }
  for (const element of template.content.querySelectorAll("*")) {
    const usesSample = element.matches('img[src="sample.png"]');
    for (const attribute of [...element.attributes]) {
      const { name, value } = attribute;
      if (!preview) break;
      if (name === "src" && element.localName === "img" &&
        /^data:image\/(?:png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) {
        continue;
      } else if (name === "href" && element.localName === "a" && value.startsWith("#")) {
        element.setAttribute("href", "about:srcdoc" + value);
      } else if (/^on|^(?:action|background|data-local-image|download|formaction|href|ping|poster|src|srcdoc|srcset|target|xlink:href)$/i.test(name)) {
        element.removeAttribute(name);
      }
    }
    if (usesSample) {
      if (preview) element.setAttribute("data-local-image", "sample.png");
      element.setAttribute("src", sampleImage());
    }
  }
  const csp = preview
    ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">`
    : "";
  return `<!doctype html>
<html lang="ky">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${csp}
  <title>${escapeHtml(title)}</title>
  <style>${css.replace(/<\/style/gi, "<\\/style")}</style>
</head>
<body>
${template.innerHTML}
</body>
</html>`;
}

export function webCodeBlocks({ html, css }) {
  return `<div class="web-code-block"><div>index.html</div><pre><code>${escapeHtml(html)}</code></pre></div>
    ${css ? `<div class="web-code-block"><div>style.css</div><pre><code>${escapeHtml(css)}</code></pre></div>` : ""}`;
}

export function webSample(code) {
  return `<section class="web-sample" aria-label="Код мисалы">
    ${webCodeBlocks(code)}
    <button class="button secondary" id="web-sample-run" type="button" aria-expanded="false">Мисалды көрүү</button>
    <iframe class="web-preview" id="web-sample-preview" title="HTML жана CSS мисалы" sandbox="allow-same-origin" hidden></iframe>
  </section>`;
}

export function bindWebSample(root, code) {
  const button = root.querySelector("#web-sample-run");
  const frame = root.querySelector("#web-sample-preview");
  button.addEventListener("click", () => {
    if (!frame.hasAttribute("srcdoc")) frame.srcdoc = documentFor(code);
    frame.hidden = !frame.hidden;
    button.setAttribute("aria-expanded", String(!frame.hidden));
    button.textContent = frame.hidden ? "Мисалды көрүү" : "Мисалды жабуу";
  });
}

export function webEditor(code, withTests) {
  return `<section class="web-workspace" aria-label="HTML жана CSS редактору">
    <div class="web-editor">
      <div class="editor-top"><span>Барактын коду</span><div class="editor-actions">
        <button id="reset-web" class="subtle on-dark" type="button">Калыбына келтирүү</button>
        <button id="download-web" class="subtle on-dark" type="button">.html жүктөө</button>
      </div></div>
      <div class="web-fields">
        <label><span>HTML <small>index.html</small></span><textarea id="web-html" maxlength="18000" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="HTML коду">
${escapeHtml(code.html)}</textarea></label>
        <label><span>CSS <small>style.css</small></span><textarea id="web-css" maxlength="18000" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="CSS коду">
${escapeHtml(code.css)}</textarea></label>
      </div>
    </div>
    <section class="web-result" aria-label="Веб-барактын көрүнүшү">
      <div class="web-preview-bar"><strong>Көрүнүш</strong><div class="web-sizes" role="group" aria-label="Экрандын туурасы">
        <button type="button" data-size="fit" aria-pressed="true">Терезе</button>
        <button type="button" data-size="phone" aria-pressed="false">Телефон</button>
        <button type="button" data-size="desktop" aria-pressed="false">Кең экран</button>
      </div></div>
      <div class="web-viewport"><iframe class="web-preview" id="web-preview" sandbox="allow-same-origin" title="Сен түзгөн веб-барак"></iframe></div>
    </section>
    ${withTests ? `<div class="web-tests"><button id="check-web" class="button primary" type="button">Тапшырманы текшерүү</button>
      <div id="web-test-results" class="output-body" role="status">Текшергенде жыйынтык ушул жерден көрүнөт.</div></div>` : ""}
  </section>`;
}

function findRule(rules, requirement) {
  for (const candidate of rules) {
    if (candidate.selectorText?.split(",").map((part) => part.trim()).includes(requirement.selector)) {
      const property = candidate.style.getPropertyValue(requirement.property || requirement.has).trim();
      if (property && (requirement.value === undefined || requirement.value === property) &&
        (!requirement.includes || property.includes(requirement.includes))) return true;
    }
    if (candidate.cssRules && findRule(candidate.cssRules, requirement)) return true;
  }
  return false;
}

function styleMatches(computed, name, expected, deviceScale) {
  const actual = computed.getPropertyValue(name).trim();
  if (actual === expected) return true;
  if (!/^border-.+-width$/.test(name) || !expected.endsWith("px")) return false;
  // Browsers can snap borders to whole physical pixels at fractional zoom.
  const snapped = Math.max(1, Math.floor(parseFloat(expected) * deviceScale + 0.00001)) / deviceScale;
  return Math.abs(parseFloat(actual) - snapped) < 0.02;
}

function rulePassed(frame, rule) {
  const document = frame.contentDocument;
  const elements = [...document.body.querySelectorAll(rule.selector)];
  if (elements.length < (rule.atLeast ?? 1) || (rule.count !== undefined && elements.length !== rule.count)) return false;
  if (rule.text && elements[0].textContent.trim() !== rule.text) return false;
  if (rule.texts?.some((text, index) => elements[index]?.textContent.trim() !== text)) return false;
  if (rule.attrs && !Object.entries(rule.attrs).every(([name, value]) => elements[0].getAttribute(name) === value)) return false;
  if (rule.rule && !Array.from(document.styleSheets).some((sheet) => findRule(sheet.cssRules, rule.rule))) return false;
  return elements.every((element) => {
    const computed = frame.contentWindow.getComputedStyle(element);
    if (rule.styles && !Object.entries(rule.styles).every(([name, value]) =>
      styleMatches(computed, name, value, frame.contentWindow.devicePixelRatio))) return false;
    if (rule.minPadding && ["Top", "Right", "Bottom", "Left"].some((side) => parseFloat(computed["padding" + side]) < rule.minPadding)) return false;
    if (rule.columns !== undefined) {
      if (computed.display !== "grid") return false;
      const sizes = computed.gridTemplateColumns.trim().split(/\s+/).map(parseFloat);
      if (sizes.length !== rule.columns || sizes.some((size) => !Number.isFinite(size))) return false;
      if (rule.equalColumns && sizes.some((size) => Math.abs(size - sizes[0]) > 0.2)) return false;
    }
    return true;
  });
}

export async function gradeWeb(code, checks) {
  const srcdoc = documentFor(code);
  const widths = new Set(checks.map((check) => check.width || 900));
  const results = new Map();
  for (const width of widths) {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-same-origin");
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    frame.width = width;
    frame.height = 260;
    frame.className = "web-check-frame";
    try {
      await new Promise((resolve, reject) => {
        const deadline = setTimeout(() => reject(new Error("Барак жүктөлгөн жок. Кайра текшерип көр.")), 5000);
        frame.addEventListener("load", () => {
          clearTimeout(deadline);
          resolve();
        }, { once: true });
        frame.srcdoc = srcdoc;
        document.body.append(frame);
      });
      for (const check of checks.filter((entry) => (entry.width || 900) === width)) {
        results.set(check, rulePassed(frame, check));
      }
    } finally {
      frame.remove();
    }
  }
  return checks.map((check) => ({ label: check.label, passed: results.get(check) }));
}

export function bindWebEditor(root, { starter, onEdit, checks, onPassed, filename = "index" }) {
  const html = root.querySelector("#web-html");
  const css = root.querySelector("#web-css");
  const frame = root.querySelector("#web-preview");
  const renderCode = () => ({ html: html.value, css: css.value });
  const update = () => { frame.srcdoc = documentFor(renderCode()); };
  let debounce;
  const changed = () => {
    onEdit?.(renderCode());
    clearTimeout(debounce);
    debounce = setTimeout(update, 220);
  };
  for (const input of [html, css]) input.addEventListener("input", changed);
  for (const button of root.querySelectorAll("[data-size]")) {
    button.addEventListener("click", () => {
      frame.dataset.size = button.dataset.size;
      for (const choice of root.querySelectorAll("[data-size][aria-pressed]")) {
        choice.setAttribute("aria-pressed", String(choice === button));
      }
    });
  }
  root.querySelector("#reset-web").addEventListener("click", () => {
    if (!confirm("HTML жана CSS кодун баштапкы абалга кайтаралыбы?")) return;
    html.value = starter.html;
    css.value = starter.css;
    changed();
    html.focus();
  });
  root.querySelector("#download-web").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([documentFor(renderCode(), false)], { type: "text/html;charset=utf-8" }));
    const anchor = Object.assign(document.createElement("a"), { href: url, download: filename + ".html" });
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const check = root.querySelector("#check-web");
  const output = root.querySelector("#web-test-results");
  check?.addEventListener("click", async () => {
    check.disabled = true;
    output.textContent = "Барак текшерилип жатат…";
    try {
      const results = await gradeWeb(renderCode(), checks);
      const count = results.filter((result) => result.passed).length;
      const passed = count === results.length;
      output.innerHTML = `<p class="test-summary ${passed ? "success-text" : "error-text"}">${count} / ${results.length} текшерүү өттү</p>
        <ul class="test-results">${results.map((result) => `<li class="${result.passed ? "success-text" : "error-text"}">${result.passed ? "✓" : "×"} ${escapeHtml(result.label)}</li>`).join("")}</ul>`;
      if (passed && output.isConnected) onPassed();
    } catch (error) {
      output.textContent = error.message;
    } finally {
      check.disabled = false;
    }
  });
  update();
}
