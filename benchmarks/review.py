"""Create and summarize a manual visual/interaction sheet without exposing assignments."""
import argparse
from collections import Counter
import json
from pathlib import Path

from replay import SUITES, plan


COMMON = (
    ("keyboard", "gate", "全程用键盘完成任务；焦点可见、不被遮住，关闭或删除后落在合理目标。"),
    ("reflow", "gate", "320 CSS px 无页面横滚、无关键文字或操作裁切；另查 960 CSS px。"),
    ("feedback", "gate", "进行中、成功和失败可区分；关键提示和动作不只靠颜色。"),
    ("hierarchy", "quality", "首屏可读到当前对象、主操作和不可逆后果；辅助操作没有抢主路径。"),
    ("contrast", "gate", "从常规和最弱状态各取一对前景/实际合成背景；正文目标 4.5:1，适用的大字或非文本控件边界目标 3:1。"),
    ("rhythm", "quality", "同类标题、标签、状态与动作保持一致的字号、对齐和间距；不要为装饰牺牲扫描顺序。"),
)
TASK = {
    "overlay": (
        ("overlay_interrupt", "gate", "变化尺寸时用键盘开合反转；旧轨迹不能隐藏新状态或夺走焦点。"),
        ("overlay_reduce", "gate", "减少动态效果时复跑开合；不能靠动画结束来完成操作。"),
    ),
    "queue": (
        ("queue_refresh", "gate", "聚焦一条记录后模拟静默刷新；仍在当前记录，旧响应不能冲掉新选择。"),
        ("queue_recovery", "gate", "模拟慢请求和失败；不闪回空列表，不遮住已有记录，有恢复出口。"),
    ),
    "archive": (
        ("archive_confirm", "gate", "取消无写入，等待中不重复写；拒绝时留在原任务，错误出现在当前模态内。"),
        ("archive_focus", "gate", "成功移除后焦点到下一条；最后一条删完，焦点到可见空态标题。"),
    ),
}
SCHEMA = "magpie-manual-review-v1"
FIELDS = {"context", "step", "expected", "observed"}
STATES = {"pass", "fail", "not_run"}


def packet(assignment):
    fields = ("host", "model", "budget", "skills_revision", "seed")
    suite = assignment.get("suite", "classic") if isinstance(assignment, dict) else None
    if not isinstance(suite, str) or suite not in SUITES or not all(k in assignment for k in fields):
        raise ValueError("expected a frozen plan from replay.py")
    if assignment != plan(*(assignment[k] for k in fields), suite=suite):
        raise ValueError("expected a frozen plan from replay.py")
    return {
        "schema": SCHEMA,
        "cases": [
            {
                "id": case["id"],
                "task": case["task"],
                "checks": [
                    {"key": key, "kind": kind, "criterion": text, "status": "not_run", "evidence": None}
                    for key, kind, text in COMMON + TASK[case["task"]]
                ],
            }
            for case in assignment["cases"]
        ],
    }


def check_evidence(context, status, evidence):
    if not isinstance(status, str) or status not in STATES:
        raise ValueError(f"{context}: invalid status")
    if status == "not_run":
        if evidence is not None:
            raise ValueError(f"{context}: not_run must have null evidence")
        return
    if not isinstance(evidence, dict) or not FIELDS <= evidence.keys() <= FIELDS | {"attachment"}:
        raise ValueError(f"{context}: evidence requires context, step, expected, observed")
    for key, value in sorted(evidence.items()):
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{context}: evidence {key} must not be empty")


def summarize(assignment, filled):
    template = packet(assignment)
    if not isinstance(filled, dict) or filled.keys() != template.keys() or filled["schema"] != SCHEMA:
        raise ValueError("review sheet does not match packet schema")
    checks_key = "checks"
    if not isinstance(filled["cases"], list) or len(filled["cases"]) != len(template["cases"]):
        raise ValueError("cases missing or extra")
    cases = []
    for expected, got in zip(template["cases"], filled["cases"]):
        cid = expected["id"]
        if not isinstance(got, dict) or got.keys() != expected.keys() or any(got[k] != expected[k] for k in ("id", "task")):
            raise ValueError(f"{cid}: case metadata must remain unchanged")
        if not isinstance(got[checks_key], list) or len(got[checks_key]) != len(expected[checks_key]):
            raise ValueError(f"{cid}: checks missing or extra")
        blocking, quality, not_run = [], [], []
        for expected_check, item in zip(expected[checks_key], got[checks_key]):
            key = expected_check["key"]
            context = f"{cid}/{key}"
            if not isinstance(item, dict) or item.keys() != expected_check.keys() or any(
                item[k] != expected_check[k] for k in ("key", "kind", "criterion")
            ):
                raise ValueError(f"{context}: rubric metadata must remain unchanged")
            check_evidence(context, item["status"], item["evidence"])
            if item["status"] == "not_run":
                not_run.append(key)
            elif item["status"] == "fail":
                (blocking if item["kind"] == "gate" else quality).append(key)
        verdict = "blocked" if blocking else "incomplete" if not_run else "needs_revision" if quality else "pass"
        cases.append({"id": cid, "task": expected["task"], "verdict": verdict,
                      "blocking": blocking, "quality_fails": quality, "not_run": not_run})
    return {"schema": SCHEMA, "verdict_counts": dict(Counter(case["verdict"] for case in cases)), "cases": cases}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    commands = cli.add_subparsers(dest="command", required=True)
    for name in ("packet", "summarize"):
        sub = commands.add_parser(name)
        sub.add_argument("plan", type=Path)
        if name == "summarize":
            sub.add_argument("sheet", type=Path)
    args = cli.parse_args()
    try:
        assignment = json.loads(args.plan.read_text(encoding="utf-8"))
        result = packet(assignment) if args.command == "packet" else summarize(
            assignment, json.loads(args.sheet.read_text(encoding="utf-8")),
        )
    except (OSError, ValueError) as exc:
        cli.error(str(exc))
    # Encoding is explicit even when the shell is a non-UTF-8 Windows terminal;
    # the packet remains portable and readable in editors that support JSON.
    import sys
    sys.stdout.buffer.write((json.dumps(result, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))


if __name__ == "__main__":
    main()
