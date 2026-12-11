from pathlib import Path

UTILS = Path(__file__).resolve().parents[1] / "src" / "email_agent" / "utils"
TESTS = Path(__file__).resolve().parent
COVERED_BY: dict[str, str] = {
    "calendar_util": "test_utils_calendar",
    "injection_detector": "test_utils_injection",
    "cost": "test_utils_misc",
    "eml_parser": "test_utils_eml_parser",
    "eval_data": "test_evaluation",
    "prompt_hash": "test_utils_misc",
    "token_counter": "test_utils_misc",
}


def test_every_util_has_a_test_file() -> None:
    missing = []
    for module in sorted(UTILS.glob("*.py")):
        if module.stem == "__init__":
            continue
        test_name = COVERED_BY.get(module.stem, f"test_utils_{module.stem.replace('_util', '')}")
        if not (TESTS / f"{test_name}.py").exists():
            missing.append(module.name)
    assert missing == []
