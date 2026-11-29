import ast
import asyncio
import io
import json
import os
import sqlite3
import sys
import tempfile
import traceback
from contextlib import redirect_stderr, redirect_stdout
from inspect import CO_COROUTINE
from types import ModuleType


class Output(io.StringIO):
    limit = 16000

    def write(self, text):
        if self.tell() + len(text) > self.limit:
            super().write(text[: max(0, self.limit - self.tell())])
            raise RuntimeError("Output limit reached (16,000 characters)")
        return super().write(text)


def raises(error_type, function, *args):
    try:
        function(*args)
    except error_type:
        return True
    return False


async def exercise_async(function):
    log = []
    release_first = asyncio.Event()

    async def first():
        log.append("first-start")
        await release_first.wait()
        log.append("first-done")
        return 1

    async def second():
        log.append("second-start")
        log.append("second-done")
        release_first.set()
        return 2

    result = await asyncio.wait_for(function(first, second), timeout=0.8)
    return result, log


def exercise_sql(function):
    with sqlite3.connect(":memory:") as database:
        database.execute("CREATE TABLE scores (name TEXT, score INTEGER)")
        database.executemany(
            "INSERT INTO scores VALUES (?, ?)",
            [("Сезим", 9), ("Айжан", 9), ("Бакыт", 11), ("Нур", 8)],
        )

        class TrackedDatabase:
            def __init__(self):
                self.parameters = []

            def execute(self, query, parameters=()):
                self.parameters.append(tuple(parameters))
                return database.execute(query, parameters)

        tracked = TrackedDatabase()
        result = tuple(function(tracked, minimum) for minimum in (9, 10, 12))
        if tracked.parameters != [(9,), (10,), (12,)]:
            raise AssertionError("Pass minimum as a SQL parameter: (minimum,)")
        return result


def describe_error(error):
    summary = traceback.TracebackException.from_exception(error)
    summary.stack = traceback.StackSummary.from_list(
        [frame for frame in summary.stack if frame.filename == "main.py"]
    )
    return "".join(summary.format()).strip()[-5000:]


async def evaluate(code, env):
    result = eval(code, env)
    if code.co_flags & CO_COROUTINE:
        return await result
    return result


async def run_case(source, case):
    output = Output()
    inputs = case.get("inputs", [])
    original_stdin = sys.stdin
    original_directory = os.getcwd()
    name = "course_work" if case.get("mode") == "import" else "__main__"
    previous = sys.modules.get(name)
    module = ModuleType(name)
    module.__file__ = "main.py"
    env = module.__dict__
    env.update(
        raises=raises,
        exercise_async=exercise_async,
        exercise_sql=exercise_sql,
        __source__=source,
    )
    sys.modules[name] = module
    result = {"label": case.get("label"), "passed": True, "inputs": inputs}
    try:
        with tempfile.TemporaryDirectory() as folder:
            os.chdir(folder)
            try:
                sys.stdin = io.StringIO("".join(value + "\n" for value in inputs))
                with redirect_stdout(output), redirect_stderr(output):
                    program = compile(source, "main.py", "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
                    await evaluate(program, env)
                    for index, assertion in enumerate(case.get("assertions", []), start=1):
                        expression = compile(assertion, "<exercise>", "eval", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
                        if not await evaluate(expression, env):
                            result.update(passed=False, assertion=index)
                            break
            finally:
                os.chdir(original_directory)
                sys.stdin = original_stdin
    except BaseException as error:
        result.update(passed=False, error=describe_error(error), errorType=type(error).__name__)
    finally:
        if previous is None:
            sys.modules.pop(name, None)
        else:
            sys.modules[name] = previous

    result["output"] = output.getvalue()
    expected = case.get("expected")
    if expected is not None and result["passed"] and output.getvalue().strip() != expected.strip():
        result.update(passed=False, expected=expected)
    return result


async def run_request(payload):
    request = json.loads(payload)
    results = []
    for case in request["cases"]:
        results.append(await run_case(request["source"], case))
    return json.dumps(results, ensure_ascii=False)
