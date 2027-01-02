declare module 'hypher' {
  interface HyphenationPattern {
    leftmin: number;
    rightmin: number;
    patterns: Record<string, string>;
  }

  export default class Hypher {
    constructor(language: HyphenationPattern);
    hyphenate(word: string): string[];
    hyphenateText(text: string, minLength?: number): string;
  }
}

declare module 'hyphenation.nb-no' {
  const pattern: {
    leftmin: number;
    rightmin: number;
    patterns: Record<string, string>;
  };
  export default pattern;
}

declare module 'hyphenation.en-gb' {
  const pattern: {
    leftmin: number;
    rightmin: number;
    patterns: Record<string, string>;
  };
  export default pattern;
}
