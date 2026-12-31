import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it, test } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parsePublishedEpisodes } from "./podcast-feed.ts";

const nestedHtml = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "fixtures/einstein-nested-show-notes.html"),
  "utf8",
);

const NESTED_MUSE =
  `<li>Muse AI: <a href="https://muse.ai/" target="_blank">https://muse.ai/</a>` +
  `<ul><li>Dan's Referral Code: OFL3UD</li></ul></li>`;

const SIBLING_MUSE =
  `<li>Muse AI: <a href="https://muse.ai/" target="_blank">https://muse.ai/</a></li>` +
  `<ul><li>Dan's Referral Code: OFL3UD</li></ul>`;

// Podhome later flattened the sub-bullet into its own item and glued "Dan's"
// onto the parent URL.
const FLAT_MUSE =
  `<li>Muse AI: <a href="https://muse.ai/" target="_blank">https://muse.ai/</a></li>` +
  `<li><a href="https://muse.ai/Dan's" target="_blank">Dan's</a> Referral Code: OFL3UD</li>`;

function episodeFrom(html: string) {
  const episodes = parsePublishedEpisodes(`<rss><channel><item>
    <title>Einstein vs AI, Road Rage, Amazon: Where Superheroes Go To Die</title>
    <guid>notes-1</guid>
    <pubDate>Thu, 29 Oct 2026 00:30:00 GMT</pubDate>
    <enclosure url="https://serve.podhome.fm/episode/notes-1.mp3" />
    <content:encoded><![CDATA[${html}]]></content:encoded>
  </item></channel></rss>`);
  const episode = episodes[0];
  if (!episode) throw new Error("expected an episode");
  return episode;
}

function hrefs(links: { href: string; children?: { href: string }[] }[]): string[] {
  return links.flatMap((link) => [link.href, ...hrefs(link.children ?? [])]);
}

test("a nested list in the middle keeps later notes under the parent", () => {
  assert.equal(nestedHtml.includes(NESTED_MUSE), true);
  const episode = episodeFrom(nestedHtml);
  const { paragraphs, links } = episode.notes;

  assert.equal(paragraphs[0]?.startsWith("In episode five"), true);
  assert.equal(
    paragraphs.some((paragraph) => paragraph.includes("BioShock, and Fantastic Four")),
    true,
  );
  assert.equal(episode.description.includes("https://"), false);
  assert.equal(episode.description.includes("BioShock official links"), false);
  assert.equal(episode.description.includes("Grok by xAI"), false);

  const muse = links.find((link) => link.label === "Muse AI");
  const museAt = links.findIndex((link) => link.label === "Muse AI");
  assert.ok(muse);
  assert.equal(muse.href, "https://muse.ai/");
  assert.deepEqual(muse.children, [{ label: "Dan's Referral Code: OFL3UD", href: "" }]);
  assert.equal(links[museAt + 1]?.label, "Grok by xAI");
  assert.equal(links[museAt + 1]?.href, "https://docs.x.ai/grok/overview");
  assert.equal(links.at(-1)?.label, "BioShock official links");
  assert.equal(links.at(-1)?.href, "https://linktr.ee/bioshock");
  assert.equal(
    links.some((link) => link.label.includes("Referral Code")),
    false,
  );
  assert.equal(
    hrefs(links).some((href) => href.includes("Dan's") || href.includes("OFL3UD")),
    false,
  );
});

test("a nested list renders the same when it is a sibling ul or a flattened bogus href", () => {
  const nested = episodeFrom(nestedHtml).notes;
  const sibling = episodeFrom(nestedHtml.replace(NESTED_MUSE, SIBLING_MUSE)).notes;
  const flattened = episodeFrom(nestedHtml.replace(NESTED_MUSE, FLAT_MUSE)).notes;
  assert.deepEqual(sibling, nested);
  assert.deepEqual(flattened, nested);
});

test("a real nested link stays a link when its path extends the parent", () => {
  const episode = episodeFrom(`<p>Tools.</p><ul>
    <li>Muse AI: <a href="https://muse.ai/">https://muse.ai/</a>
      <ul><li>Pricing: <a href="https://muse.ai/pricing">https://muse.ai/pricing</a></li></ul>
    </li>
    <li>Grok by xAI: <a href="https://docs.x.ai/grok/overview">https://docs.x.ai/grok/overview</a></li>
  </ul>`);
  const [muse, grok] = episode.notes.links;
  assert.equal(muse?.label, "Muse AI");
  assert.deepEqual(muse?.children, [{ label: "Pricing", href: "https://muse.ai/pricing" }]);
  assert.equal(grok?.label, "Grok by xAI");
  assert.equal(episode.description, "Tools.");
});

