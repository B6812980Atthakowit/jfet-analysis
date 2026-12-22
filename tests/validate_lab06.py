"""Independent Lab 06 validation (Python, standard library only).

Reads the shared case presets from web/cases.js and solves each bias circuit
in the I_D domain (a different algebraic parameterisation from fet_engine.js,
which solves in the V_GS domain) so the two implementations cross-check each other.

Usage (from repo root):
    py -3 tests/validate_lab06.py

Writes: outputs/lab06_validation_report.md
"""

from __future__ import annotations

import json
import math
import pathlib
import sys
from typing import Dict, List, Optional

ROOT = pathlib.Path(__file__).resolve().parents[1]
CASES_JS = ROOT / "web" / "cases.js"
REPORT = ROOT / "outputs" / "lab06_validation_report.md"

EPS = 1e-9
EXPECTED = {
    "EE01": (2.0, -2.0, 11.0),
    "EE02": (2.0, -2.0, 9.0),
    "EE03": (4.12701665, -1.12701665, 6.74596669),
    "EE04": (12.5, 1.0, 8.75),
    "EE05": (2.0, -2.0, 12.0),
    "EE06": (11.26602828, 0.74679434, 7.11378021),
    "EE07": (4.0, 4.0, 7.0),
    "EE08": (2.0, 4.0, 10.0),
    "EE09": (4.0, 4.0, 4.0),
}


def load_cases() -> List[Dict]:
    text = CASES_JS.read_text(encoding="utf-8")
    marker = "window.LAB06_CASES = "
    start = text.index(marker) + len(marker)
    data, _ = json.JSONDecoder().raw_decode(text[start:].lstrip())
    return data


def device_current(device: str, p: Dict, vgs: float) -> Optional[float]:
    """Transfer current (mA) or None when V_GS is outside the device model."""
    if device in ("jfet", "dmosfet"):
        if vgs <= p["vp"] + EPS:
            return 0.0
        if device == "jfet" and vgs > EPS:
            return None
        return p["idss"] * (1.0 - vgs / p["vp"]) ** 2
    if vgs <= p["vt"] + EPS:
        return 0.0
    return p["k"] * (vgs - p["vt"]) ** 2


def bias_line(bias: str, p: Dict):
    """Return (A, B) for V_GS = A - I_D*B, or None for fixed bias."""
    if bias == "fixed":
        return None
    if bias == "self":
        return 0.0, p["rs"]
    if bias == "divider":
        return p["vdd"] * p["r2"] / (p["r1"] + p["r2"]), p["rs"]
    return p["vdd"], p["rd"] + p["rs"]  # drain-to-gate feedback


def solve_quadratic(a: float, b: float, c: float) -> List[float]:
    if abs(a) < 1e-14:
        return [] if abs(b) < 1e-14 else [-c / b]
    disc = b * b - 4 * a * c
    if disc < -1e-8 * max(1.0, b * b, abs(4 * a * c)):
        return []
    s = math.sqrt(max(0.0, disc))
    return [(-b - s) / (2 * a), (-b + s) / (2 * a)]


def nodes(bias: str, p: Dict, idq: float, ab) -> Dict[str, float]:
    vs = idq * p["rs"]
    vd = p["vdd"] - idq * p["rd"]
    if bias == "fixed":
        vg = p["vg"]
    elif bias == "self":
        vg = 0.0
    elif bias == "divider":
        vg = ab[0]
    else:
        vg = vd  # feedback: I_G ~ 0 -> V_G ~ V_D
    vgs = vg - vs
    vds = vd - vs
    return {"idq": idq, "vg": vg, "vs": vs, "vd": vd, "vgsq": vgs, "vdsq": vds}


def analyze(case: Dict, patch: Optional[Dict] = None) -> Dict:
    device = case["device"]
    bias = case["bias"]
    p = dict(case["params"])
    if patch:
        p.update(patch)
    ab = bias_line(bias, p)
    voff = p["vt"] if device == "emosfet" else p["vp"]

    # Cutoff self-consistency at I_D = 0
    vgs_zero = p["vg"] if ab is None else ab[0]
    if device_current(device, p, vgs_zero) == 0.0:
        q = nodes(bias, p, 0.0, ab)
        return {"status": "cutoff", "q": q, "sat_ok": True, "limit": q["vgsq"] - voff, "residual": 0.0}

    # Solve in the I_D domain: I_D = G (C + D*I_D)^2
    candidates: List[Dict] = []
    if ab is None:
        idq = device_current(device, p, p["vg"])
        if idq is None or idq <= EPS:
            return {"status": "no_physical_root", "q": None, "sat_ok": False, "limit": None, "residual": None}
        q = nodes(bias, p, idq, ab)
        candidates.append({"q": q, "residual": 0.0})
    else:
        A, B = ab
        if device == "emosfet":
            G, C, D = p["k"], A - p["vt"], -B
        else:
            G, C, D = p["idss"], (p["vp"] - A) / p["vp"], B / p["vp"]
        qa, qb, qc_local = G * D * D, 2 * G * C * D - 1.0, G * C * C
        for idq in solve_quadratic(qa, qb, qc_local):
            if idq <= EPS:
                continue
            vgs = A - B * idq
            if device == "jfet" and vgs > EPS:
                continue
            if device == "emosfet" and vgs <= p["vt"] + EPS:
                continue
            if device in ("jfet", "dmosfet") and vgs < p["vp"] - EPS:
                continue
            id_dev = device_current(device, p, vgs)
            if id_dev is None:
                continue
            residual = abs(id_dev - idq)
            if residual > 1e-6 * max(1.0, idq):
                continue
            q = nodes(bias, p, idq, ab)
            candidates.append({"q": q, "residual": residual})

    if not candidates:
        return {"status": "no_physical_root", "q": None, "sat_ok": False, "limit": None, "residual": None}

    def region_ok(cand: Dict) -> bool:
        q = cand["q"]
        limit = q["vgsq"] - voff
        return q["vdsq"] >= limit - EPS

    passing = [c for c in candidates if region_ok(c)]
    chosen = passing[0] if passing else candidates[0]
    q = chosen["q"]
    limit = q["vgsq"] - voff
    return {
        "status": "valid" if passing else "warning_model_not_applicable",
        "q": q,
        "sat_ok": bool(passing),
        "limit": limit,
        "residual": chosen["residual"],
    }


