import pytest

from email_agent.utils.vector_math import cosine


def test_the_same_direction_scores_one() -> None:
    assert cosine([1.0, 2.0], [2.0, 4.0]) == pytest.approx(1.0)


def test_perpendicular_vectors_score_zero() -> None:
    assert cosine([1.0, 0.0], [0.0, 1.0]) == pytest.approx(0.0)


def test_different_lengths_or_zero_vectors_score_zero() -> None:
    assert cosine([1.0], [1.0, 2.0]) == 0.0
    assert cosine([0.0, 0.0], [1.0, 1.0]) == 0.0
    assert cosine([], []) == 0.0
