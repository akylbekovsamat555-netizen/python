let runtime;
let execute;

async function initialize() {
  const runnerUrl = new URL("./runner.py", self.location.href);
  const indexUrl = new URL("./vendor/", self.location.href);
  const response = await fetch(runnerUrl);
  if (!response.ok) throw new Error(`runner.py жүктөлгөн жок (HTTP ${response.status}). web папкасы толук жүктөлгөнүн текшер.`);
  try {
    importScripts(new URL("pyodide.js", indexUrl).href);
    runtime = await loadPyodide({ indexURL: indexUrl.href });
    await runtime.loadPackage("sqlite3");
    runtime.runPython("import sqlite3");
  } catch (error) {
    throw new Error("Python файлдары жүктөлгөн жок. web/vendor папкасын толугу менен жүктө.\n" + error.message);
  }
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
