/**
 * Tests for the RSS and Atom parser: normalised items, ISO dates, safe links, media, de-duplication,
 * the item cap, and clear errors for broken or unknown documents. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/utilities/rss/lib/rss-parser.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFeedXml } from "./rss-parser";
import { FeedError } from "./safe-get";

const BASE = "https://news.example.com/feed.xml";

function rss(items: string, channel = "<title>Example News</title><link>https://news.example.com/</link>"): string {
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>${channel}${items}</channel></rss>`;
}

function atom(entries: string): string {
  return `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Example Blog</title><link rel="alternate" href="https://blog.example.com/"/><subtitle>Notes &amp; ideas</subtitle>${entries}</feed>`;
}

test("an RSS item is normalised: title, link, ISO date, author, categories", () => {
  const xml = rss(`<item>
    <title>  Water &amp; Power  </title>
    <link>https://news.example.com/water</link>
    <guid>post-1</guid>
    <pubDate>Mon, 01 Dec 2026 10:30:00 GMT</pubDate>
    <dc:creator>Jordan Example</dc:creator>
    <category>Energy</category>
    <category>Climate</category>
    <description>&lt;p&gt;Short &lt;b&gt;summary&lt;/b&gt;.&lt;/p&gt;</description>
  </item>`);

  const result = parseFeedXml(xml, "feed-1", "Example News", BASE);
  const [item] = result.items;

  assert.equal(result.items.length, 1);
  assert.equal(item.guid, "post-1");
  assert.equal(item.title, "Water & Power");
  assert.equal(item.link, "https://news.example.com/water");
  assert.equal(item.pubDate, "2026-12-01T10:30:00.000Z");
  assert.equal(item.author, "Jordan Example");
  assert.deepEqual(item.categories, ["Energy", "Climate"]);
  assert.equal(item.description, "Short summary.");
  assert.equal(item.feedId, "feed-1");
  assert.equal(item.feedName, "Example News");
});

test("an RSS channel gives its title, link, and plain-text description", () => {
  const xml = rss("", "<title>Example News</title><link>https://news.example.com/</link><description>&lt;p&gt;All the &lt;i&gt;news&lt;/i&gt;&lt;/p&gt;</description>");
  const { source } = parseFeedXml(xml, "f", "n", BASE);

  assert.deepEqual(source, { title: "Example News", link: "https://news.example.com/", description: "All the news" });
});

test("a feed with no items returns an empty list", () => {
  assert.deepEqual(parseFeedXml(rss(""), "f", "n", BASE).items, []);
});

test("a missing title falls back to 'Untitled'", () => {
  const xml = rss("<item><link>https://news.example.com/a</link><guid>a</guid></item>");
  assert.equal(parseFeedXml(xml, "f", "n", BASE).items[0].title, "Untitled");
});

test("the body is taken from content:encoded when it is longer than the description", () => {
  const xml = rss(`<item>
    <title>Long post</title><guid>long</guid>
    <description>Brief teaser.</description>
    <content:encoded><![CDATA[<p>Brief teaser.</p><p>And then the rest of the article, which is longer.</p>]]></content:encoded>
  </item>`);
  const item = parseFeedXml(xml, "f", "n", BASE).items[0];

  // The description stays the short summary; the content is the longer full body.
  assert.equal(item.description, "Brief teaser.");
  assert.equal(item.content, "Brief teaser.\n\nAnd then the rest of the article, which is longer.");
});

test("a very long body is cut to 10,000 characters with an ellipsis", () => {
  const long = "word ".repeat(4000);
  const xml = rss(`<item><title>Big</title><guid>big</guid><content:encoded><![CDATA[<p>${long}</p>]]></content:encoded></item>`);
  const { content } = parseFeedXml(xml, "f", "n", BASE).items[0];

  assert.equal(content.endsWith("…"), true);
  assert.equal(content.length, 10_001);
});

test("a long summary is cut to 500 characters", () => {
  const xml = rss(`<item><title>T</title><guid>s</guid><description>${"a".repeat(900)}</description></item>`);
  assert.equal(parseFeedXml(xml, "f", "n", BASE).items[0].description.length, 500);
});

test("unsafe links are dropped; javascript:, data: and other schemes never become links", () => {
  const cases = [
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://news.example.com/file",
    "   ",
  ];
  for (const link of cases) {
    const xml = rss(`<item><title>x</title><guid>g</guid><link>${link}</link></item>`);
    assert.equal(parseFeedXml(xml, "f", "n", BASE).items[0].link, "", `link ${link}`);
  }
});

test("a relative link resolves against the feed's own address", () => {
  const xml = rss("<item><title>x</title><guid>g</guid><link>/posts/42</link></item>");
  assert.equal(parseFeedXml(xml, "f", "n", BASE).items[0].link, "https://news.example.com/posts/42");
});

test("a missing guid falls back to the link, then to a title-based key", () => {
  const withLink = rss("<item><title>One</title><link>https://news.example.com/one</link></item>");
  assert.equal(parseFeedXml(withLink, "f", "n", BASE).items[0].guid, "https://news.example.com/one");

  const bare = rss("<item><title>Two</title></item>");
  assert.equal(parseFeedXml(bare, "feed-9", "n", BASE).items[0].guid, "feed-9-Two-");
});

test("a repeated guid keeps only the first item", () => {
  const xml = rss(`
    <item><title>First</title><guid>same</guid></item>
    <item><title>Second</title><guid>same</guid></item>
    <item><title>Third</title><guid>other</guid></item>`);
  const titles = parseFeedXml(xml, "f", "n", BASE).items.map((item) => item.title);

  assert.deepEqual(titles, ["First", "Third"]);
});

test("the item list is capped at 200 entries", () => {
  const items = Array.from({ length: 250 }, (_, i) => `<item><title>T${i}</title><guid>g${i}</guid></item>`).join("");
  assert.equal(parseFeedXml(rss(items), "f", "n", BASE).items.length, 200);
});

test("an enclosure image is kept, and a non-image enclosure is ignored", () => {
  const xml = rss(`
    <item><title>Pic</title><guid>pic</guid>
      <enclosure url="https://cdn.example.com/a.jpg" type="image/jpeg"/></item>
    <item><title>Audio</title><guid>audio</guid>
      <enclosure url="https://cdn.example.com/a.mp3" type="audio/mpeg"/></item>
    <item><title>Media</title><guid>media</guid>
      <media:content url="https://cdn.example.com/m.png" medium="image"/></item>`);
  const [pic, audio, media] = parseFeedXml(xml, "f", "n", BASE).items;

  assert.deepEqual(pic.media, { url: "https://cdn.example.com/a.jpg", type: "image/jpeg" });
  assert.equal(audio.media, undefined);
  assert.deepEqual(media.media, { url: "https://cdn.example.com/m.png", type: "image" });
});

test("an unparseable pubDate becomes an empty string", () => {
  const xml = rss("<item><title>x</title><guid>g</guid><pubDate>sometime last week</pubDate></item>");
  assert.equal(parseFeedXml(xml, "f", "n", BASE).items[0].pubDate, "");
});

test("an Atom entry is normalised, preferring the alternate link and the published date", () => {
  const xml = atom(`<entry>
    <title>Hello Atom</title>
    <id>tag:example.com,2026:1</id>
    <link rel="edit" href="https://blog.example.com/edit/1"/>
    <link rel="alternate" href="https://blog.example.com/hello"/>
    <published>2026-12-05T08:00:00Z</published>
    <updated>2026-12-06T08:00:00Z</updated>
    <author><name>Sam Example</name></author>
    <category term="Notes"/>
    <summary>Quick &amp; short.</summary>
  </entry>`);
  const result = parseFeedXml(xml, "blog", "Blog", BASE);
  const [entry] = result.items;

  assert.equal(entry.guid, "tag:example.com,2026:1");
  assert.equal(entry.link, "https://blog.example.com/hello");
  assert.equal(entry.pubDate, "2026-12-05T08:00:00.000Z");
  assert.equal(entry.author, "Sam Example");
  assert.deepEqual(entry.categories, ["Notes"]);
  assert.equal(entry.description, "Quick & short.");
  assert.equal(entry.media, undefined);
  assert.deepEqual(result.source, { title: "Example Blog", link: "https://blog.example.com/", description: "Notes & ideas" });
});

test("an Atom entry with no published date uses the updated date", () => {
  const xml = atom("<entry><title>U</title><id>u1</id><updated>2026-11-30T12:00:00Z</updated></entry>");
  assert.equal(parseFeedXml(xml, "f", "n", BASE).items[0].pubDate, "2026-11-30T12:00:00.000Z");
});

test("broken XML throws a FeedError that the user can read", () => {
  // An unterminated closing tag is rejected; the parser is lenient about other unclosed tags.
  assert.throws(() => parseFeedXml("<rss><channel><title>a</title></channel></rss", "f", "n", BASE), (error: unknown) => {
    assert.ok(error instanceof FeedError);
    assert.match(error.message, /XML is broken/);
    return true;
  });
});

test("a valid XML document that is neither RSS nor Atom throws a helpful FeedError", () => {
  assert.throws(
    () => parseFeedXml("<html><body>Not a feed</body></html>", "f", "n", BASE),
    (error: unknown) => error instanceof FeedError && /not an RSS or Atom feed/.test(error.message),
  );
});
