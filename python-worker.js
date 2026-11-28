importScripts("./vendor/pyodide.js");

let runtime;
let execute;

async function initialize() {
  const response = await fetch("./runner.py");
  if (!response.ok) throw new Error("runner.py could not load");
  const localIndex = new URL("./vendor/", self.location.href).href;
  runtime = await loadPyodide({ indexURL: localIndex });
  await runtime.loadPackage("sqlite3");
  const dict = runtime.globals.get("dict");
  const scope = dict();
  dict.destroy();
  try {
    runtime.runPython(await response.text(), { globals: scope });
    execute = scope.get("run_request");
  } finally {
    scope.destroy();
  }
}

self.onmessage = async ({ data }) => {
  try {
    if (!execute) {
      await initialize();
      self.postMessage({ ready: true });
    }
    const job = execute(JSON.stringify(data));
    try {
      const result = JSON.parse(await job);
      self.postMessage({ result });
    } finally {
      job.destroy();
    }
  } catch (error) {
    self.postMessage({ error: String(error).slice(0, 6000) });
  }
};
