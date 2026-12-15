import { describe, expect, it } from "vitest";
import {
    extractLanguage,
    formatLangLabel,
    isMermaidCodeBlock,
} from "../src/lib/codeBlock";

describe("formatLangLabel", () => {
    it.each([
        ["js", "JavaScript"],
        ["ts", "TypeScript"],
        ["py", "Python"],
        ["rs", "Rust"],
        ["sh", "Shell"],
        ["yml", "YAML"],
        ["TsX", "TSX"],
        ["text", ""],
        ["txt", ""],
        ["plaintext", ""],
        ["CustomLang", "CustomLang"],
    ])("formats %s as %j", (language, label) => {
        expect(formatLangLabel(language)).toBe(label);
    });
});

describe("extractLanguage", () => {
    it("prefers a non-empty pre data-language over code classes", () => {
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        pre.dataset.language = "TS";
        code.className = "language-js";
        expect(extractLanguage(pre, code)).toBe("TS");

        pre.dataset.language = "";
        expect(extractLanguage(pre, code)).toBe("js");
    });

    it.each([
        ["highlight language-objective-c language-js", "objective-c"],
        ["language-c++", "c++"],
        ["other-language-js language-", ""],
        ["", ""],
    ])("extracts the first language from %j", (classes, expected) => {
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        code.className = classes;
        expect(extractLanguage(pre, code)).toBe(expected);
    });
});

describe("isMermaidCodeBlock", () => {
    it("returns false when both elements are missing", () => {
        expect(isMermaidCodeBlock(null, null)).toBe(false);
    });

    it("matches the whole pre data-language case-insensitively", () => {
        const pre = document.createElement("pre");
        pre.dataset.language = "MerMaid";
        expect(isMermaidCodeBlock(pre, null)).toBe(true);
        pre.dataset.language = "mermaid-js";
        expect(isMermaidCodeBlock(pre, null)).toBe(false);
    });

    it("recognizes a Mermaid class even with a different pre language", () => {
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        pre.dataset.language = "js";
        code.className = "language-mermaid";
        expect(isMermaidCodeBlock(pre, code)).toBe(true);
    });

    it.each([
        ["language-mermaid", true],
        ["highlight\tlanguage-mermaid extra", true],
        ["language-Mermaid", false],
        ["language-mermaid-extra", false],
        ["other-language-mermaid", false],
        ["mermaid", false],
    ] as const)("checks the exact class on pre or code for %j", (classes, expected) => {
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        pre.className = code.className = classes;
        expect(isMermaidCodeBlock(pre, null)).toBe(expected);
        expect(isMermaidCodeBlock(null, code)).toBe(expected);
    });
});
