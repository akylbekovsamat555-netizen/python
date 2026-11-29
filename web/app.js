import { modules, lessons, lessonById } from "./course.js?v=3";
import { bindWebEditor, bindWebSample, webCodeBlocks, webEditor, webLabStarter, webSample } from "./web-lab.js?v=3";

const main = document.querySelector("main");
const key = "python-lab-ky-v1";
const emptyState = { work: {}, last: lessons[0].id, sandbox: 'name = "Python"\nprint(f"Салам, {name}!")', sandboxInput: "", webSandbox: webLabStarter };
let storageAvailable = true;
let state;
try {
  state = { ...emptyState, ...JSON.parse(localStorage.getItem(key) || "{}") };
} catch {
  state = { ...emptyState, work: {} };
  storageAvailable = false;
}
let worker;
let workerReady = false;
let activeJob;
const runtimeLoadTimeout = 300000;
const executionTimeout = 5000;
const loadingMessage = "Python жүктөлүп жатат. Биринчи жолу көбүрөөк убакыт алышы мүмкүн…";

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
}

function escape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

const symbols = {
  home: "⌂", book: "▤", terminal: "›_", chart: "▥", spark: "✦",
  branch: "⑂", layers: "▱", braces: "{ }", folder: "▰", box: "◇", flag: "⚑",
  play: "▶", clock: "◷", check: "✓", code: "</>", circle: "○", bulb: "✧",
};

function icon(name, extra = "") {
  return `<span class="icon ${extra}" aria-hidden="true">${escape(symbols[name] || "·")}</span>`;
}

document.querySelectorAll("[data-icon]").forEach((element) => {
  element.textContent = symbols[element.dataset.icon];
  element.setAttribute("aria-hidden", "true");
});

function progressFor(id) {
  return state.work[id] || {};
}

function updateWork(id, update) {
  state.work[id] = { ...progressFor(id), ...update };
  save();
}

function completed(lesson) {
  const work = progressFor(lesson.id);
  return Boolean(work.passed && work.quiz);
}

function updateHeader() {
  const count = lessons.filter(completed).length;
  document.querySelector("#quick-progress-text").textContent = `${count} / ${lessons.length} сабак`;
  Object.assign(document.querySelector("#quick-progress-meter"), { value: count, max: lessons.length });
}

function link(lesson, tab = "read") {
  return `#lesson/${lesson.id}/${tab}`;
}

function currentLesson() {
  const last = lessonById.get(state.last);
  if (last && !completed(last)) return last;
  return lessons.find((lesson) => lesson.module.track === last?.module.track && !completed(lesson))
    || lessons.find((lesson) => !completed(lesson)) || lessons[0];
}

const tracks = {
  python: { label: "Python", detail: "Программа жана автоматташтыруу", icon: "terminal", color: "blue" },
  html: { label: "HTML", detail: "Веб-барактын түзүлүшү", icon: "code", color: "peach" },
  css: { label: "CSS", detail: "Стиль жана адаптивдүү макет", icon: "layers", color: "mint" },
};

function trackCards() {
  return `<nav class="track-cards" aria-label="Окуу багыттары">${Object.entries(tracks).map(([id, track]) => {
    const items = lessons.filter((lesson) => lesson.module.track === id);
    const count = items.filter(completed).length;
    return `<a class="track-card" href="#course/${id}"><span class="module-icon ${track.color}">${icon(track.icon)}</span>
      <span><strong>${track.label}</strong><small>${track.detail}</small></span>
      <span class="track-count">${count ? count + " / " : ""}${items.length} сабак</span></a>`;
  }).join("")}</nav>`;
}

function moduleTile(module, index) {
  const count = module.lessons.filter(completed).length;
  return `<a class="module-card" href="#course/${module.id}">
    <div class="module-card-top"><span class="module-icon ${module.color}">${icon(module.icon)}</span><span class="module-number">Модуль ${index + 1}</span></div>
    <h3>${module.title}</h3><p>${module.description}</p>
    <div class="module-bottom"><span>${module.lessons.length} сабак</span><span>${count === module.lessons.length ? "Аякталды" : count ? count + " сабак өтүлдү" : "Баштоо"}</span></div>
  </a>`;
}

function heading(title, description) {
  return `<header class="page-title"><h1>${title}</h1><p>${description}</p></header>`;
}

