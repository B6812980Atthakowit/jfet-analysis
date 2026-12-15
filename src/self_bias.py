"""N-channel JFET self-bias DC analysis.

Units contract:
- I_DSS, I_DQ: mA
- V_P, V_GSQ, V_DD, V_S, V_D, V_DS: V
- R_D, R_S: kOhm

Self-bias relations (gate grounded, I_G ~ 0):
- V_G ~ 0 V
- V_S = I_D * R_S
- V_GS = -I_D * R_S
- V_D = V_DD - I_D * R_D
- V_DS = V_DD - I_D * (R_D + R_S)

Shockley (valid when V_P <= V_GS <= 0, V_P < 0):
- I_D = I_DSS * (1 - V_GS / V_P)^2
"""

from __future__ import annotations

from typing import Dict


def _is_number(value: object) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def validate_self_bias_params(
    vdd_v: object,
    rd_kohm: object,
    rs_kohm: object,
    idss_ma: object,
    vp_v: object,
) -> Dict[str, object]:
    checks = [
        ("V_DD", vdd_v, "V"),
        ("R_D", rd_kohm, "kOhm"),
        ("R_S", rs_kohm, "kOhm"),
        ("I_DSS", idss_ma, "mA"),
        ("V_P", vp_v, "V"),
    ]
    for name, val, unit in checks:
        if not _is_number(val):
            return {"ok": False, "status": "invalid_input", "message": f"{name} must be a number ({unit})."}

    vdd = float(vdd_v)
    rd = float(rd_kohm)
    rs = float(rs_kohm)
    idss = float(idss_ma)
    vp = float(vp_v)

    if vdd <= 0:
        return {"ok": False, "status": "invalid_input", "message": "V_DD must be > 0 V."}
    if rd < 0:
        return {"ok": False, "status": "invalid_input", "message": "R_D must be >= 0 kOhm."}
    if rs <= 0:
        return {"ok": False, "status": "invalid_input", "message": "R_S must be > 0 kOhm for self-bias."}
    if idss <= 0:
        return {"ok": False, "status": "invalid_input", "message": "I_DSS must be > 0 mA."}
    if vp >= 0:
        return {
            "ok": False,
            "status": "invalid_input",
            "message": "V_P must be negative for an N-channel JFET in this lab (V_P < 0).",
        }
    return {"ok": True, "status": "valid", "message": "OK"}


def shockley_id_ma(idss_ma: float, vp_v: float, vgs_v: float) -> float:
    """Shockley drain current (mA). Assumes valid range."""
    return idss_ma * (1.0 - (vgs_v / vp_v)) ** 2


def _bias_line_id_ma(vgs_v: float, rs_kohm: float) -> float:
    """Self-bias line: V_GS = -I_D*R_S => I_D = -V_GS/R_S."""
    return -vgs_v / rs_kohm


def _f(vgs_v: float, idss_ma: float, vp_v: float, rs_kohm: float) -> float:
    """Difference function: shockley_id - bias_line_id. Root => Q-point."""
    return shockley_id_ma(idss_ma, vp_v, vgs_v) - _bias_line_id_ma(vgs_v, rs_kohm)


def solve_self_bias_qpoint(
    vdd_v: object,
    rd_kohm: object,
    rs_kohm: object,
    idss_ma: object,
    vp_v: object,
    tol_v: float = 1e-9,
    max_iter: int = 200,
) -> Dict[str, object]:
    """Solve N-channel JFET self-bias Q-point.

    Returns dict with computed values and status.
    """
    check = validate_self_bias_params(vdd_v, rd_kohm, rs_kohm, idss_ma, vp_v)
    if not check["ok"]:
        return {"ok": False, "status": check["status"], "message": check["message"]}

    vdd = float(vdd_v)
    rd = float(rd_kohm)
    rs = float(rs_kohm)
    idss = float(idss_ma)
    vp = float(vp_v)

    # Search physical V_GS range: [VP, 0]
    lo = vp
    hi = 0.0
    f_lo = _f(lo, idss, vp, rs)  # at VP: shockley gives 0, line gives -VP/RS > 0 => f_lo = -(-VP/RS) = VP/RS? Wait
    # At VGS=VP (negative): shockley = IDSS*(1-1)^2 = 0. bias line ID = -VP/RS. Since VP negative, -VP positive.
    # So f_lo = 0 - (-VP/RS) = VP/RS. VP negative, RS positive => f_lo negative.
    f_hi = _f(hi, idss, vp, rs)
    # At VGS=0: shockley = IDSS. bias line = 0. f_hi = IDSS > 0.

    root_vgs = None
    if abs(f_lo) <= tol_v:
        root_vgs = lo
    elif abs(f_hi) <= tol_v:
        root_vgs = hi
    elif f_lo * f_hi > 0:
        # No sign change in [VP,0] (unexpected for normal self-bias, but handle safely)
        root_vgs = None
    else:
        a, b = lo, hi
        fa, fb = f_lo, f_hi
        for _ in range(max_iter):
            mid = (a + b) / 2.0
            fm = _f(mid, idss, vp, rs)
            if abs(fm) <= tol_v or (b - a) / 2.0 <= tol_v:
                root_vgs = mid
                break
            if fa * fm < 0:
                b, fb = mid, fm
            else:
                a, fa = mid, fm
        if root_vgs is None:
            root_vgs = (a + b) / 2.0

    if root_vgs is None:
        return {
            "ok": False,
            "status": "warning_model_not_applicable",
            "message": "No physical Q-point found in V_P <= V_GS <= 0 for the given parameters.",
        }

    vgsq = float(root_vgs)
    idq = shockley_id_ma(idss, vp, vgsq)
    # Also consistent with line: idq_line = -vgsq/rs (should match closely)
    idq_line = _bias_line_id_ma(vgsq, rs)
    # Use average for tiny numerical mismatch, but they should be nearly equal
    idq_calc = (idq + idq_line) / 2.0

    vs = idq_calc * rs
    vd = vdd - idq_calc * rd
    vds = vd - vs
    # Equivalent direct formula: vdd - idq*(rd+rs)
    vds_direct = vdd - idq_calc * (rd + rs)

    # Physical range checks
    in_physical_vgs_range = (vp - 1e-9) <= vgsq <= (0.0 + 1e-9)
    saturation_ok = vds >= (vgsq - vp - 1e-9)

    result: Dict[str, object] = {
        "ok": True,
        "status": "valid",
        "message": "Q-point found in valid physical range.",
        "inputs": {"V_DD_V": vdd, "R_D_kohm": rd, "R_S_kohm": rs, "I_DSS_mA": idss, "V_P_V": vp},
        "q_point": {
            "I_DQ_mA": idq_calc,
            "V_GSQ_V": vgsq,
            "V_S_V": vs,
            "V_D_V": vd,
            "V_DS_V": vds,
            "V_DS_direct_V": vds_direct,
        },
        "checks": {
            "physical_vgs_range": in_physical_vgs_range,
            "saturation_condition": saturation_ok,
            "saturation_limit_V": vgsq - vp,
        },
    }

    if not in_physical_vgs_range:
        result["status"] = "warning_model_not_applicable"
        result["message"] = "Computed V_GS is outside physical range V_P <= V_GS <= 0."
        return result

    if not saturation_ok:
        result["status"] = "warning_model_not_applicable"
        result["message"] = (
            "Q-point violates saturation condition (V_DS < V_GS - V_P). "
            "Shockley/saturation model is not applicable; result is not a trustworthy Q-point."
        )
        return result

    return result
