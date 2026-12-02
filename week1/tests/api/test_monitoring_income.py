"""Raw income is visible to the monitor when the scoring schema omits it."""

import json

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from api.bundle import Bundle
from api.main import STATE, app


@pytest.mark.parametrize("override", [None, 45_000])
def test_predict_logs_income_without_scoring_it(monkeypatch, capsys, override):
    class RatioModel:
        def predict_proba(self, row):
            assert row.columns.tolist() == ["CREDIT_INCOME_RATIO"]
            expected_ratio = 2.0 if override is None else 4.0
            assert row["CREDIT_INCOME_RATIO"].iloc[0] == expected_ratio
            return np.array([[0.9, 0.1]])

    store = pd.DataFrame(
        {"AMT_INCOME_TOTAL": [90_000], "AMT_CREDIT": [180_000], "CREDIT_INCOME_RATIO": [2.0]},
        index=[100001],
    )
    bundle = Bundle(
        model=RatioModel(),
        info={"version": "1", "threshold": 0.085, "features": ["CREDIT_INCOME_RATIO"]},
        store=store,
        source="test",
    )
    monkeypatch.setitem(STATE, "bundle", bundle)
    request = {"SK_ID_CURR": 100001}
    if override is not None:
        request["AMT_INCOME_TOTAL"] = override

    answer = TestClient(app).post("/predict", json=request)

    assert answer.status_code == 200
    record = json.loads(capsys.readouterr().out)
    assert record["features"]["AMT_INCOME_TOTAL"] == (90_000 if override is None else override)
    assert store.loc[100001, "AMT_INCOME_TOTAL"] == 90_000
