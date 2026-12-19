// @vitest-environment node

import type { CollectionEntry } from "astro:content";
import { describe, expect, it } from "vitest";
import {
    buildSearchIndexItem,
    createSnippet,
    getTerms,
    preparePost,
    rankPosts,
    stripMarkdown,
} from "../src/lib/search";

type BlogPost = CollectionEntry<"blog"> & { body?: string };

const post = (
    data: Partial<BlogPost["data"]> &
        Pick<BlogPost["data"], "title" | "description" | "slug" | "pubDate" | "lang">,
    body?: string,
): BlogPost => ({ data, body }) as BlogPost;

describe("stripMarkdown", () => {
    it("keeps searchable text while removing Markdown structure", () => {
        const markdown = `---
title: ignored metadata
---
# Heading
**bold** [link](https://example.com) \`inline\`
![ignored alt](image.png)
\`\`\`ts
const ignored = true;
\`\`\`
<span>HTML text</span>
`;

        expect(stripMarkdown(markdown)).toBe(
            "Heading bold link inline HTML text",
        );
    });

    it("compacts repeated whitespace", () => {
        expect(stripMarkdown("first\n\n\tsecond   third")).toBe(
            "first second third",
        );
    });
});

describe("buildSearchIndexItem", () => {
    it("builds an English search item with normalized body content", () => {
        const item = buildSearchIndexItem(
            post(
                {
                    title: "Typed search",
                    description: "Search description",
                    slug: "typed-search",
                    pubDate: "2026-08-08",
                    lang: "en",
                    tags: ["TypeScript", "Astro"],
                },
                "## Search **body**",
            ),
        );

        expect(item).toEqual({
            title: "Typed search",
            description: "Search description",
            url: "/en/blog/typed-search/",
            pubDate: "2026-08-08",
            tags: ["TypeScript", "Astro"],
            content: "Search body",
        });
    });

    it("defaults optional tags and body for Chinese posts", () => {
        const item = buildSearchIndexItem(
            post({
                title: "中文搜索",
                description: "搜索描述",
                slug: "中文搜索",
                pubDate: "2026-08-07",
                lang: "zh",
            }),
        );

        expect(item.tags).toEqual([]);
        expect(item.content).toBe("");
        expect(item.url).toBe("/blog/中文搜索/");
    });
});

describe("prepared search index", () => {
    const item = {
        title: "中文",
        description: "Search",
        content: "Astro 正文",
        tags: [],
        pubDate: "2026-01-01",
        url: "/blog/example/",
    };

    it("matches every term and ranks exact tags above title and body", () => {
        const body = preparePost(item);
        const title = preparePost({ ...item, title: "ASTRO" });
        const tag = preparePost({ ...item, tags: ["Astro"] });
        const index = [body, title, tag];
        const terms = getTerms("  aStRo  正文 ");
        expect(rankPosts(index, terms)).toEqual([tag, title, body]);
        expect(rankPosts(index, getTerms("astro missing"))).toEqual([]);
        expect(createSnippet(body, terms)).toBe("Astro 正文");
    });

    it("uses recency for ties and falls back to the original description", () => {
        const older = preparePost(item);
        const newer = preparePost({ ...item, content: "", pubDate: "2026-02-01" });
        const terms = getTerms("search");
        expect(rankPosts([older, newer], terms)).toEqual([newer, older]);
        expect(createSnippet(newer, terms)).toBe("Search");
    });
});
