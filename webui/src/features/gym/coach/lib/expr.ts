/**
 * Arithmetic for concept rules: numbers, names, + - * / ^ and brackets. Pure, and it never runs
 * `eval`, so text written by a model cannot run code. The symbols × ÷ − are accepted too.
 */

export type Env = Readonly<Record<string, number>>;

export const MAX_EXPR_LENGTH = 160;

type Token = { t: "num"; v: number } | { t: "name"; v: string } | { t: "op"; v: string };
type Node =
  | { k: "num"; v: number }
  | { k: "name"; v: string }
  | { k: "neg"; a: Node }
  | { k: "bin"; op: string; a: Node; b: Node };

const SYMBOLS: Record<string, string> = { "×": "*", "·": "*", "÷": "/", "−": "-" };

function tokenize(source: string): Token[] {
  if (source.length > MAX_EXPR_LENGTH) throw new Error("expression is too long");
  const text = source.replace(/[×·÷−]/g, (ch) => SYMBOLS[ch]);
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const rest = text.slice(i);
    const ch = text[i];
    if (ch === " ") {
      i++;
    } else if (/[\d.]/.test(ch)) {
      const m = /^(\d+\.?\d*|\.\d+)/.exec(rest);
      if (!m) throw new Error(`bad number near "${rest.slice(0, 6)}"`);
      tokens.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
    } else if (/[A-Za-z_]/.test(ch)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest)!;
      tokens.push({ t: "name", v: m[0] });
      i += m[0].length;
    } else if ("+-*/^()".includes(ch)) {
      tokens.push({ t: "op", v: ch });
      i++;
    } else {
      throw new Error(`unexpected character "${ch}"`);
    }
  }
  return tokens;
}

/** Recursive descent: expr → term → unary → power → atom. `^` is right-associative. */
function parse(source: string): Node {
  const tokens = tokenize(source);
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v: string) => peek()?.t === "op" && peek().v === v;
  const expect = (v: string) => {
    if (!isOp(v)) throw new Error(`expected "${v}"`);
    pos++;
  };

  const atom = (): Node => {
    const tok = peek();
    if (!tok) throw new Error("unexpected end of expression");
    if (tok.t === "num") return (pos++, { k: "num", v: tok.v });
    if (tok.t === "name") return (pos++, { k: "name", v: tok.v });
    if (isOp("(")) {
      pos++;
      const inner = expr();
      expect(")");
      return inner;
    }
    throw new Error(`unexpected "${tok.v}"`);
  };
  const power = (): Node => {
    const base = atom();
    if (!isOp("^")) return base;
    pos++;
    return { k: "bin", op: "^", a: base, b: unary() };
  };
  const unary = (): Node => (isOp("-") ? (pos++, { k: "neg", a: unary() }) : power());
  const takeOp = (): string => {
    const tok = tokens[pos++];
    return tok.t === "op" ? tok.v : "";
  };
  const term = (): Node => {
    let node = unary();
    while (isOp("*") || isOp("/")) {
      const op = takeOp();
      node = { k: "bin", op, a: node, b: unary() };
    }
    return node;
  };
  function expr(): Node {
    let node = term();
    while (isOp("+") || isOp("-")) {
      const op = takeOp();
      node = { k: "bin", op, a: node, b: term() };
    }
    return node;
  }

  const tree = expr();
  if (pos !== tokens.length) throw new Error(`unexpected "${tokens[pos].t === "op" ? tokens[pos].v : String(tokens[pos].v)}"`);
  return tree;
}

function run(node: Node, env: Env): number {
  switch (node.k) {
    case "num":
      return node.v;
    case "name":
      if (!Object.prototype.hasOwnProperty.call(env, node.v)) throw new Error(`unknown name "${node.v}"`);
      return env[node.v];
    case "neg":
      return -run(node.a, env);
    case "bin": {
      const a = run(node.a, env);
      const b = run(node.b, env);
      if (node.op === "/" && b === 0) throw new Error("division by zero");
      return node.op === "+" ? a + b : node.op === "-" ? a - b : node.op === "*" ? a * b : node.op === "/" ? a / b : a ** b;
    }
  }
}

/** The value of an expression. Throws on bad syntax, unknown names, division by zero or a non-finite result. */
export function evaluate(source: string, env: Env): number {
  const value = run(parse(source), env);
  if (!Number.isFinite(value)) throw new Error("result is not a finite number");
  return value;
}

/** The names an expression uses. Throws on bad syntax. */
export function namesIn(source: string): string[] {
  const names = new Set<string>();
  const walk = (node: Node) => {
    if (node.k === "name") names.add(node.v);
    if (node.k === "neg") walk(node.a);
    if (node.k === "bin") (walk(node.a), walk(node.b));
  };
  walk(parse(source));
  return [...names];
}

/** Whole numbers as they are; other numbers to 4 decimal places, without trailing zeros. */
export function formatNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(4)));
}

/** Replaces each {expression} with its value. Text outside braces is kept as it is. */
export function render(template: string, env: Env): string {
  return template.replace(/\{([^{}]+)\}/g, (_, inner: string) => formatNumber(evaluate(inner, env)));
}

/** The braces in a template, as expressions. Used to check templates before they are saved. */
export function placeholdersIn(template: string): string[] {
  return [...template.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]);
}
