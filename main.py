"""CLI entry point for Lab 05 JFET Analyzer.

Runs:
1) Transfer characteristic demo (I_DSS=8 mA, V_P=-4 V, V_GS from -4 V to 0 V)
2) Self-bias Q-point demo (J4 valid case, J5 warning case)
3) Saves transfer curve plot to outputs/transfer_curve.png

Run from repository root:
    python main.py
"""

from __future__ import annotations

import os
import sys

# Allow running as: python main.py (from repo root)
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
if SRC not in sys.path:
    sys.path.insert(0, SRC)

from jfet_model import generate_transfer_curve, id_at_vgs  # noqa: E402
from self_bias import solve_self_bias_qpoint  # noqa: E402


def print_header(title: str) -> None:
    print("\n" + "=" * 72)
    print(title)
    print("=" * 72)


def run_transfer_demo() -> dict:
    print_header("TRANSFER CHARACTERISTIC DEMO (N-channel JFET)")
    idss_ma = 8.0
    vp_v = -4.0
    print(f"Inputs: I_DSS = {idss_ma} mA, V_P = {vp_v} V, V_GS range = {vp_v} V to 0 V (step 0.5 V)")

    # Key check points from lab
    for vgs in [0.0, -2.0, -4.0]:
        r = id_at_vgs(idss_ma, vp_v, vgs)
        print(f"  V_GS = {vgs:>5.1f} V -> I_D = {r['id_ma']:.4f} mA | status={r['status']}")

    curve = generate_transfer_curve(idss_ma, vp_v, vgs_start_v=vp_v, vgs_stop_v=0.0, step_v=0.1)
    if not curve["ok"]:
        print(f"Curve generation failed: {curve['message']}")
        return curve

    print(f"Generated {len(curve['points'])} points for plotting (step 0.1 V).")
    print("Sample points:")
    sample_vgs = [-4.0, -3.0, -2.0, -1.0, 0.0]
    point_map = {round(p["vgs_v"], 6): p for p in curve["points"]}
    for vgs in sample_vgs:
        p = point_map.get(round(vgs, 6))
        if p:
            print(f"  V_GS = {p['vgs_v']:>5.1f} V -> I_D = {p['id_ma']:.4f} mA")
    return curve


def save_transfer_plot(curve: dict, output_path: str, qpoint: dict | None = None) -> str | None:
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except Exception as e:
        print(f"\n[WARN] matplotlib is not available, skipping plot: {e}")
        return None

    points = curve["points"]
    x = [p["vgs_v"] for p in points]
    y = [p["id_ma"] for p in points]

    plt.figure(figsize=(8, 5))
    plt.plot(x, y, marker="o", markersize=3, linewidth=1.8, label="Shockley transfer curve")

    # Optional self-bias load line: V_GS = -I_D*R_S => I_D = -V_GS/R_S
    if qpoint and "inputs" in qpoint and "q_point" in qpoint:
        rs = qpoint["inputs"]["R_S_kohm"]
        if rs > 0:
            x_line = x
            y_line = [(-v / rs) for v in x_line]
            plt.plot(x_line, y_line, linestyle="--", linewidth=1.5, label=f"Self-bias line (R_S={rs:g} kΩ)")

        q = qpoint["q_point"]
        plt.scatter([q["V_GSQ_V"]], [q["I_DQ_mA"]], color="red", zorder=5, label="Q-point")
        plt.annotate(
            f"Q ({q['V_GSQ_V']:.2f} V, {q['I_DQ_mA']:.2f} mA)",
            xy=(q["V_GSQ_V"], q["I_DQ_mA"]),
            xytext=(q["V_GSQ_V"] + 0.4, q["I_DQ_mA"] + 0.6),
            arrowprops=dict(arrowstyle="->", color="red"),
        )

    plt.title("N-channel JFET Transfer Characteristic + Self-Bias Q-point")
    plt.xlabel("V_GS (V)")
    plt.ylabel("I_D (mA)")
    plt.grid(True, alpha=0.3)
    plt.legend()
    plt.tight_layout()

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    plt.savefig(output_path, dpi=150)
    plt.close()
    print(f"\nPlot saved to: {output_path}")
    return output_path


def print_qpoint_result(name: str, result: dict) -> None:
    print(f"\n{name}")
    print(f"  status: {result.get('status')}")
    print(f"  message: {result.get('message')}")
    if "inputs" in result:
        inp = result["inputs"]
        print(
            "  inputs: "
            f"V_DD={inp['V_DD_V']} V, R_D={inp['R_D_kohm']} kOhm, R_S={inp['R_S_kohm']} kOhm, "
            f"I_DSS={inp['I_DSS_mA']} mA, V_P={inp['V_P_V']} V"
        )
    if "q_point" in result:
        q = result["q_point"]
        print(f"  I_DQ  = {q['I_DQ_mA']:.6f} mA")
        print(f"  V_GSQ = {q['V_GSQ_V']:.6f} V")
        print(f"  V_S   = {q['V_S_V']:.6f} V")
        print(f"  V_D   = {q['V_D_V']:.6f} V")
        print(f"  V_DS  = {q['V_DS_V']:.6f} V")
    if "checks" in result:
        c = result["checks"]
        print(
            "  checks: "
            f"physical_vgs_range={c['physical_vgs_range']}, "
            f"saturation_condition={c['saturation_condition']} (limit V_DS >= {c['saturation_limit_V']:.6f} V)"
        )


def run_self_bias_demo() -> None:
    print_header("SELF-BIAS Q-POINT DEMO (N-channel JFET)")

    # J4 - valid
    j4 = solve_self_bias_qpoint(vdd_v=15, rd_kohm=2, rs_kohm=1, idss_ma=8, vp_v=-4)
    print_qpoint_result("Case J4 (expected valid saturation):", j4)

    # J5 - warning (same bias point but VDD too low for saturation)
    j5 = solve_self_bias_qpoint(vdd_v=6, rd_kohm=2, rs_kohm=1, idss_ma=8, vp_v=-4)
    print_qpoint_result("Case J5 (expected warning: saturation not satisfied):", j5)


def main() -> int:
    print("Lab 05 - JFET Analyzer (N-channel, Self-Bias)")
    print("Command: python main.py")

    curve = run_transfer_demo()
    # Use J4 parameters for load-line/Q-point on transfer plot
    j4_for_plot = solve_self_bias_qpoint(vdd_v=15, rd_kohm=2, rs_kohm=1, idss_ma=8, vp_v=-4)
    output_path = os.path.join(ROOT, "outputs", "transfer_curve.png")
    if curve.get("ok"):
        save_transfer_plot(curve, output_path, qpoint=j4_for_plot)

    run_self_bias_demo()

    print_header("DONE")
    print("Review the printed values and outputs/transfer_curve.png, then verify against docs/validation.md.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
