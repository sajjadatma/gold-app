import json
import sys

import numpy as np
import pytest

from app.modules.generations import photo
from scripts import evaluate_dinov3 as bench


def test_offline_grid_and_final(tmp_path, monkeypatch, capsys):
    source = tmp_path / "source.png"
    source.write_bytes(photo.png(bench.chain(11)))
    grid = tmp_path / "grid.png"
    grid.write_bytes(photo.png(bench.chain(10).resize((600, 600))))
    seen = []

    def extract(image, _):
        seen.append(image.size)
        vector = np.array([1.0, 0.0])
        return vector, vector, vector[None], np.array([0])

    monkeypatch.setattr(bench.fidelity, "extract", extract)
    monkeypatch.setattr(
        sys,
        "argv",
        [
            "evaluate",
            str(tmp_path),
            "--source",
            str(source),
            "--grid",
            str(grid),
            "--final",
            str(source),
        ],
    )
    bench.main()
    result = json.loads(capsys.readouterr().out)
    assert seen.count((200, 200)) == 9
    assert len(result["grids"][0]) == 9
    assert result["finals"] == [result["controls"]["same"]]
    assert set(result["isolated"]) == {"10", "11", "12"}
    assert result["controls"]["same"]["forward"] == 1
    assert result["controls"]["same"]["weak_matches"] == 0


def test_source_required(monkeypatch):
    monkeypatch.setattr(sys, "argv", ["evaluate", "model", "--grid", "sheet.png"])
    with pytest.raises(SystemExit) as error:
        bench.main()
    assert error.value.code == 2