def close(a: float, b: float, tol: float = 1e-3) -> bool:
    return abs(a - b) <= tol


def main() -> int:
    cases = {c["code"]: c for c in load_cases()}
    rows: List[Dict] = []
    report_lines: List[str] = [
        "# Lab 06 — Independent Python Validation Report",
        "",
        "Generated by `py -3 tests/validate_lab06.py` (standard library only).",
        "Solving in the **I_D domain** to cross-check `web/fet_engine.js` (V_GS domain).",
        "",
        "| Check | Status | Observed | Expected | Result |",
        "|---|---|---|---|---|",
    ]

    def record(name: str, passed: bool, observed: str, expected: str) -> None:
        rows.append({"name": name, "pass": passed})
        report_lines.append(
            f"| {name} | {'PASS' if passed else 'FAIL'} | {observed} | {expected} | "
            f"{'PASS' if passed else 'FAIL'} |"
        )

    for code in sorted(EXPECTED):
        c = cases[code]
        r = analyze(c)
        q = r["q"]
        exp = EXPECTED[code]
        ok = (
            r["status"] == "valid"
            and q is not None
            and close(q["idq"], exp[0])
            and close(q["vgsq"], exp[1])
            and close(q["vdsq"], exp[2])
            and r["sat_ok"]
        )
        # Independent KVL check
        p = c["params"]
        ok_kvl = q is not None and close(q["vdsq"], p["vdd"] - q["idq"] * (p["rd"] + p["rs"]), 1e-6)
        obs = (
            f"I_DQ={q['idq']:.6f} mA, V_GSQ={q['vgsq']:.6f} V, V_DSQ={q['vdsq']:.6f} V"
            if q else r["status"]
        )
        exp_s = f"I_DQ={exp[0]:.4f} mA, V_GSQ={exp[1]:.4f} V, V_DSQ={exp[2]:.4f} V, valid"
        record(code + " (" + c["title"] + ")", ok and ok_kvl, obs + f" [region limit={r['limit']:.4f} V]", exp_s)

    # Sensitivity / model-limit cross-checks
    checks = [
        ("EE02 R_S 1→1.5 kΩ", "EE02", {"rs": 1.5},
         lambda r: r["status"] == "valid" and close(r["q"]["idq"], 1.5086, 2e-3)
         and r["q"]["idq"] < EXPECTED["EE02"][0]),
        ("EE02 V_DD=6 V (Region fail)", "EE02", {"vdd": 6.0},
         lambda r: r["status"] == "warning_model_not_applicable" and close(r["q"]["vdsq"], 0.0)),
        ("EE07 V_G=1.5 V (Cutoff)", "EE07", {"vg": 1.5},
         lambda r: r["status"] == "cutoff" and close(r["q"]["idq"], 0.0)),
        ("EE08 R₁=1000 kΩ (Cutoff)", "EE08", {"r1": 1000.0},
         lambda r: r["status"] == "cutoff" and r["q"]["vg"] < cases["EE08"]["params"]["vt"]),
        ("EE04 V_G=−5 V (d-MOS Cutoff)", "EE04", {"vg": -5.0},
         lambda r: r["status"] == "cutoff" and close(r["q"]["idq"], 0.0)),
    ]
    for name, code, patch, predicate in checks:
        r = analyze(cases[code], patch)
        q = r["q"]
        obs = (r["status"] + (f", I_DQ={q['idq']:.4f} mA, V_DSQ={q['vdsq']:.4f} V" if q else ""))
        record(name, predicate(r), obs, "ตามสมการและข้อกำหนด Region/Cutoff")

    passed = sum(1 for r in rows if r["pass"])
    report_lines.append("")
    report_lines.append(f"**Summary: {passed}/{len(rows)} PASS**")
    report_lines.append("")
    report_lines.append("ดูรายละเอียดการคำนวณมือและการตีความทางวิศวกรรมใน `docs/lab06_validation.md`")

    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text("\n".join(report_lines) + "\n", encoding="utf-8")

    # Console output is ASCII-only (avoids Windows cp874/UTF-8 mismatch); full Thai report is written to file.
    for r in rows:
        name = r["name"].encode("ascii", "replace").decode("ascii")
        print(f"[{'PASS' if r['pass'] else 'FAIL'}] {name}")
    print(f"Summary: {passed}/{len(rows)} PASS -> {REPORT.relative_to(ROOT).as_posix()}")
    return 0 if passed == len(rows) else 1


if __name__ == "__main__":
    raise SystemExit(main())
