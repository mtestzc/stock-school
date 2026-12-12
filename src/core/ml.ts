// A tiny, honest machine-learning experiment: can yesterday's returns predict
// whether tomorrow is an up day? Logistic regression trained by gradient descent.
// Features at row t use returns up to day t; the label is whether day t+1 is up.

export interface MLData {
  X: number[][];
  y: number[];
}

export function makeFeatures(returns: number[], lags: number): MLData {
  const X: number[][] = [];
  const y: number[] = [];
  for (let t = lags - 1; t < returns.length - 1; t++) {
    const row: number[] = [];
    for (let k = 0; k < lags; k++) row.push(returns[t - k] * 100); // percent units
    X.push(row);
    y.push(returns[t + 1] > 0 ? 1 : 0);
  }
  return { X, y };
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export interface LogitModel {
  w: number[];
  b: number;
}

export function trainLogistic(X: number[][], y: number[], epochs = 300, lr = 0.05, l2 = 0): LogitModel {
  const d = X[0]?.length ?? 0;
  const w = new Array(d).fill(0);
  let b = 0;
  const n = X.length;
  for (let e = 0; e < epochs; e++) {
    const gw = new Array(d).fill(0);
    let gb = 0;
    for (let i = 0; i < n; i++) {
      let z = b;
      for (let j = 0; j < d; j++) z += w[j] * X[i][j];
      const err = sigmoid(z) - y[i];
      for (let j = 0; j < d; j++) gw[j] += err * X[i][j];
      gb += err;
    }
    for (let j = 0; j < d; j++) w[j] -= lr * (gw[j] / n + l2 * w[j]);
    b -= lr * (gb / n);
  }
  return { w, b };
}

export function predictProb(m: LogitModel, x: number[]): number {
  let z = m.b;
  for (let j = 0; j < m.w.length; j++) z += m.w[j] * x[j];
  return sigmoid(z);
}

export function accuracy(m: LogitModel, X: number[][], y: number[]): number {
  if (!X.length) return 0;
  let ok = 0;
  for (let i = 0; i < X.length; i++) if ((predictProb(m, X[i]) > 0.5 ? 1 : 0) === y[i]) ok++;
  return ok / X.length;
}

/** Baseline: always guess the most common class seen in training. */
export function baselineAccuracy(yTrain: number[], yTest: number[]): number {
  const up = yTrain.filter((v) => v === 1).length >= yTrain.length / 2 ? 1 : 0;
  return yTest.length ? yTest.filter((v) => v === up).length / yTest.length : 0;
}