function dashboard() {
  const current = currentLesson();
  const count = lessons.filter(completed).length;
  const allDone = count === lessons.length;
  main.innerHTML = `
    <section class="hero">
      <div class="hero-copy">
        <div class="hero-kicker"><span></span> КЫРГЫЗЧА КОД САБАКТАРЫ</div>
        <h1>Код жазууну<br><em>нөлдөн үйрөн.</em></h1>
        <p>Тажрыйба керек эмес. Бир сап коддон баштап, Python менен программа жазасың. HTML жана CSS менен өз барагыңды түзөсүң.</p>
        <a class="button primary hero-cta" href="${link(current)}">${icon("play")} ${allDone ? "Курсту кайталоо" : count || state.last !== emptyState.last ? "Окууну улантуу" : "Окууну баштоо"}</a>
      </div>
      <div class="hero-visual" aria-hidden="true">
        <div class="grid-squares"></div>
        <div class="code-window">
          <div class="window-bar"><span class="window-dots"><i></i><i></i><i></i></span><span>hello.py</span><span class="window-type">PY</span></div>
          <div class="window-text">
            <div><span class="code-number">01</span><span class="tk-call">print</span>(<span class="tk-string">"Салам!"</span>)</div>
          </div>
          <div class="window-output"><span>❯</span> Салам! <b></b></div>
        </div>
      </div>
    </section>
    ${trackCards()}
    <section class="continue-card" aria-labelledby="continue-title">
      <div class="continue-icon">${icon(allDone ? "check" : "terminal")}</div>
      <div class="continue-info"><p>${allDone ? "КУРС АЯКТАДЫ" : count ? "УЧУРДАГЫ САБАК" : "АЛГАЧКЫ КАДАМ"}</p><h2 id="continue-title">${allDone ? "Бардык сабакты бүтүрдүң!" : escape(current.title)}</h2></div>
      <span class="continue-meta">${icon("clock")} ${allDone ? lessons.length + " сабак" : current.minutes + " мүнөт"}</span>
      <a class="button secondary" href="${allDone ? "#progress" : link(current)}">${allDone ? "Прогрессти көрүү" : "Сабакты ачуу"}</a>
    </section>
    <section class="modules-section" aria-labelledby="modules-title">
      <div class="section-title"><div><h2 id="modules-title">Окуу жолу</h2><p>${modules.length} модуль · ${lessons.length} сабак · ${lessons.filter((lesson) => lesson.title.includes("долбоор")).length} долбоор</p></div><a class="text-link" href="#course">Бардык сабактар</a></div>
      <div class="module-grid">${modules.map(moduleTile).join("")}</div>
    </section>`;
}

function lessonRow(item) {
  const work = progressFor(item.id);
  const isDone = completed(item);
  return `<a class="lesson-row" href="${link(item)}">
    <span class="row-index ${isDone ? "is-done" : ""}">${isDone ? "✓" : String(item.index + 1).padStart(2, "0")}</span>
    <span><strong>${escape(item.title)}</strong><small>${escape(item.goal)}</small></span>
    <span class="row-duration">${icon("clock")} ${item.minutes} мүн</span>
    <span class="row-status">${isDone ? "Аякталды" : work.passed || work.quiz ? "Башталды" : "Ачуу"}</span>
  </a>`;
}

