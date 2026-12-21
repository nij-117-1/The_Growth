// src/features/learning/arxiv/lib/arxiv.test.ts
/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/learning/arxiv/lib/arxiv.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseArxivId } from "./arxiv-id";
import { buildArxivQuery, parseAtomFeed } from "./atom";
import { htmlToPaperText } from "./html-text";
import { pickContext, splitIntoChunks } from "./sections";

test("parseArxivId reads ids and arxiv.org links, and rejects everything else", () => {
  assert.equal(parseArxivId("1706.03762"), "1706.03762");
  assert.equal(parseArxivId(" arXiv:1706.03762v7 "), "1706.03762");
  assert.equal(parseArxivId("https://arxiv.org/abs/2401.01234v2"), "2401.01234");
  assert.equal(parseArxivId("https://arxiv.org/pdf/2401.01234v2.pdf"), "2401.01234");
  assert.equal(parseArxivId("https://arxiv.org/html/2401.01234"), "2401.01234");
  assert.equal(parseArxivId("hep-th/9901001"), "hep-th/9901001");
  assert.equal(parseArxivId("https://arxiv.org/abs/hep-th/9901001v1"), "hep-th/9901001");
  assert.equal(parseArxivId("https://evil.example.com/abs/1706.03762"), null);
  assert.equal(parseArxivId("https://arxiv.org.evil.com/abs/1706.03762"), null);
  assert.equal(parseArxivId("attention is all you need"), null);
  assert.equal(parseArxivId("../../etc/passwd"), null);
  assert.equal(parseArxivId(""), null);
});

const FEED = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
<entry><id>http://arxiv.org/abs/1706.03762v7</id><updated>2023-08-02T00:41:18Z</updated><published>2017-06-12T17:57:34Z</published>
<title>Attention Is
 All You Need</title><summary>  The dominant models.
 We propose the Transformer.</summary>
<author><name>Ashish Vaswani</name></author><author><name>Noam Shazeer</name></author>
<arxiv:primary_category term="cs.CL"/><category term="cs.CL"/><category term="cs.LG"/></entry>
<entry><id>http://arxiv.org/abs/1706.03762v1</id><title>Duplicate</title></entry>
<entry><id>http://arxiv.org/api/errors#bad</id><title>Error</title><summary>bad query</summary></entry>
</feed>`;

test("parseAtomFeed reads papers, cleans whitespace, drops errors and duplicates", () => {
  const papers = parseAtomFeed(FEED);
  assert.equal(papers.length, 1);
  assert.equal(papers[0].id, "1706.03762");
  assert.equal(papers[0].title, "Attention Is All You Need");
  assert.equal(papers[0].abstract, "The dominant models. We propose the Transformer.");
  assert.deepEqual(papers[0].authors, ["Ashish Vaswani", "Noam Shazeer"]);
  assert.equal(papers[0].primary_category, "cs.CL");
  assert.equal(papers[0].pdf_url, "https://arxiv.org/pdf/1706.03762");
  assert.deepEqual(parseAtomFeed("not xml <<<"), []);
});

test("buildArxivQuery keeps keywords and returns null when none are left", () => {
  assert.equal(buildArxivQuery("I want to learn about Retrieval-Augmented generation"), "all:retrieval-augmented AND all:generation");
  assert.equal(buildArxivQuery("the of and"), null);
  assert.equal(buildArxivQuery("a b c d e f g h i j transformers quantization"), "all:transformers AND all:quantization");
});

test("htmlToPaperText keeps headings and math, and drops scripts and tags", () => {
  const html = `<html><body><script>alert(1)</script><article><h1>Title &amp; More</h1><p>We use <math alttext="x^2"><mi>x</mi></math> here.</p><h2>Intro</h2><p>Hello<br>world</p></article></body></html>`;
  const text = htmlToPaperText(html);
  assert.ok(text.includes("## Title & More"));
  assert.ok(text.includes("We use x^2 here."));
  assert.ok(text.includes("## Intro"));
  assert.ok(!text.includes("alert"));
  assert.ok(!text.includes("<"));
});

test("pickContext sends short papers whole and picks matching chunks for long ones", () => {
  const text = ["## Abstract", "We study widgets.", "## Method", "The gizmo module routes tokens.", "## Results", "Accuracy rose by ten points.", "## Appendix", "x ".repeat(400)].join("\n");
  const chunks = splitIntoChunks(text);
  assert.equal(chunks.length, 4);
  const whole = pickContext(chunks, "anything", 100_000);
  assert.equal(whole.omitted, 0);
  assert.ok(whole.text.includes("### Appendix"));

  const small = pickContext(chunks, "how does the gizmo route tokens?", 120);
  assert.ok(small.text.includes("### Abstract"));
  assert.ok(small.text.includes("### Method"));
  assert.ok(!small.text.includes("### Appendix"));
  assert.ok(small.omitted >= 1);
});
