"""JFET transfer characteristic model (N-channel, Shockley equation).

Units contract:
- I_DSS, I_D: mA
- V_P, V_GS: V

Model scope (Lab 05):
- N-channel JFET
- Shockley equation: I_D = I_DSS * (1 - V_GS / V_P)^2
- Valid range for equation: V_P <= V_GS <= 0 and V_P < 0
- V_GS <= V_P -> cutoff (I_D = 0 mA)
- V_GS > 0 -> outside this lab's model scope (invalid for this model)
"""

from __future__ import annotations

from typing import Dict, List


def _is_number(value: object) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def validate_transfer_params(idss_ma: object, vp_v: object) -> Dict[str, object]:
    """Validate device parameters for transfer characteristic."""
    if not _is_number(idss_ma):
        return {"ok": False, "status": "invalid_input", "message": "I_DSS must be a number (mA)."}
    if not _is_number(vp_v):
        return {"ok": False, "status": "invalid_input", "message": "V_P must be a number (V)."}
    if idss_ma <= 0:
        return {"ok": False, "status": "invalid_input", "message": "I_DSS must be > 0 mA."}
    if vp_v >= 0:
        return {
            "ok": False,
            "status": "invalid_input",
            "message": "V_P must be negative for an N-channel JFET in this lab (V_P < 0).",
        }
    return {"ok": True, "status": "valid", "message": "OK"}


def validate_vgs(vgs_v: object, vp_v: float) -> Dict[str, object]:
    """Validate V_GS against model scope."""
    if not _is_number(vgs_v):
        return {"ok": False, "status": "invalid_input", "message": "V_GS must be a number (V)."}
    if vgs_v > 0:
        return {
            "ok": False,
            "status": "invalid_input",
            "message": "V_GS > 0 is outside this lab's N-channel JFET model scope.",
        }
    if vgs_v <= vp_v:
        return {
            "ok": True,
            "status": "cutoff",
            "message": "V_GS <= V_P: cutoff region, I_D is approximately 0 mA.",
        }
    return {"ok": True, "status": "valid", "message": "OK"}


def shockley_id_ma(idss_ma: float, vp_v: float, vgs_v: float) -> float:
    """Compute I_D in mA using Shockley equation. Assumes parameters already validated."""
    return float(idss_ma) * (1.0 - (float(vgs_v) / float(vp_v))) ** 2


def id_at_vgs(idss_ma: object, vp_v: object, vgs_v: object) -> Dict[str, object]:
    """Return I_D for a single V_GS with status and message."""
    param_check = validate_transfer_params(idss_ma, vp_v)
    if not param_check["ok"]:
        return {
            "ok": False,
            "status": param_check["status"],
            "message": param_check["message"],
            "id_ma": None,
            "vgs_v": vgs_v,
        }

    vgs_check = validate_vgs(vgs_v, float(vp_v))
    if not vgs_check["ok"]:
        return {
            "ok": False,
            "status": vgs_check["status"],
            "message": vgs_check["message"],
            "id_ma": None,
            "vgs_v": vgs_v,
        }

    if vgs_check["status"] == "cutoff":
        return {
            "ok": True,
            "status": "cutoff",
            "message": vgs_check["message"],
            "id_ma": 0.0,
            "vgs_v": float(vgs_v),
        }

    id_ma = shockley_id_ma(float(idss_ma), float(vp_v), float(vgs_v))
    # Clamp tiny negative numerical noise to 0
    if id_ma < 0 and id_ma > -1e-12:
        id_ma = 0.0
    return {
        "ok": True,
        "status": "valid",
        "message": "Shockley model applied (valid range).",
        "id_ma": id_ma,
        "vgs_v": float(vgs_v),
    }


def generate_transfer_curve(
    idss_ma: object,
    vp_v: object,
    vgs_start_v: object = None,
    vgs_stop_v: object = 0.0,
    step_v: object = 0.1,
) -> Dict[str, object]:
    """Generate transfer curve points from V_GS start to stop (inclusive of stop when possible).

    Defaults:
    - vgs_start_v defaults to V_P
    - vgs_stop_v defaults to 0 V
    - step_v defaults to 0.1 V
    """
    param_check = validate_transfer_params(idss_ma, vp_v)
    if not param_check["ok"]:
        return {
            "ok": False,
            "status": param_check["status"],
            "message": param_check["message"],
            "points": [],
        }

    vp = float(vp_v)
    start = vp if vgs_start_v is None else vgs_start_v
    stop = 0.0 if vgs_stop_v is None else vgs_stop_v
    step = 0.1 if step_v is None else step_v

    for name, val in [("V_GS start", start), ("V_GS stop", stop), ("step", step)]:
        if not _is_number(val):
            return {"ok": False, "status": "invalid_input", "message": f"{name} must be a number (V).", "points": []}

    start = float(start)
    stop = float(stop)
    step = float(step)

    if step <= 0:
        return {"ok": False, "status": "invalid_input", "message": "step must be > 0 V.", "points": []}
    if start > stop:
        return {"ok": False, "status": "invalid_input", "message": "V_GS start must be <= V_GS stop.", "points": []}
    if start < vp - 1e-9:
        return {
            "ok": False,
            "status": "invalid_input",
            "message": "V_GS start is below V_P; use V_P <= V_GS <= 0 for this model.",
            "points": [],
        }
    if stop > 0 + 1e-9:
        return {
            "ok": False,
            "status": "invalid_input",
            "message": "V_GS stop must be <= 0 V for this lab's model scope.",
            "points": [],
        }

    points: List[Dict[str, float]] = []
    vgs = start
    # Use index-based stepping to reduce float drift
    i = 0
    while True:
        vgs = start + i * step
        if vgs > stop + 1e-9:
            break
        # Clamp last point to stop if very close
        if vgs > stop:
            vgs = stop
        result = id_at_vgs(float(idss_ma), vp, vgs)
        if not result["ok"]:
            return {
                "ok": False,
                "status": result["status"],
                "message": result["message"],
                "points": points,
            }
        points.append({"vgs_v": float(vgs), "id_ma": float(result["id_ma"]), "status": str(result["status"])})
        if abs(vgs - stop) <= 1e-9:
            break
        i += 1

    # Ensure stop point included if stepping missed it due to float rounding
    if not points or abs(points[-1]["vgs_v"] - stop) > 1e-9:
        result = id_at_vgs(float(idss_ma), vp, stop)
        if result["ok"]:
            points.append({"vgs_v": stop, "id_ma": float(result["id_ma"]), "status": str(result["status"])})

    return {
        "ok": True,
        "status": "valid",
        "message": f"Generated {len(points)} transfer curve points.",
        "points": points,
        "params": {"idss_ma": float(idss_ma), "vp_v": vp, "vgs_start_v": start, "vgs_stop_v": stop, "step_v": step},
    }
