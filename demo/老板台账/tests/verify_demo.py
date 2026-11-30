#!/usr/bin/env python3
"""兼容验证入口：转调 22 套全量回归 verify_ledger_all.py。"""
import sys
from pathlib import Path

TESTS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(TESTS_DIR))
import verify_ledger_all  # noqa: E402


if __name__ == "__main__":
    verify_ledger_all.main()
