import type { CollectionEntry } from "astro:content";
import { getPostUrl } from "./i18n";

export interface SearchIndexItem {
    title: string;
    description: string;
    url: string;
    pubDate: string;
    tags: string[];
    content: string;
}

type BlogEntryWithBody = CollectionEntry<"blog"> & {
    body?: string;
};

const compactWhitespace = (value: string): string =>
    value.replace(/\s+/g, " ").trim();

export const stripMarkdown = (value: string): string =>
    compactWhitespace(
        value
            .replace(/^---[\s\S]*?---/, " ")
            .replace(/```[\s\S]*?```/g, " ")
            .replace(/`([^`]+)`/g, "$1")
            .replace(/!\[[^\]]*]\([^)]+\)/g, " ")
            .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
            .replace(/^#{1,6}\s+/gm, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/[*_~>`#-]/g, " "),
    );

export const buildSearchIndexItem = (
    post: BlogEntryWithBody,
): SearchIndexItem => ({
    title: post.data.title,
    description: post.data.description,
    url: getPostUrl(post),
    pubDate: post.data.pubDate,
    tags: post.data.tags ?? [],
    content: stripMarkdown(post.body ?? ""),
});

const normalize = (value: string): string => value.toLocaleLowerCase();

export const preparePost = (post: SearchIndexItem) => ({
    ...post,
    timestamp: Date.parse(post.pubDate),
    normalized: {
        title: normalize(post.title),
        description: normalize(post.description),
        content: normalize(post.content),
        tags: post.tags.map(normalize),
    },
});

export type PreparedPost = ReturnType<typeof preparePost>;
export const getTerms = (query: string): string[] =>
    normalize(query).split(/\s+/).filter(Boolean);

const scorePost = (post: PreparedPost, terms: string[]): number => {
    const { title, description, content, tags } = post.normalized;

    let score = 0;
    for (const term of terms) {
        let termScore = 0;
        if (title.includes(term)) termScore += 16;
        if (description.includes(term)) termScore += 7;
        if (content.includes(term)) termScore += 2;
        if (tags.some((tag) => tag === term)) termScore += 14;
        if (tags.some((tag) => tag.includes(term))) termScore += 8;
        if (termScore === 0) return 0;
        score += termScore;
    }

    return score;
};

export const createSnippet = (
    post: PreparedPost,
    terms: string[],
): string => {
    const source = post.content || post.description;
    const normalizedSource = post.normalized.content || post.normalized.description;
    const firstMatch = terms
        .map((term) => normalizedSource.indexOf(term))
        .filter((index) => index >= 0)
        .sort((a, b) => a - b)[0];
    const start =
        firstMatch === undefined ? 0 : Math.max(0, firstMatch - 56);
    const end = Math.min(source.length, start + 150);
    const prefix = start > 0 ? "..." : "";
    const suffix = end < source.length ? "..." : "";
    return `${prefix}${source.slice(start, end)}${suffix}`;
};

export const rankPosts = (index: PreparedPost[], terms: string[]): PreparedPost[] => {
    if (!terms.length) return [];
    const matches = [];
    for (const post of index) {
        const score = scorePost(post, terms);
        if (score > 0) matches.push({ post, score });
    }
    return matches
        .sort((a, b) => b.score - a.score || b.post.timestamp - a.post.timestamp)
        .map(({ post }) => post);
};