test("a flat list keeps every link and leaves the prose alone", () => {
  const episode = episodeFrom(`<p>We talked about the week.</p>
    <ul>
      <li>Apple: <a href="https://www.apple.com/" target="_blank">https://www.apple.com/</a></li>
      <li>NASA: <a href="https://www.nasa.gov/a?x=1&amp;y=2" target="_blank">https://www.nasa.gov/a?x=1&amp;y=2</a></li>
      <li>No link here</li>
      <li>Meta AI Cap Raise <a href="https://example.com/a">https://example.com/a</a><br /> <a href="https://example.com/b">https://example.com/b</a></li>
    </ul>`);
  assert.deepEqual(episode.notes.paragraphs, ["We talked about the week."]);
  assert.deepEqual(episode.notes.links, [
    { label: "Apple", href: "https://www.apple.com/" },
    { label: "NASA", href: "https://www.nasa.gov/a?x=1&y=2" },
    { label: "Meta AI Cap Raise", href: "https://example.com/a" },
  ]);
  assert.equal(episode.description.includes("https://"), false);
});

test("a description with no list is prose and has no show notes", () => {
  const episode = episodeFrom("<p>First paragraph.</p><br /><br />Second paragraph.");
  assert.deepEqual(episode.notes, {
    paragraphs: ["First paragraph.", "Second paragraph."],
    links: [],
  });
  assert.equal(episode.description, "First paragraph.\n\nSecond paragraph.");
});

