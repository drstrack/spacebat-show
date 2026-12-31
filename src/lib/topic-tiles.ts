/** Shared by the home page and the podcast page. */
export const topicTiles = [
  {
    label: "Comics",
    image: "/images/ep-comics.webp",
    href: "/comic/collection",
    accessibleName: "Comics: see John's collection",
  },
  {
    label: "Movies",
    image: "/images/ep-movies.webp",
    href: "/movies",
    accessibleName: "Movies: see movies & TV we've discussed",
  },
  {
    label: "Tech",
    image: "/images/ep-tech.webp",
    href: "/tech",
    accessibleName: "Tech: see products John and Dan recommend",
  },
  {
    label: "Politics",
    image: "/images/ep-politics.webp",
    href: "/podcast#episodes",
    accessibleName: "Politics: see episodes",
  },
  {
    label: "Markets",
    image: "/images/ep-markets.webp",
    href: "/markets",
    accessibleName: "Markets: see market charts",
  },
] as const;

export type TopicTile = (typeof topicTiles)[number];

/** Same destination as the podcast page's Play Latest Episode button. */
export const PODCAST_LISTEN = "/listen" as const;

/** Home hero and header "The Podcast": the live section on the podcast page. */
export const PODCAST_LIVE = {
  to: "/podcast",
  hash: "live",
} as const;

export function topicTileTarget(tile: TopicTile): {
  to: "/comic/collection" | "/podcast" | "/movies" | "/tech" | "/markets";
  hash?: "episodes";
} {
  if (tile.href === "/podcast#episodes") return { to: "/podcast", hash: "episodes" };
  if (tile.href === "/movies") return { to: "/movies" };
  if (tile.href === "/tech") return { to: "/tech" };
  if (tile.href === "/markets") return { to: "/markets" };
  return { to: "/comic/collection" };
}
