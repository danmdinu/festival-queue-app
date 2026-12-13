from __future__ import annotations

import pytest

from tests.helpers import SETTING_ENV


@pytest.fixture(autouse=True)
def _clear_vision_env(monkeypatch: pytest.MonkeyPatch) -> None:
    for key in SETTING_ENV:
        monkeypatch.delenv(key, raising=False)
