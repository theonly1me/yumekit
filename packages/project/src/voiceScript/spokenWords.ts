const smallNumbers = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const tensWords = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];
const groupWords = [
  { size: 1_000_000_000, word: "billion" },
  { size: 1_000_000, word: "million" },
  { size: 1000, word: "thousand" },
];
const largestNumber = 999_999_999_999;

function wordsBelowThousand(value: number): string[] {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  const hundredWords =
    hundreds > 0 ? [smallNumbers[hundreds] ?? "", "hundred"] : [];
  if (rest === 0) return hundredWords;
  if (rest < 20) return [...hundredWords, smallNumbers[rest] ?? ""];
  const ones = rest % 10;
  return [
    ...hundredWords,
    tensWords[Math.floor(rest / 10)] ?? "",
    ...(ones > 0 ? [smallNumbers[ones] ?? ""] : []),
  ];
}

export function numberWordsOf(value: number): string[] {
  if (value === 0) return ["zero"];
  let rest = value;
  const words: string[] = [];
  for (const group of groupWords) {
    const count = Math.floor(rest / group.size);
    if (count > 0) words.push(...wordsBelowThousand(count), group.word);
    rest %= group.size;
  }
  return [...words, ...wordsBelowThousand(rest)];
}

function spokenFormOf(word: string): string[] {
  if (!/^\d+$/.test(word)) return [word];
  const value = Number(word);
  return value > largestNumber ? [word] : numberWordsOf(value);
}

export function spokenWordsOf(text: string): string[] {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replaceAll(/[‘’]/g, "'")
    .replaceAll(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replaceAll("%", " percent ")
    .replaceAll("&", " and ")
    .split(/[^\p{L}\p{N}']+/u)
    .map((word) => word.replace(/^'+|'+$/g, ""))
    .filter((word) => word !== "")
    .flatMap(spokenFormOf);
}
