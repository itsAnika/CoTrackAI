import pytest

import train


@pytest.fixture(scope="session", autouse=True)
def trained_model():
    """Make sure model/forecast_model.joblib exists and matches the current code before the API loads it."""
    return train.run()