function catalog(id) {
  const selectedModule = modules.find((module) => module.id === id);
  const track = Object.hasOwn(tracks, id) ? id : selectedModule?.track || "";
  const visibleModules = track ? modules.filter((module) => module.track === track) : modules;
  main.innerHTML = `${heading("Окуу жолу", "Сабактарды ирети менен өт же керектүү теманы танда.")}
    <nav class="track-filters" aria-label="Багыт боюнча тандоо">
      ${[["", "Баары"], ...Object.entries(tracks).map(([id, value]) => [id, value.label])]
        .map(([key, label]) => `<a href="#course${key ? "/" + key : ""}" ${key === track ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
    </nav>
    <label class="search-label"><span>Сабак издөө</span><input id="search" type="search" placeholder="Мисалы: цикл, форма же Grid"></label>
    <div id="catalog-list" class="catalog-list"></div>`;
  const list = document.querySelector("#catalog-list");
  const search = document.querySelector("#search");
  const draw = () => {
    const query = search.value.trim().toLocaleLowerCase();
    list.innerHTML = visibleModules.map((module, index) => {
      const matching = lessons.filter((item) => item.module === module &&
        `${tracks[module.track].label} ${module.title} ${item.title} ${item.goal}`.toLocaleLowerCase().includes(query));
      if (!matching.length) return "";
      return `<details class="catalog-module" id="mod-${module.id}" ${query || module === (selectedModule || visibleModules[0]) ? "open" : ""}>
        <summary><span class="module-icon ${module.color}">${icon(module.icon)}</span>
          <span><strong>${index + 1}. ${module.title}</strong><small>${module.description}</small></span>
          <span class="catalog-count">${module.lessons.filter(completed).length} / ${module.lessons.length}</span>
        </summary><div class="catalog-rows">${matching.map(lessonRow).join("")}</div>
      </details>`;
    }).join("") || '<p class="empty">Бул сөзгө ылайык сабак табылган жок.</p>';
  };
  draw();
  search.addEventListener("input", draw);
  if (selectedModule) requestAnimationFrame(() => document.getElementById("mod-" + id)?.scrollIntoView({ block: "start" }));
}

function showProgress() {
  const count = lessons.filter(completed).length;
  const tasks = lessons.filter((item) => progressFor(item.id).passed).length;
  const quizzes = lessons.filter((item) => progressFor(item.id).quiz).length;
  main.innerHTML = `${heading("Менин прогрессим", "Сабак тапшырмасы жана кыска тести өтүлгөндө аяктайт.")}
    <div class="metrics">
      <div><span>${icon("book")} Аяктаган сабак</span><strong>${count}<small> / ${lessons.length}</small></strong></div>
      <div><span>${icon("code")} Өтүлгөн тапшырма</span><strong>${tasks}<small> / ${lessons.length}</small></strong></div>
      <div><span>${icon("check")} Туура жооп</span><strong>${quizzes}<small> / ${lessons.length}</small></strong></div>
    </div>
    <section class="panel progress-panel"><h2>Модулдар</h2>
      ${modules.map((module) => {
        const done = module.lessons.filter(completed).length;
        return `<a class="progress-row" href="#course/${module.id}"><span class="module-icon ${module.color}">${icon(module.icon)}</span>
          <span class="progress-name">${module.title}</span><progress value="${done}" max="${module.lessons.length}" aria-label="${module.title}"></progress>
          <span>${done} / ${module.lessons.length}</span></a>`;
      }).join("")}
    </section>
    <p class="storage-note">${storageAvailable ? "Прогресс ушул браузерде сакталат." : "Бул браузерде прогрессти сактоо мүмкүн болбой жатат."}</p>`;
}

function areaTabs(lesson, tab) {
  const work = progressFor(lesson.id);
  const tabs = [["read", "Түшүндүрмө", false], ["practice", "Тапшырма", work.passed], ["quiz", "Кыска тест", work.quiz]];
  if (lesson.extra) tabs.push(["extra", "Кошумча", progressFor(lesson.extra.id).passed]);
  return `<nav class="tabs" aria-label="Сабак бөлүктөрү">
    ${tabs
      .map(([id, title, done]) => `<a href="${link(lesson, id)}" ${tab === id ? 'aria-current="page"' : ""}>${title} ${done ? icon("check") : ""}</a>`).join("")}
  </nav>`;
}

function sample(codeText) {
  return `<div class="sample"><div><span>${icon("terminal")} example.py</span><button class="subtle on-dark" id="sample-run" type="button" aria-controls="sample-result">${icon("play")} Мисалды иштетүү</button></div>
    <pre><code>${escape(codeText)}</code></pre><div id="sample-result" class="sample-result output-body" hidden role="status"></div></div>`;
}

const exampleInputs = { input: ["14"] };

function readLesson(lesson) {
  const { predict, steps, change } = lesson.guide;
  const isPython = lesson.module.track === "python";
  return `<article class="panel theory">
    ${lesson.theory.map(([title, body]) => `<section><h2>${escape(title)}</h2><p>${escape(body)}</p></section>`).join("")}
    <section class="guided-example">
      <h2>Болжоп көр</h2><p>${escape(predict)}</p>
      ${isPython ? sample(lesson.example) : webSample(lesson.example)}
      <details class="walkthrough"><summary>Кодду бөлүп түшүн</summary><dl>
        ${steps.map(([snippet, explanation]) => `<div><dt><code>${escape(snippet)}</code></dt><dd>${escape(explanation)}</dd></div>`).join("")}
      </dl></details>
      <details class="experiment" id="experiment"><summary>Мисалды өзгөртүп көр</summary>
        <p>${escape(change)}</p><div id="experiment-editor"></div>
      </details>
    </section>
    <a class="button primary" href="${link(lesson, "practice")}">Өзүң жазып көр</a>
  </article>`;
}

function bindExample(lesson) {
  const isPython = lesson.module.track === "python";
  const inputs = exampleInputs[lesson.id] || [];
  if (isPython) {
    const button = document.querySelector("#sample-run");
    const output = document.querySelector("#sample-result");
    button.addEventListener("click", async () => {
      button.disabled = true;
      output.hidden = false;
      output.textContent = workerReady ? "Python иштеп жатат…" : loadingMessage;
      try {
        const feedback = await runPython(lesson.example, [{ inputs }]);
        output.innerHTML = outputOf(feedback, false);
      } catch (error) {
        output.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
  } else {
    bindWebSample(main, lesson.example);
  }

  const experiment = document.querySelector("#experiment");
  const target = document.querySelector("#experiment-editor");
  experiment.addEventListener("toggle", () => {
    if (!experiment.open || target.hasChildNodes()) return;
    if (isPython) {
      const example = { code: lesson.example, inputs: inputs.join("\n") };
      target.innerHTML = editor(example.code, example.inputs, false);
      bindEditor(undefined, { example });
    } else {
      target.innerHTML = webEditor(lesson.example, false);
      bindWebEditor(target, { starter: lesson.example, filename: lesson.id + "-example" });
    }
  });
}

function editor(codeText, inputs, withTests) {
  return `<div class="editor-panel">
    <div class="editor-top"><span>${icon("terminal")} main.py</span>
      <div class="editor-actions"><button id="reset-code" class="subtle on-dark" type="button">Калыбына келтирүү</button><button id="download-code" class="subtle on-dark" type="button">.py жүктөө</button></div>
    </div>
    <div class="editor-body"><pre id="line-numbers" aria-hidden="true"></pre><textarea id="code-editor" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python коду" maxlength="12000" wrap="off">
${escape(codeText)}</textarea></div>
    <details class="stdin" ${inputs ? "open" : ""}><summary>input() үчүн маалымат</summary>
      <textarea id="stdin" rows="3" maxlength="2000" aria-label="Киргизүү маалыматы" placeholder="Ар бир маанини өзүнчө сапка жаз">
${escape(inputs)}</textarea></details>
    <div class="editor-controls">
      <button id="run-code" class="button run-button" type="button">${icon("play")} Иштетүү</button>
      ${withTests ? '<button id="check-code" class="button primary" type="button">Тапшырманы текшерүү</button>' : ""}
      <button id="stop-code" class="subtle on-dark" type="button" hidden>Токтотуу</button>
    </div>
  </div>
  <section class="output-panel" aria-label="Натыйжа"><div class="output-title">${icon("terminal")} Натыйжа</div>
    <div id="results" class="output-body" role="status">Кодду иштетсең, жыйынтыгы ушул жерден көрүнөт.</div>
  </section>`;
}

function practiceLesson(lesson, exercise = lesson) {
  const work = progressFor(exercise.id);
  const isExtra = exercise !== lesson;
  const isPython = lesson.module.track === "python";
  const firstCheck = exercise.checks[0];
  const showEditorGuide = isPython && lesson.module.id === "start";
  return `<section class="panel assignment"><h2>${icon("code")} ${isExtra ? escape(exercise.title) : "Өзүң жазып көр"}</h2><p>${escape(exercise.task)}</p>
    ${!isExtra && lesson.plan ? `<details class="walkthrough"><summary>Долбоорду кадамдарга бөл</summary>
      <ol class="project-plan">${lesson.plan.map((step) => `<li>${escape(step)}</li>`).join("")}</ol></details>` : ""}
    ${isPython && firstCheck.expected !== null ? `<div class="practice-example">
      ${firstCheck.inputs.length ? `<div><h3>Мисал киргизүү</h3><pre>${escape(firstCheck.inputs.join("\n"))}</pre></div>` : ""}
      <div><h3>Күтүлгөн натыйжа</h3><pre>${escape(firstCheck.expected || "Эч нерсе чыкпайт")}</pre></div>
    </div>` : ""}
    ${showEditorGuide ? `<details class="walkthrough"><summary>Редакторду кантип колдоном?</summary>
      <p>Кодду main.py талаасына тер. Python буйруктары үчүн латын тамгаларын, текст үчүн кыргызча тамгаларды колдонсоң болот. «Иштетүү» коддун натыйжасын көрсөтөт. «Тапшырманы текшерүү» жыйынтык талапка туура келерин бир же бир нече мисалда сынайт.</p></details>` : ""}
    <div class="hints">
      ${exercise.hints.map((hint, index) => `<details><summary>${icon("bulb")} Жардам ${index + 1}</summary><p>${escape(hint)}</p></details>`).join("")}
    </div>
  </section>
  ${isPython ? editor(work.code ?? exercise.starter, work.inputs ?? firstCheck.inputs.join("\n"), true)
    : webEditor(work.web ?? exercise.starter, true)}
  <div class="practice-actions">
    <a class="button secondary" href="${link(lesson, isExtra ? "practice" : "quiz")}">${isExtra ? "Тапшырмага кайтуу" : "Кыска тестке өтүү"}</a>
    ${lesson.extra && !isExtra ? `<a class="text-link" href="${link(lesson, "extra")}">Кошумча көнүгүү</a>` : ""}
  </div>
  <details class="panel hints practice-solution"><summary>Чечимдин үлгүсү</summary><p>Өз аракетиңден кийин ачып, коддорду салыштырып көр.</p>
    ${isPython ? `<pre><code>${escape(exercise.solution)}</code></pre>` : webCodeBlocks(exercise.solution)}</details>`;
}

function quizLesson(lesson) {
  const [question, choices, correct, reason] = lesson.quiz;
  const work = progressFor(lesson.id);
  return `<section class="panel quiz">
    <h2>${escape(question)}</h2>
    <form id="quiz-form">
      <fieldset><legend class="sr-only">Бир жоопту танда</legend>
        ${choices.map((choice, index) => `<label class="choice"><input name="answer" type="radio" value="${index}" ${work.quiz && index === correct ? "checked" : ""} required><span>${escape(choice)}</span></label>`).join("")}
      </fieldset>
      <button class="button primary" type="submit">Жоопту текшерүү</button>
      <p class="quiz-message" id="quiz-message" role="status">${work.quiz ? "Туура! " + escape(reason) : ""}</p>
    </form>
    <a class="text-link" href="${link(lesson, "practice")}">Тапшырмага кайтуу</a>
  </section>`;
}

function lessonPage(lesson, tab) {
  const adjacent = lessons[lessons.indexOf(lesson) + 1];
  const isPython = lesson.module.track === "python";
  const exercise = tab === "extra" ? lesson.extra : lesson;
  const content = tab === "read" ? readLesson(lesson) : tab === "quiz" ? quizLesson(lesson) : practiceLesson(lesson, exercise);
  state.last = lesson.id;
  save();
  main.innerHTML = `<a class="text-link back-link" href="#course/${lesson.module.id}">Окуу жолу / ${lesson.module.title}</a>
  <header class="page-title lesson-title">
    <div class="lesson-eyebrow"><span class="module-icon ${lesson.module.color}">${icon(lesson.module.icon)}</span><span>${tracks[lesson.module.track].label} · Сабак ${lesson.index + 1} / ${lesson.module.lessons.length}</span><span class="lesson-duration">${icon("clock")} ${lesson.minutes} мүнөт</span></div>
    <h1>${escape(lesson.title)}</h1><p>${escape(lesson.goal)}</p>
  </header>
  <div class="lesson-grid">
    <div>${areaTabs(lesson, tab)}${content}</div>
    <aside class="lesson-aside">
      <section class="panel lesson-list"><h2>Модулдагы сабактар</h2><ol>
        ${lessons.filter((item) => item.module === lesson.module).map((item) => `<li><a ${item.id === lesson.id ? 'aria-current="page"' : ""} href="${link(item)}"><span class="lesson-mark">${completed(item) ? "✓" : item.index + 1}</span><span>${escape(item.title)}</span></a></li>`).join("")}
      </ol></section>
      <section class="panel lesson-help"><h2>${icon("spark")} Сурооң барбы?</h2><p>Ушул сабак боюнча Gemini үчүн суроо даярда.</p><a class="text-link" href="#gemini/${lesson.id}">Gemini жардамчысы</a></section>
    </aside>
  </div>
  <nav class="lesson-footer" aria-label="Кийинки сабак"><span id="completion" role="status">${completed(lesson) ? "✓ Бул сабак аяктады" : ""}</span>
    <a class="button secondary" href="${adjacent ? link(adjacent) : "#progress"}">${adjacent ? "Кийинки сабак" : "Прогрессти көрүү"}</a>
  </nav>`;

  if (tab === "read") bindExample(lesson);
  const isPractice = tab === "practice" || tab === "extra";
  if (isPractice && isPython) bindEditor(exercise, { lesson, tab });
  if (isPractice && !isPython) {
    bindWebEditor(main, {
      starter: exercise.starter,
      checks: exercise.checks,
      filename: exercise.id.replace(":", "-"),
      onEdit: (web) => updateWork(exercise.id, { web }),
      onPassed: () => {
        updateWork(exercise.id, { passed: true });
        refreshLessonProgress(lesson, tab);
      },
    });
  }
  if (tab === "quiz") {
    document.querySelector("#quiz-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const selected = Number(new FormData(event.currentTarget).get("answer"));
      const message = document.querySelector("#quiz-message");
      if (selected === lesson.quiz[2]) {
        updateWork(lesson.id, { quiz: true });
        message.className = "quiz-message success-text";
        message.textContent = "Туура! " + lesson.quiz[3];
        refreshLessonProgress(lesson, "quiz");
      } else {
        message.className = "quiz-message error-text";
        message.textContent = "Бул жооп туура эмес. Дагы бир жолу ойлонуп көр.";
      }
    });
  }
}

function refreshLessonProgress(lesson, tab) {
  updateHeader();
  document.querySelector(".tabs")?.replaceWith(document.createRange().createContextualFragment(areaTabs(lesson, tab)));
  if (completed(lesson)) {
    document.querySelector("#completion").textContent = "✓ Бул сабак аяктады";
    const marker = document.querySelector(".lesson-list a[aria-current='page'] .lesson-mark");
    if (marker) marker.textContent = "✓";
  }
}

function lab(id) {
  const isWeb = id === "web";
  main.innerHTML = `${heading("Код лабораториясы", isWeb
    ? "Барактын HTML жана CSS кодун оңдо. Өзгөрүүлөрдү төмөнкү терезеден көрөсүң."
    : "Python кодун жазып, иштетип көр. Ctrl + Enter менен да иштете аласың.")}
    <nav class="track-filters" aria-label="Коддун түрү">
      <a href="#lab" ${!isWeb ? 'aria-current="page"' : ""}>Python</a>
      <a href="#lab/web" ${isWeb ? 'aria-current="page"' : ""}>HTML жана CSS</a>
    </nav>
    <div class="lab-workspace">${isWeb ? webEditor(state.webSandbox, false) : editor(state.sandbox, state.sandboxInput, false)}</div>`;
  if (isWeb) {
    bindWebEditor(main, { starter: webLabStarter, onEdit: (web) => { state.webSandbox = web; save(); } });
  } else {
    bindEditor();
  }
}

function gemini(id) {
  const lesson = lessonById.get(id) || currentLesson();
  const work = progressFor(lesson.id);
  const isPython = lesson.module.track === "python";
  const source = isPython ? work.code ?? lesson.starter : work.web ?? lesson.starter;
  main.innerHTML = `${heading("Gemini жардамчысы", "Сабакты түшүнүүгө, катаңды табууга же кошумча көнүгүү алууга суроо даярда.")}
    <section class="panel tutor-panel">
      <div class="tutor-context"><span class="module-icon purple">${icon("spark")}</span><div><strong>${escape(lesson.title)}</strong><small>${lesson.module.title}</small></div><a href="${link(lesson)}" class="text-link">Сабакты ачуу</a></div>
      <label for="prompt-style">Эмне боюнча жардам керек?</label>
      <select id="prompt-style"><option value="hint">Тапшырмага багыт бер</option><option value="explain">Теманы жөнөкөй түшүндүр</option><option value="debug">Ката табууга жардам бер</option><option value="practice">Кошумча көнүгүү бер</option></select>
      <label for="prompt-question">Өз сурооң <span>(кааласаң)</span></label>
      <textarea id="prompt-question" rows="3" maxlength="1200" placeholder="Кайсы жерден токтоп калдың?"></textarea>
      <label class="check-label"><input id="include-code" type="checkbox"> Кодумду суроого кошуу</label>
      <label for="prompt-preview">Gemini үчүн даяр суроо</label>
      <textarea id="prompt-preview" rows="8" readonly></textarea>
      <div class="tutor-actions">
        <button id="copy-prompt" class="button primary" type="button">Суроону көчүрүү</button>
        <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" class="button secondary">Gemini’ни ачуу</a>
      </div>
      <p id="copy-status" role="status">Суроону көчүрүп, Gemini’де өзүң чаптап жөнөт.</p>
    </section>`;

  const style = document.querySelector("#prompt-style");
  const question = document.querySelector("#prompt-question");
  const include = document.querySelector("#include-code");
  const preview = document.querySelector("#prompt-preview");
  const intents = {
    hint: "Даяр чечимди бербей, бир багыт көрсөт. Андан соң менден кийинки кадамды сура.",
    explain: "Теманы жөнөкөй кыргызча, чакан код мисалы менен түшүндүр. Аягында түшүнгөнүмдү текшерген бир суроо бер.",
    debug: "Ката болушу мүмкүн болгон сапты түшүндүр. Адегенде анын себебин айтып, кодду өзүм оңдогонго бир багыт бер.",
    practice: "Ушул темадан эки кошумча көнүгүү түз. Ар бирине максат, мисал киргизүү жана күтүлгөн натыйжа бер. Чечимди мен сураганча жашыр.",
  };
  const build = () => {
    const extra = question.value.trim();
    preview.value = [
      `Сен ${isPython ? "Python 3" : tracks[lesson.module.track].label} боюнча сабырдуу кыргызча мугалимсиң.`,
      "Тема: " + lesson.title,
      "Максат: " + lesson.goal,
      "Тапшырма: " + lesson.task,
      intents[style.value],
      extra ? "Менин суроом: " + extra : "",
      include.checked ? (isPython ? "Менин кодум:\n" + source : "HTML:\n" + source.html + "\n\nCSS:\n" + source.css) : "",
    ].filter(Boolean).join("\n\n");
  };
  [style, question, include].forEach((field) => field.addEventListener("input", build));
  build();
  document.querySelector("#copy-prompt").addEventListener("click", async () => {
    const status = document.querySelector("#copy-status");
    try {
      await navigator.clipboard.writeText(preview.value);
      status.textContent = "Суроо көчүрүлдү. Gemini’ге чаптап жөнөт.";
    } catch {
      preview.focus();
      preview.select();
      status.textContent = "Суроо белгиленди. Ctrl + C басып көчүр.";
    }
  });
}

function stopWorker(message) {
  worker?.terminate();
  worker = undefined;
  workerReady = false;
  if (activeJob) {
    clearTimeout(activeJob.timer);
    activeJob.reject(new Error(message));
    activeJob = undefined;
  }
}

function runPython(source, cases) {
  if (activeJob) return Promise.reject(new Error("Башка программа иштеп жатат."));
  if (!worker) {
    worker = new Worker(new URL("./python-worker.js", import.meta.url));
    worker.onmessage = ({ data }) => {
      if (!activeJob) return;
      if (data.ready) {
        workerReady = true;
        clearTimeout(activeJob.timer);
        activeJob.timer = setTimeout(() => stopWorker("Код убакыт чегинен ашты. Циклдин токтоо шартын текшер."), executionTimeout);
        return;
      }
      if (data.error) {
        stopWorker("Python иштегенде ката чыкты: " + data.error);
        return;
      }
      const job = activeJob;
      activeJob = undefined;
      clearTimeout(job.timer);
      job.resolve(data.result);
    };
    worker.onerror = () => stopWorker("Python ачылган жок. Баракты жаңыртып, кайра иштетип көр.");
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => stopWorker(workerReady
      ? "Код убакыт чегинен ашты. Циклдин токтоо шартын текшер."
      : "Python жүктөлбөй калды. Кайра иштетип көр."), workerReady ? executionTimeout : runtimeLoadTimeout);
    activeJob = { resolve, reject, timer };
    worker.postMessage({ source, cases });
  });
}

const explanations = {
  SyntaxError: "Тырмакчаларды, кашааларды жана блоктун аягындагы кош чекитти текшер.",
  AssertionError: "Текшерилген шарт туура чыккан жок. Код берген маани менен күткөн маанини салыштыр.",
  IndentationError: "Блоктун саптарын бирдей өлчөмдө ичкери жылдыр.",
  NameError: "Өзгөрмө же функциянын атын текшер. Аны колдонордон мурун аныкта.",
  TypeError: "Амалга же функцияга берилген маанилердин түрүн текшер.",
  ValueError: "Маанини окуган функция күтүп жаткан форматка туура келерин текшер.",
  EOFError: "input() үчүн маалымат жетишсиз. Ар бир киргизүүнү өзүнчө сапка жаз.",
  ZeroDivisionError: "Бөлгүч нөл болуп калган жерди текшер.",
  TimeoutError: "Күтүп турган эки операция тең башталганын текшер.",
};

function outputOf(results, grading) {
  if (!grading) {
    const [result] = results;
    return `<pre>${escape([result.output, result.error].filter(Boolean).join("\n") || "Программа бүттү. Чыгарылган текст жок.")}</pre>
      ${explanations[result.errorType] ? '<p class="output-tip">' + explanations[result.errorType] + '</p>' : ""}`;
  }
  const passCount = results.filter((result) => result.passed).length;
  return `<p class="test-summary ${passCount === results.length ? "success-text" : "error-text"}">${passCount} / ${results.length} текшерүү өттү</p>
    <ul class="test-results">${results.map((result) => `<li>
      <strong class="${result.passed ? "success-text" : "error-text"}">${result.passed ? "✓" : "×"} ${escape(result.label)}</strong>
      ${!result.passed && result.inputs.length ? `<small>Киргизүү</small><pre>${escape(result.inputs.join("\n"))}</pre>` : ""}
      ${result.error ? `<pre>${escape(result.error)}</pre><small>${escape(explanations[result.errorType] || "")}</small>` : ""}
      ${result.expected !== undefined ? `<small>Күтүлгөн натыйжа</small><pre>${escape(result.expected || "(бош)")}</pre><small>Сенин натыйжаң</small><pre>${escape(result.output || "(бош)")}</pre>` : ""}
      ${result.assertion ? `<small>Тапшырмадагы ${result.assertion}-шарт аткарылган жок. ${result.output ? "Экрандагы натыйжа чыкты, бирок коддогу маанилерди да текшер." : "Функциянын жыйынтыгын же өзгөрмөлөрдүн маанисин кайра кара."}</small>` : ""}
    </li>`).join("")}</ul>`;
}

function bindEditor(exercise, { lesson = exercise, tab = "practice", example } = {}) {
  const editorField = document.querySelector("#code-editor");
  const inputField = document.querySelector("#stdin");
  const numbers = document.querySelector("#line-numbers");
  const run = document.querySelector("#run-code");
  const check = document.querySelector("#check-code");
  const stop = document.querySelector("#stop-code");
  const results = document.querySelector("#results");

  const updateNumbers = () => {
    numbers.textContent = editorField.value.split("\n").map((_, index) => index + 1).join("\n");
    numbers.scrollTop = editorField.scrollTop;
  };
  const persist = () => {
    updateNumbers();
    if (example) return;
    if (exercise) {
      updateWork(exercise.id, { code: editorField.value, inputs: inputField.value });
    } else {
      Object.assign(state, { sandbox: editorField.value, sandboxInput: inputField.value });
      save();
    }
  };
  const execute = async (grading) => {
    const source = editorField.value;
    const cases = grading ? exercise.checks : [{ inputs: inputField.value ? inputField.value.split("\n") : [] }];
    run.disabled = true;
    if (check) check.disabled = true;
    stop.hidden = false;
    results.textContent = workerReady ? "Python иштеп жатат…" : loadingMessage;
    try {
      const feedback = await runPython(source, cases);
      results.innerHTML = outputOf(feedback, grading);
      if (grading && feedback.every((result) => result.passed)) {
        updateWork(exercise.id, { passed: true });
        if (results.isConnected) refreshLessonProgress(lesson, tab);
      }
    } catch (error) {
      results.textContent = error.message;
    } finally {
      run.disabled = false;
      if (check) check.disabled = false;
      stop.hidden = true;
    }
  };

  editorField.addEventListener("input", persist);
  editorField.addEventListener("scroll", () => { numbers.scrollTop = editorField.scrollTop; });
  editorField.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (!run.disabled) execute(false);
      return;
    }
    if (event.key === "Escape" && !stop.hidden) {
      stopWorker("Иштетүү токтотулду.");
      return;
    }
    if (event.key === "Tab" && !event.shiftKey) {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      editorField.setRangeText("    ", editorField.selectionStart, editorField.selectionEnd, "end");
      persist();
    }
    if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
      const before = editorField.value.slice(0, editorField.selectionStart).split("\n").at(-1);
      const indent = before.match(/^ */)[0] + (before.trimEnd().endsWith(":") ? "    " : "");
      if (indent) {
        event.preventDefault();
        editorField.setRangeText("\n" + indent, editorField.selectionStart, editorField.selectionEnd, "end");
        persist();
      }
    }
  });
  inputField.addEventListener("input", persist);
  document.querySelector("#reset-code").addEventListener("click", () => {
    if (!confirm("Редактордогу кодду баштапкы абалга кайтаралыбы?")) return;
    editorField.value = exercise?.starter ?? example?.code ?? emptyState.sandbox;
    if (example) inputField.value = example.inputs;
    persist();
    editorField.focus();
  });
  document.querySelector("#download-code").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([editorField.value], { type: "text/x-python;charset=utf-8" }));
    const filename = exercise?.id.replace(":", "-") ?? (example ? "example" : "main");
    const anchor = Object.assign(document.createElement("a"), { href: url, download: filename + ".py" });
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  run.addEventListener("click", () => execute(false));
  check?.addEventListener("click", () => execute(true));
  stop.addEventListener("click", () => stopWorker("Иштетүү токтотулду."));
  updateNumbers();
}

const titles = { home: "Окуу панели", course: "Окуу жолу", lesson: "Сабак", lab: "Код лабораториясы", progress: "Прогресс", gemini: "Gemini жардамчысы" };

function route() {
  const [requested, id, requestedTab] = location.hash.slice(1).split("/");
  if (requested === "main-content") {
    main.focus();
    return;
  }
  const page = Object.hasOwn(titles, requested) ? requested : "home";
  if (activeJob) stopWorker("Барак алмашканда иштетүү токтотулду.");
  document.querySelector("#breadcrumb").textContent = titles[page];
  document.title = titles[page] + " · Python Lab";
  document.querySelectorAll("[data-nav]").forEach((item) => {
    const active = item.dataset.nav === (page === "lesson" ? "course" : page);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  updateHeader();
  if (page === "lesson") {
    const lesson = lessonById.get(id) || lessons[0];
    const tabs = lesson.extra ? ["read", "practice", "quiz", "extra"] : ["read", "practice", "quiz"];
    lessonPage(lesson, tabs.includes(requestedTab) ? requestedTab : "read");
  }
  if (page === "home") dashboard();
  if (page === "course") catalog(id);
  if (page === "lab") lab(id);
  if (page === "progress") showProgress();
  if (page === "gemini") gemini(id);
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
route();
