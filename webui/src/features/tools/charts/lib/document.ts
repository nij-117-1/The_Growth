/**
 * Builds the HTML that runs generated Chart.js code, and explains its errors.
 * Pure (no React, no DOM), so it can be tested in plain Node.
 */

const CHART_CDN = "https://cdn.jsdelivr.net/npm/chart.js@4";

/** True when the snippet already loads Chart.js itself (a plugin from a CDN does not count). */
const LOADS_CHART_JS = /<script[^>]+src=["'][^"']*\/chart(\.umd)?(\.min)?(\.js)?(@[\w.]+)?(["'?]|\/(dist\/chart|[\d.]+\/chart))/i;

/** Removes a Markdown code fence the model sometimes wraps around the code. */
export function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("<")) return trimmed;
  const match = trimmed.match(/```[\w-]*[ \t]*\n([\s\S]*?)\n?[ \t]*```/);
  return match ? match[1].trim() : trimmed;
}

/**
 * Runs inside the sandboxed frame. Plain strings (no template literal) so it
 * can be embedded in the srcdoc without escaping.
 */
const BRIDGE_SCRIPT = [
  "(function () {",
  "  var dragging = false;",
  "  var failed = false;",
  "  function post(data) {",
  '    parent.postMessage(Object.assign({ source: "chart-preview" }, data), "*");',
  "  }",
  "  function fail(message) {",
  "    if (failed) return;",
  "    failed = true;",
  '    post({ type: "chart-error", message: message });',
  "  }",
  '  window.addEventListener("error", function (event) {',
  "    var target = event.target;",
  '    if (target && target !== window && target.tagName === "SCRIPT") {',
  '      fail("Could not load a script: " + target.src);',
  "      return;",
  "    }",
  '    fail(String(event.message || "Failed to render chart"));',
  "  }, true);",
  '  window.addEventListener("unhandledrejection", function (event) {',
  "    fail(String((event.reason && event.reason.message) || event.reason));",
  "  });",
  "  // Code can run without an error and still draw nothing, so check.",
  '  window.addEventListener("load", function () {',
  "    setTimeout(function () {",
  '      var canvases = Array.prototype.slice.call(document.querySelectorAll("canvas"));',
  '      if (!canvases.length) return fail("The code has no <canvas> element.");',
  "      var Chart = window.Chart;",
  "      if (Chart && Chart.getChart && !canvases.some(function (c) { return Chart.getChart(c); })) {",
  '        fail("The code ran but no chart was drawn.");',
  "      }",
  "    }, 400);",
  "  });",
  '  window.addEventListener("wheel", function (event) {',
  "    event.preventDefault();",
  '    post({ type: "chart-wheel", x: event.clientX, y: event.clientY, deltaY: event.deltaY });',
  "  }, { passive: false });",
  "  function pointer(phase, event) {",
  '    post({ type: "chart-pointer", phase: phase, x: event.clientX, y: event.clientY });',
  "  }",
  '  document.addEventListener("pointerdown", function (event) {',
  "    dragging = true;",
  "    try { document.documentElement.setPointerCapture(event.pointerId); } catch (err) {}",
  '    pointer("down", event);',
  "  });",
  '  document.addEventListener("pointermove", function (event) {',
  '    if (dragging) pointer("move", event);',
  "  });",
  '  ["pointerup", "pointercancel"].forEach(function (name) {',
  "    document.addEventListener(name, function (event) {",
  "      dragging = false;",
  '      pointer("up", event);',
  "    });",
  "  });",
  "  // The canvas is transparent: paint the nearest background behind it, so dark themes stay readable.",
  "  function backgroundOf(node) {",
  "    for (; node; node = node.parentElement) {",
  "      var color = getComputedStyle(node).backgroundColor;",
  '      if (color && color !== "transparent" && color !== "rgba(0, 0, 0, 0)") return color;',
  "    }",
  '    return "#ffffff";',
  "  }",
  '  window.addEventListener("message", function (event) {',
  '    if (event.source !== parent || !event.data || event.data.type !== "chart-export") return;',
  '    var canvas = document.querySelector("canvas");',
  '    var out = document.createElement("canvas");',
  '    var ctx = canvas && canvas.width ? out.getContext("2d") : null;',
  '    if (!ctx) return post({ type: "chart-png", dataUrl: "" });',
  "    out.width = canvas.width;",
  "    out.height = canvas.height;",
  "    ctx.fillStyle = backgroundOf(canvas);",
  "    ctx.fillRect(0, 0, out.width, out.height);",
  "    ctx.drawImage(canvas, 0, 0);",
  '    post({ type: "chart-png", dataUrl: out.toDataURL("image/png") });',
  "  });",
  "})();",
].join("\n");

/**
 * A complete HTML page for the snippet. With `bridge` it is the in-app preview;
 * without it, a standalone file the user can download and open.
 */
export function buildDocument(code: string, { bridge }: { bridge: boolean }): string {
  const chartTag = LOADS_CHART_JS.test(code)
    ? ""
    : `<script src="${CHART_CDN}" crossorigin="anonymous"></script>`;
  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    "<title>Chart</title>",
    bridge ? `<script>\n${BRIDGE_SCRIPT}\n</script>` : "",
    chartTag,
    // Sharp PNG export: draw at 2x or better.
    "<script>if (window.Chart) Chart.defaults.devicePixelRatio = Math.max(2, window.devicePixelRatio || 1);</script>",
    "<style>",
    `html, body { margin: 0; height: 100%;${bridge ? " touch-action: none;" : ""} }`,
    "body { box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 16px; background: #fff; overflow: hidden; }",
    "body > div { width: 100% !important; height: 100% !important; }",
    "</style>",
    "</head>",
    "<body>",
    code,
    "</body>",
    "</html>",
  ].join("\n");
}

export interface ChartErrorInfo {
  /** One plain sentence for the user. */
  summary: string;
  /** False when the code is probably fine and only the download failed. */
  fixable: boolean;
}

export function explainChartError(message: string): ChartErrorInfo {
  if (/could not load a script/i.test(message)) {
    return { summary: "Chart.js could not be downloaded. Check your connection, then try again.", fixable: false };
  }
  if (/import statement|require is not defined|module specifier/i.test(message)) {
    return { summary: "The code tries to import a library, which the preview cannot do.", fixable: true };
  }
  if (/SyntaxError|unexpected/i.test(message)) {
    return { summary: "The code has a typing mistake, so the browser cannot read it.", fixable: true };
  }
  if (/not a registered/i.test(message)) {
    return { summary: "The code asks for a chart type or option that Chart.js does not have.", fixable: true };
  }
  if (/is not defined/i.test(message)) {
    return { summary: "The code uses something that does not exist.", fixable: true };
  }
  if (/no chart was drawn|no <canvas>/i.test(message)) {
    return { summary: "The code ran but did not draw a chart.", fixable: true };
  }
  return { summary: "The code stopped with an error.", fixable: true };
}
