"""Train the skill classifier and export it for the browser.

A softmax regression over words, word pairs and letter triples. Letter triples help
with spelling, which varies a lot in Hinglish (kholo, khol, kholna).

Usage: python ml/train.py
"""
import json
import random
import re
from collections import Counter
from pathlib import Path

import numpy as np

from examples import EXAMPLES, SLOTS, TEST, phrases

ROOT = Path(__file__).resolve().parents[1]
SEED = 7
COPIES = 14          # versions of each phrase that has slots
L2 = 2e-4
STEPS = 400
ASK_BELOW = 0.35     # below this confidence NEXUS asks and does not act


def features(text):
    """js/brain.js has the same rules."""
    text = re.sub(r"(\d)([a-z%])", r"\1 \2", text.lower())
    text = re.sub(r"\d+(?:[.:]\d+)*", "0", text)                       # any number looks the same
    words = re.findall(r"[a-z']+|0|[+\-*/^%().]", text.replace("’", "'"))
    out = {f"w:{w}" for w in words}
    out |= {f"p:{a} {b}" for a, b in zip(["^"] + words, words + ["$"])}
    for w in words:
        if len(w) > 2:
            padded = f"<{w}>"
            out |= {f"c:{padded[i:i + 3]}" for i in range(len(padded) - 2)}
    return out


def fill(template, rng):
    return re.sub(r"\{(\w+)\}", lambda m: rng.choice(SLOTS[m[1]]), template)


def build(rng):
    data = []
    for skill, text in EXAMPLES.items():
        rows = set()
        for phrase in phrases(text):
            rows |= {fill(phrase, rng) for _ in range(COPIES)} if "{" in phrase else {phrase}
        data += [(row, skill) for row in sorted(rows)]
    return data


def matrix(texts, column):
    X = np.zeros((len(texts), len(column)), dtype=np.float32)
    for i, text in enumerate(texts):
        hits = [column[f] for f in features(text) if f in column]
        if hits:
            X[i, hits] = 1 / np.sqrt(len(hits))
    return X


def softmax(z):
    z = np.exp(z - z.max(axis=1, keepdims=True))
    return z / z.sum(axis=1, keepdims=True)


def train(X, y, n_classes):
    W, b = np.zeros((X.shape[1], n_classes)), np.zeros(n_classes)
    weight = (len(y) / (n_classes * np.bincount(y, minlength=n_classes)))[y][:, None]   # balance the skills
    target = np.eye(n_classes)[y]
    m, v = np.zeros_like(W), np.zeros_like(W)
    for step in range(1, STEPS + 1):                                    # Adam
        error = (softmax(X @ W + b) - target) * weight / len(y)
        grad = X.T @ error + L2 * W
        m, v = 0.9 * m + 0.1 * grad, 0.999 * v + 0.001 * grad ** 2
        W -= 0.05 * (m / (1 - 0.9 ** step)) / (np.sqrt(v / (1 - 0.999 ** step)) + 1e-8)
        b -= 0.5 * error.sum(axis=0)
    return W, b


def main():
    rng = random.Random(SEED)
    skills = list(EXAMPLES)
    data = build(rng)
    texts, y = [t for t, _ in data], np.array([skills.index(s) for _, s in data])
    counts = Counter(f for t in texts for f in features(t))
    column = {f: i for i, f in enumerate(sorted(f for f, n in counts.items() if n >= 2))}
    W, b = train(matrix(texts, column), y, len(skills))
    W[np.abs(W) < 0.15] = 0                                             # smaller download

    test = [(p, s) for s, text in TEST.items() for p in phrases(text)]
    assert not {p for p, _ in test} & set(texts), "test phrase found in training data"
    P = softmax(matrix([t for t, _ in test], column) @ W + b)
    right = [skills[i] == s for i, (_, s) in zip(P.argmax(1), test)]
    print(f"{len(data)} training phrases, {len(column)} features")
    print(f"Test: {sum(right)}/{len(test)} correct ({np.mean(right):.1%})")
    sure = P.max(axis=1) >= ASK_BELOW
    print(f"Acts on {sure.sum()}, of which {np.sum(sure & ~np.array(right))} wrongly. Asks about {np.sum(~sure)}")
    for (text, skill), p, ok in zip(test, P, right):
        if not ok:
            print(f"  {text!r}: expected {skill}, got {skills[p.argmax()]} ({p.max():.0%})")

    model = {"skills": skills, "askBelow": ASK_BELOW, "bias": np.round(b, 3).tolist(),
             "weights": {f: [[int(j), round(float(W[i, j]), 2)] for j in np.nonzero(W[i])[0]]
                         for f, i in column.items() if W[i].any()}}
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data" / "model.json").write_text(json.dumps(model, separators=(",", ":")), encoding="utf-8")
    (ROOT / "ml" / "evaluation.json").write_text(json.dumps({
        "training_phrases": len(data), "test_phrases": len(test), "correct": int(sum(right)),
        "accuracy": round(float(np.mean(right)), 4),
        "acted": int(sure.sum()), "acted_wrongly": int(np.sum(sure & ~np.array(right)))}, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
