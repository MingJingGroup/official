"""离线回归。运行 python3 tests/download/run.py，设置 LARGE=1 可测试约 130 MiB 的合成包。

需要 Python 3.10+ 和 Node.js 22.13+。所有生成文件都留在临时目录内。
"""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent


def main():
    with tempfile.TemporaryDirectory(prefix="mj-download-") as directory:
        tmp = Path(directory)
        fixture = tmp / "fixture"
        fixture.mkdir()
        (tmp / "tests").mkdir()
        (tmp / "package.json").write_text('{"type":"module"}', encoding="utf-8")
        for name in ("member.js", "mj-transfer.js", "pack.js"):
            shutil.copyfile(ROOT / name, tmp / name)
            if name != "pack.js":
                shutil.copyfile(ROOT / name, fixture / name)
        source = (tmp / "pack.js").read_text(encoding="utf-8")
        manifest = source.split("// FILE LIST", 1)[1].split("const manifest=", 1)[1]
        names = json.loads(manifest.strip().rstrip(";"))
        (fixture / "names.json").write_text(json.dumps(names), encoding="utf-8")
        for name in ("network.test.mjs", "pack.test.mjs", "zipcheck.py"):
            shutil.copyfile(HERE / name, tmp / "tests" / name)
        subprocess.run(
            ["node", "--test", "tests/network.test.mjs", "tests/pack.test.mjs"],
            cwd=tmp, check=True, env={**os.environ, "PYTHON": sys.executable, "PYTHONUTF8": "1"},
        )


if __name__ == "__main__":
    main()
