from collections.abc import Hashable, Sequence

from email_agent.constants.limits import RRF_CONSTANT


def fuse[Key: Hashable](rankings: Sequence[Sequence[Key]]) -> dict[Key, float]:
    fused: dict[Key, float] = {}
    for ranking in rankings:
        for rank, key in enumerate(ranking):
            fused[key] = fused.get(key, 0.0) + 1 / (RRF_CONSTANT + rank + 1)
    return fused