describe("parsePublishedEpisodes episode numbers", () => {
  it("does not label a new episode 01 when itunes:episode is missing", () => {
    const episodes = parsePublishedEpisodes(
      feed([
        item({
          title: "Dan rides a Robotaxi in Texas, Claude at 2am, DC: The Future is The Past, Taxes",
          slug: "dan-rides-a-robotaxi-in-texas-claude-at-2am-dc-the-future-is-the-past-taxes",
          pub: "Wed, 25 Nov 2026 05:18:17 +0000",
          artwork: "https://assets.podhome.fm/show/SpaceBat%20Show%20Episode%209.jpg",
        }),
        item({
          title: "One Light-Day Away: Space, Superheroes, and ANT IPO AI Drama",
          slug: "one-light-day-away-space-superheroes-and-ant-ipo-ai-drama",
          pub: "Thu, 19 Nov 2026 05:31:13 +0000",
          episode: "8",
          artwork: "https://assets.podhome.fm/show/SpaceBat%20Show%20Episode%208.jpg",
        }),
        item({
          title: 'Vets - The Brave and the Bold, Jensen "Hung", DC Re-Loads, Tokenize "This"',
          slug: "vets-the-brave-and-the-bold-jensen-hung-dc-re-loads-tokenize-this",
          pub: "Thu, 12 Nov 2026 05:09:47 +0000",
          episode: "7",
        }),
        item({
          title: "AI Meltdown, Europe Cracks, Gunn to Batman's Head, Quantum!?!",
          slug: "ai-meltdown-europe-cracks-gunn-to-batman-s-head-quantum",
          pub: "Fri, 6 Nov 2026 06:06:18 +0000",
          episode: "6",
        }),
        item({
          title: "Einstein vs AI, Road Rage, Amazon: Where Superheroes Go To Die",
          slug: "einstein-vs-ai-road-rage-amazon-where-superheroes-go-to-die",
          pub: "Fri, 30 Oct 2026 03:56:30 +0000",
          episode: "5",
        }),
        item({
          title: "Nasdaq War Stories, Moon-Landing?, Fraud, AI Compute Crunch",
          slug: "nasdaq-war-stories-moon-landing-fraud-ai-compute-crunch",
          pub: "Thu, 22 Oct 2026 04:27:45 +0000",
          episode: "4",
        }),
        item({
          title: "Highway to the Dangerzone",
          slug: "highway-to-the-dangerzone",
          pub: "Thu, 15 Oct 2026 04:01:18 +0000",
          episode: "3",
        }),
        item({
          title: "Heartburn, Hardware, and the Nuclear Triad",
          slug: "heartburn-hardware-and-the-nuclear-triad",
          pub: "Thu, 8 Oct 2026 04:23:31 +0000",
          episode: "2",
        }),
        item({
          title: "SpaceBat gets its Groove",
          slug: "spacebat-gets-its-groove",
          pub: "Fri, 2 Oct 2026 03:21:30 +0000",
          episode: "1",
        }),
        item({
          title: "Episode Zero: Grok Bots, Geopolitics, and the Bat Signal",
          slug: "episode-zero-grok-bots-geopolitics-and-the-bat-signal",
          pub: "Thu, 24 Sep 2026 03:46:13 +0000",
          artwork: "https://assets.podhome.fm/show/Episode-0-3000.jpg",
        }),
      ]),
    );

    assert.deepEqual(
      episodes.map((episode) => [episode.code, episode.slug]),
      [
        ["09", "dan-rides-a-robotaxi-in-texas-claude-at-2am-dc-the-future-is-the-past-taxes"],
        ["08", "one-light-day-away-space-superheroes-and-ant-ipo-ai-drama"],
        ["07", "vets-the-brave-and-the-bold-jensen-hung-dc-re-loads-tokenize-this"],
        ["06", "ai-meltdown-europe-cracks-gunn-to-batman-s-head-quantum"],
        ["05", "einstein-vs-ai-road-rage-amazon-where-superheroes-go-to-die"],
        ["04", "nasdaq-war-stories-moon-landing-fraud-ai-compute-crunch"],
        ["03", "highway-to-the-dangerzone"],
        ["02", "heartburn-hardware-and-the-nuclear-triad"],
        ["01", "spacebat-gets-its-groove"],
        ["0", "episode-zero-grok-bots-geopolitics-and-the-bat-signal"],
      ],
    );
  });

  it("derives a missing number from the title or from pubDate order, without changing itunes numbers", () => {
    const fromTitle = parsePublishedEpisodes(
      feed([
        item({
          title: "Episode Nine Begins",
          slug: "episode-nine-begins",
          pub: "Wed, 25 Nov 2026 05:18:17 +0000",
        }),
        item({
          title: "A later show with a feed number",
          slug: "numbered-eight",
          pub: "Thu, 19 Nov 2026 05:31:13 +0000",
          episode: "8",
        }),
        item({
          title: "Episode Zero: The Pilot",
          slug: "episode-zero-the-pilot",
          pub: "Thu, 24 Sep 2026 03:46:13 +0000",
        }),
      ]),
    );
    assert.deepEqual(
      fromTitle.map((episode) => episode.code),
      ["09", "08", "0"],
    );

    const fromOrder = parsePublishedEpisodes(
      feed([
        item({
          title: "A new episode with no number anywhere",
          slug: "no-number-yet",
          pub: "Wed, 25 Nov 2026 05:18:17 +0000",
        }),
        item({
          title: "Numbered eight",
          slug: "numbered-eight",
          pub: "Thu, 19 Nov 2026 05:31:13 +0000",
          episode: "8",
        }),
        item({
          title: "Numbered seven",
          slug: "numbered-seven",
          pub: "Thu, 12 Nov 2026 05:09:47 +0000",
          episode: "7",
        }),
        item({
          title: "Episode Zero: The Pilot",
          slug: "episode-zero-the-pilot",
          pub: "Thu, 24 Sep 2026 03:46:13 +0000",
        }),
      ]),
    );
    assert.deepEqual(
      fromOrder.map((episode) => [episode.code, episode.slug]),
      [
        ["03", "no-number-yet"],
        ["08", "numbered-eight"],
        ["07", "numbered-seven"],
        ["0", "episode-zero-the-pilot"],
      ],
    );
  });
});

function feed(items: string[]) {
  return `<?xml version="1.0" encoding="UTF-8"?><rss><channel>${items.join("")}</channel></rss>`;
}

function item(row: {
  title: string;
  slug: string;
  pub: string;
  episode?: string;
  artwork?: string;
}) {
  const episode = row.episode ? `<itunes:episode>${row.episode}</itunes:episode>` : "";
  const artwork = row.artwork ? `<itunes:image href="${row.artwork}" />` : "";
  return `<item>
    <title><![CDATA[${row.title}]]></title>
    <guid>https://example.test/${row.slug}</guid>
    <link>https://www.spacebatshow.net/episodepage/show/${row.slug}</link>
    <pubDate>${row.pub}</pubDate>
    <enclosure url="https://assets.podhome.fm/audio/${row.slug}.mp3" type="audio/mpeg" />
    ${episode}
    ${artwork}
  </item>`;
}
