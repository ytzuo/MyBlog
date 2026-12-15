// @vitest-environment node

import type { CollectionEntry } from "astro:content";
import { describe, expect, it } from "vitest";
import {
    buildSearchIndexItem,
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

    it("preserves hyphens and underscores inside words and identifiers", () => {
        expect(stripMarkdown("UTF-8 view-transitions `snake_case` 用户_ID")).toBe(
            "UTF-8 view-transitions snake_case 用户_ID",
        );
    });

    it("removes Markdown markers around searchable text", () => {
        const markdown = `## Heading
- *bold* _italic_ ~~del~~
---
> _snake_case_ **view-transitions**`;

        expect(stripMarkdown(markdown)).toBe(
            "Heading bold italic del snake_case view-transitions",
        );
    });

    it("removes tilde and backtick code blocks while keeping surrounding text", () => {
        const markdown = `before
~~~ts
const ignored = true;
~~~
between
\`\`\`
ignored too
\`\`\`
after`;

        expect(stripMarkdown(markdown)).toBe("before between after");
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
