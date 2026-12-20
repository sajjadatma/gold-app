"""mflux image provider: local FLUX.2 Klein via the mflux CLIs (Apple MLX)."""

from unittest.mock import patch

import pytest

from app.providers import ai as ai_module
from app.providers.ai import AIProviderError, generate_image

_PNG = b"\x89PNG-fake-bytes"


class _Completed:
    def __init__(self, returncode: int = 0, stderr: str = ""):
        self.returncode = returncode
        self.stderr = stderr
        self.stdout = ""


def _run_writes_output(png: bytes = _PNG):
    """Fake subprocess.run that writes a PNG to the --output argument."""

    def run(argv: list[str], **kwargs):  # noqa: ARG001 - subprocess kwargs unused
        output = argv[argv.index("--output") + 1]
        with open(output, "wb") as handle:
            handle.write(png)
        return _Completed(0)

    return run


def _configure(monkeypatch, model_path: str = "/tmp/model-dir") -> None:
    monkeypatch.setattr(ai_module.settings, "AI_PROVIDER", "mflux")
    monkeypatch.setattr(ai_module.settings, "MFLUX_MODEL_PATH", model_path)


def test_generate_image_invokes_mflux_generate(monkeypatch, tmp_path) -> None:
    _configure(monkeypatch, str(tmp_path))
    calls: list[list[str]] = []

    def run(argv: list[str], **kwargs):  # noqa: ARG001 - subprocess kwargs unused
        calls.append(argv)
        return _run_writes_output()(argv)

    with (
        patch.object(ai_module.shutil, "which", return_value="/usr/local/bin/mflux-generate-flux2"),
        patch.object(ai_module.subprocess, "run", side_effect=run),
    ):
        result = generate_image("a gold ring on white", [], "1:1")

    assert result == _PNG
    argv = calls[0]
    assert "mflux-generate-flux2" in argv[0]
    assert "--model" in argv and argv[argv.index("--model") + 1] == str(tmp_path)
    # A local path needs the base family named explicitly.
    assert "--base-model" in argv
    assert argv[argv.index("--base-model") + 1] == "flux2-klein-4b"
    assert "--width" in argv and "--height" in argv
    assert "--steps" in argv and argv[argv.index("--steps") + 1] == "4"


def test_edit_invokes_mflux_generate_edit_with_sources(
    monkeypatch, tmp_path
) -> None:
    _configure(monkeypatch, str(tmp_path))
    calls: list[list[str]] = []
    staged: dict[str, bytes] = {}
    source = b"\x89PNG-source-bytes"

    def run(argv: list[str], **kwargs):  # noqa: ARG001 - subprocess kwargs unused
        calls.append(argv)
        image_path = argv[argv.index("--image-paths") + 1]
        with open(image_path, "rb") as handle:
            staged[image_path] = handle.read()
        return _run_writes_output()(argv)

    with (
        patch.object(ai_module.shutil, "which", return_value="/usr/local/bin/mflux-generate-flux2-edit"),
        patch.object(ai_module.subprocess, "run", side_effect=run),
    ):
        result = generate_image("same ring on marble", [source], "1:1")

    assert result == _PNG
    argv = calls[0]
    assert "mflux-generate-flux2-edit" in argv[0]
    assert argv[argv.index("--base-model") + 1] == "flux2-klein-4b"
    assert list(staged.values()) == [source]


def test_missing_binary_raises_provider_error(monkeypatch, tmp_path) -> None:
    _configure(monkeypatch, str(tmp_path))
    with patch.object(ai_module.shutil, "which", return_value=None):
        with pytest.raises(AIProviderError, match="mflux"):
            generate_image("a gold ring", [], "1:1")


def test_missing_model_path_raises_provider_error(monkeypatch) -> None:
    monkeypatch.setattr(ai_module.settings, "AI_PROVIDER", "mflux")
    monkeypatch.setattr(ai_module.settings, "MFLUX_MODEL_PATH", None)
    with pytest.raises(AIProviderError, match="MFLUX_MODEL_PATH"):
        generate_image("a gold ring", [], "1:1")


def test_nonzero_exit_raises_provider_error(monkeypatch, tmp_path) -> None:
    _configure(monkeypatch, str(tmp_path))

    def run(argv: list[str], **kwargs):  # noqa: ARG001 - args unused on failure
        return _Completed(returncode=1, stderr="out of memory")

    with (
        patch.object(ai_module.shutil, "which", return_value="/usr/local/bin/mflux-generate-flux2"),
        patch.object(ai_module.subprocess, "run", side_effect=run),
    ):
        with pytest.raises(AIProviderError, match="out of memory"):
            generate_image("a gold ring", [], "1:1")


