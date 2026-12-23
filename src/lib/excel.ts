import ExcelJS from "exceljs";

export interface QuestionOptionItem {
  key: string; // "A", "B", "C", "D", ...
  raw: string;
  en: string;
  zh: string;
}

export interface ParsedExcelQuestion {
  rowNumber: number;
  no: number | null;
  questionType: string;
  questionRaw: string;
  questionEn: string;
  questionZh: string;
  options: QuestionOptionItem[];
  correctKeys: string[];
  noOfAnswers: number;
  explanation: string;
  marks: number;
  directionId: string | null;
  difficultyLevel: number;
  isTestMaker: boolean;
  tags: string | null;
  answerOption: number;
  negativeMarksPct: number;
}

const OPTION_KEYS = ["A", "B", "C", "D", "E", "F", "G", "H"];

export function splitBilingualText(raw: string): { en: string; zh: string } {
  const cleaned = raw.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return { en: "", zh: "" };

  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length >= 2) {
    const hasCjk = (text: string) => /[\u4e00-\u9fff]/.test(text);
    const enParts: string[] = [];
    const zhParts: string[] = [];
    for (const p of paragraphs) {
      if (hasCjk(p) && !/^[A-Za-z0-9\s.,;:?!'"()\-/%]+$/.test(p)) {
        // Check if paragraph is purely Chinese or starts with English
        const latinCount = (p.match(/[A-Za-z]/g) ?? []).length;
        const cjkCount = (p.match(/[\u4e00-\u9fff]/g) ?? []).length;
        if (cjkCount > latinCount * 0.25) {
          zhParts.push(p);
        } else {
          enParts.push(p);
        }
      } else {
        enParts.push(p);
      }
    }
    if (enParts.length > 0 && zhParts.length > 0) {
      return { en: enParts.join("\n\n"), zh: zhParts.join("\n\n") };
    }
  }

  return { en: cleaned, zh: cleaned };
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((r) => r.text).join("").trim();
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
    if ("result" in value && value.result !== undefined) {
      return String(value.result).trim();
    }
  }
  return String(value).trim();
}

function parseCorrectAnswerTokens(
  raw: string,
  maxOptions: number
): string[] {
  const tokens = raw
    .split(/[,;|/\s]+/)
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean);

  const resolved: string[] = [];
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) {
      const idx = parseInt(tok, 10) - 1;
      if (idx >= 0 && idx < maxOptions) {
        resolved.push(OPTION_KEYS[idx]);
      }
    } else if (OPTION_KEYS.slice(0, maxOptions).includes(tok)) {
      resolved.push(tok);
    }
  }
  return Array.from(new Set(resolved));
}

export async function parseQuestionsFromXlsx(
  buffer: ArrayBuffer | Buffer
): Promise<{ questions: ParsedExcelQuestion[]; errors: string[] }> {
  const workbook = new ExcelJS.Workbook();
  const nodeBuf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  await workbook.xlsx.load(nodeBuf as unknown as Parameters<typeof workbook.xlsx.load>[0]);

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { questions: [], errors: ["Excel file contains no worksheets."] };
  }

  const headerRow = sheet.getRow(1);
  const colIndexByName = new Map<string, number>();
  headerRow.eachCell((cell, colNumber) => {
    const key = cellToString(cell.value).toLowerCase().replace(/\s+/g, "");
    if (key) colIndexByName.set(key, colNumber);
  });

  const requiredCols = ["question", "answer1", "answer2", "correctanswer"];
  for (const req of requiredCols) {
    if (!colIndexByName.has(req)) {
      return {
        questions: [],
        errors: [
          `Missing required column "${req}". Please use the sample .xlsx template.`,
        ],
      };
    }
  }

  const getCell = (row: ExcelJS.Row, colName: string): string => {
    const idx = colIndexByName.get(colName.toLowerCase().replace(/\s+/g, ""));
    if (!idx) return "";
    return cellToString(row.getCell(idx).value);
  };

  const questions: ParsedExcelQuestion[] = [];
  const errors: string[] = [];

  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const questionRaw = getCell(row, "Question");
    const ans1 = getCell(row, "Answer1");
    if (!questionRaw && !ans1) continue; // skip blank rows

    if (!questionRaw) {
      errors.push(`Row ${r}: Question text is empty.`);
      continue;
    }

    const options: QuestionOptionItem[] = [];
    for (let i = 0; i < 8; i++) {
      const rawOpt = getCell(row, `Answer${i + 1}`);
      if (rawOpt) {
        const split = splitBilingualText(rawOpt);
        options.push({
          key: OPTION_KEYS[i],
          raw: rawOpt,
          en: split.en,
          zh: split.zh,
        });
      }
    }

    if (options.length < 2) {
      errors.push(`Row ${r}: At least 2 answer options (Answer1, Answer2) are required.`);
      continue;
    }

    const rawCorrect = getCell(row, "correctanswer");
    const correctKeys = parseCorrectAnswerTokens(rawCorrect, options.length);
    if (correctKeys.length === 0) {
      errors.push(
        `Row ${r}: Invalid correctanswer "${rawCorrect}". Use 1-${options.length} or A-${OPTION_KEYS[options.length - 1]}.`
      );
      continue;
    }

    const noRaw = getCell(row, "No");
    const noParsed = noRaw && /^\d+$/.test(noRaw) ? parseInt(noRaw, 10) : null;
    const marksRaw = parseFloat(getCell(row, "Marks"));
    const diffRaw = parseInt(getCell(row, "DifficultyLevel"), 10);
    const negRaw = parseFloat(getCell(row, "Negativemarks(%)"));
    const ansOptRaw = parseInt(getCell(row, "Answeroption"), 10);
    const isTmRaw = getCell(row, "Istestmaker");

    const qSplit = splitBilingualText(questionRaw);

    questions.push({
      rowNumber: r,
      no: noParsed,
      questionType: getCell(row, "QuestionType") || "Multiple Choice (Radiobutton)",
      questionRaw,
      questionEn: qSplit.en,
      questionZh: qSplit.zh,
      options,
      correctKeys,
      noOfAnswers: options.length,
      explanation: getCell(row, "Explanation"),
      marks: Number.isFinite(marksRaw) && marksRaw > 0 ? marksRaw : 1,
      directionId: getCell(row, "DirectionID") || null,
      difficultyLevel:
        Number.isFinite(diffRaw) && diffRaw >= 1 && diffRaw <= 3 ? diffRaw : 2,
      isTestMaker: isTmRaw === "" ? true : isTmRaw === "1" || isTmRaw.toLowerCase() === "true",
      tags: getCell(row, "Tags") || null,
      answerOption: Number.isFinite(ansOptRaw) ? ansOptRaw : 1,
      negativeMarksPct: Number.isFinite(negRaw) && negRaw >= 0 ? negRaw : 0,
    });
  }

  return { questions, errors };
}

