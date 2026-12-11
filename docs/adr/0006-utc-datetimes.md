# 0006 UTC datetimes with a Z suffix

API datetimes are serialised as UTC ending in `Z` (`UtcDatetime` in `api/schemas/base.py`). The generated zod schema uses `z.iso.datetime()`, which rejects offsets such as `+01:00`.
