"""The web UI's tooltips (web/tooltip.js): Node tests, run from pytest.

The engine's maths and text rules, and a check that every tooltip the pages can show has a
Russian string in web/i18n.js (the tests are in tests/js/). Skipped where there is no Node.

Node's exit code alone is not trusted. When a whole group of tests fails to run (its callback
throws), Node reports the group as failed and counts none of the tests in it as failed: "# fail"
says 0. Nor does the exit code always tell: Node 22 exits with 0 when the callback throws before
any test of the group is registered (Node 18 and 20 exit with 1). The report is read as well.
"""
import re
import shutil
import subprocess
from pathlib import Path

import pytest

JS = Path(__file__).parent / "js"
node = shutil.which("node")
MIN_TESTS = 20   # there are more: fewer means some were never run


def problems(report):
    """What Node's TAP report says did not pass, one line each."""
    bad = [line.strip() for line in report.splitlines() if re.match(r"\s*not ok", line)]
    m = re.search(r"^# tests (\d+)$", report, re.M)
    ran = int(m.group(1)) if m else 0
    if ran < MIN_TESTS:
        bad.append(f"only {ran} test{'s' if ran != 1 else ''} ran")
    return bad


@pytest.mark.skipif(not node, reason="Node.js is not installed")
def test_tooltips():
    files = sorted(str(f) for f in JS.glob("*.test.js"))
    assert files, "no test files in tests/js"
    # A minute at most: they take a few seconds, a hang should not take the whole run with it.
    # Node writes UTF-8 (the texts are Russian too): read it as that, on a Windows of another code page as well.
    cmd = [node, "--test", "--test-reporter=tap", *files]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60)
    report = r.stdout + r.stderr
    bad = problems(r.stdout)
    assert r.returncode == 0 and not bad, "\n".join(bad) + "\n" + report