export async function generateSampleXlsxBuffer(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Questions");

  const headers = [
    "No",
    "QuestionType",
    "Question",
    "Answer1",
    "Answer2",
    "Answer3",
    "Answer4",
    "Answer5",
    "Answer6",
    "Answer7",
    "Answer8",
    "correctanswer",
    "Noofanswers",
    "Explanation",
    "Marks",
    "DirectionID",
    "DifficultyLevel",
    "Istestmaker",
    "Tags",
    "Answeroption",
    "Negativemarks(%)",
  ];

  sheet.addRow(headers);
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E3A5F" },
  };

  sheet.addRow([
    1,
    "Multiple Choice (Radiobutton)",
    "Sample bilingual question stem in English.\n\n中文繁體示範題目內容。",
    "Option A in English.\n\n選項 A 中文。",
    "Option B in English.\n\n選項 B 中文。",
    "Option C in English.\n\n選項 C 中文。",
    "Option D in English.\n\n選項 D 中文。",
    "",
    "",
    "",
    "",
    4,
    4,
    "Option D is correct because ...\n\n選項 D 正確，原因為...",
    1,
    "",
    2,
    1,
    "CVAP,Custody",
    1,
    0,
  ]);

  sheet.columns.forEach((col, i) => {
    col.width = i >= 2 && i <= 6 ? 34 : i === 13 ? 42 : 16;
  });

  const instructions = workbook.addWorksheet("Instructions");
  instructions.addRow(["Column", "Required", "Description"]);
  instructions.getRow(1).font = { bold: true };
  const notes: Array<[string, string, string]> = [
    ["No", "Optional", "Sequence number or QID reference (integer)."],
    ["QuestionType", "Optional", "Default: Multiple Choice (Radiobutton)."],
    ["Question", "Yes", "Bilingual question stem (separate EN and ZH paragraphs with a blank line)."],
    ["Answer1 - Answer4", "Yes (min 2)", "Options A to D (Answer5-Answer8 optional)."],
    ["correctanswer", "Yes", "1-based option index (1=A, 2=B, 3=C, 4=D) or letter (A-H)."],
    ["Noofanswers", "Optional", "Total number of options provided (auto-detected if omitted)."],
    ["Explanation", "Optional", "Detailed bilingual explanation shown during post-exam Review."],
    ["Marks", "Optional", "Default 1 mark per question."],
    ["DifficultyLevel", "Optional", "1 = Easy, 2 = Avg (Default), 3 = Hard."],
    ["Negativemarks(%)", "Optional", "Percentage of question marks deducted on wrong answer (0-100)."],
  ];
  for (const row of notes) instructions.addRow(row);
  instructions.getColumn(1).width = 22;
  instructions.getColumn(2).width = 14;
  instructions.getColumn(3).width = 65;

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
