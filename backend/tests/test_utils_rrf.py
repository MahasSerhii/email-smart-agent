from email_agent.utils.rrf import fuse


def test_an_item_ranked_high_in_both_lists_wins() -> None:
    fused = fuse([["a", "b", "c"], ["b", "a", "d"]])
    assert max(fused, key=lambda key: fused[key]) in {"a", "b"}
    assert fused["a"] > fused["c"]
    assert fused["b"] > fused["d"]


def test_an_item_in_one_list_still_gets_a_score() -> None:
    assert fuse([["a"], []])["a"] > 0


def test_no_lists_give_no_scores() -> None:
    assert fuse([]) == {}
