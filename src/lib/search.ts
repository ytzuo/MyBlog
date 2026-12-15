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
            .replace(/(```|~~~)[\s\S]*?\1/g, " ")
            .replace(/`([^`]+)`/g, "$1")
            .replace(/!\[[^\]]*]\([^)]+\)/g, " ")
            .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
            .replace(/^#{1,6}\s+/gm, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/[*~>`#]/g, " ")
            .replace(/(?<![\p{L}\p{N}])[-_]|[-_](?![\p{L}\p{N}])/gu, " "),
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
