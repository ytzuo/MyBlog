export const isMermaidCodeBlock = (
    pre: Element | null,
    code: Element | null,
): boolean => {
    if (!pre && !code) return false;

    const preLanguage =
        pre instanceof HTMLElement ? pre.dataset.language : "";
    if (preLanguage?.toLowerCase() === "mermaid") return true;

    const preClassName = pre?.className || "";
    if (/(^|\s)language-mermaid(\s|$)/.test(preClassName))
        return true;

    const codeClassName = code?.className || "";
    return /(^|\s)language-mermaid(\s|$)/.test(codeClassName);
};

// 从 pre/code 元素提取语言标识
export const extractLanguage = (
    pre: HTMLElement,
    code: HTMLElement,
): string => {
    const fromData = pre.dataset.language || "";
    if (fromData) return fromData;
    const match = code.className.match(/(?:^|\s)language-(\S+)/);
    return match ? match[1] : "";
};

const languageLabels: Record<string, string> = {
    js: "JavaScript",
    javascript: "JavaScript",
    ts: "TypeScript",
    typescript: "TypeScript",
    jsx: "JSX",
    tsx: "TSX",
    java: "Java",
    kotlin: "Kotlin",
    kt: "Kotlin",
    py: "Python",
    python: "Python",
    go: "Go",
    rs: "Rust",
    rust: "Rust",
    rb: "Ruby",
    php: "PHP",
    swift: "Swift",
    cs: "C#",
    cpp: "C++",
    c: "C",
    sh: "Shell",
    bash: "Bash",
    zsh: "Zsh",
    css: "CSS",
    scss: "SCSS",
    less: "Less",
    html: "HTML",
    xml: "XML",
    svg: "SVG",
    json: "JSON",
    yaml: "YAML",
    yml: "YAML",
    toml: "TOML",
    md: "Markdown",
    mdx: "MDX",
    sql: "SQL",
    astro: "Astro",
    vue: "Vue",
    svelte: "Svelte",
    text: "",
    txt: "",
    plaintext: "",
};

// 语言标识 → 友好显示名
export const formatLangLabel = (lang: string): string => {
    const key = lang.toLowerCase();
    return key in languageLabels ? languageLabels[key] : lang;
};
