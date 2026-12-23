import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";
import { encryptField, encryptJson } from "../src/lib/crypto";
import { parseQuestionsFromXlsx } from "../src/lib/excel";

const prisma = new PrismaClient();

const PREDEFINED_MAIN_SECTIONS = [
  {
    name: "CVAP",
    nameZh: "CVAP 虛擬資產專業課程",
    slug: "cvap",
    descriptionEn:
      "Specialist post-training examination covering the HKSI CVAP core curriculum: virtual asset foundations, VA-related regulations, and AML.",
    descriptionZh:
      "涵蓋 HKSI CVAP 核心課程之模擬考試：虛擬資產基礎、虛擬資產相關法規及打擊洗錢合規。",
    iconKey: "coins",
    colorHex: "#d97706",
    sortOrder: 1,
  },
  {
    name: "CAMS",
    nameZh: "CAMS 公認反洗錢師",
    slug: "cams",
    descriptionEn:
      "Anti-money laundering compliance standards, risk assessment, investigation protocols, and financial crime controls.",
    descriptionZh:
      "反洗錢合規標準、風險評估、調查程序及金融犯罪防範控制。",
    iconKey: "shield",
    colorHex: "#0f766e",
    sortOrder: 2,
  },
  {
    name: "IIQE Paper I",
    nameZh: "IIQE 卷一 保險原理及實務",
    slug: "iiqe-paper-1",
    descriptionEn:
      "Core IIQE paper for insurance principles, policy structure, legal concepts, ethics, and Hong Kong insurance regulation.",
    descriptionZh:
      "保險中介人資格考試核心試卷：保險原理、保單結構、法律概念、職業道德及香港保險監管。",
    iconKey: "file",
    colorHex: "#0284c7",
    sortOrder: 3,
  },
  {
    name: "IIQE Paper II",
    nameZh: "IIQE 卷二 一般保險",
    slug: "iiqe-paper-2",
    descriptionEn:
      "General insurance paper covering property, liability, motor, underwriting, claims, and commercial policy handling.",
    descriptionZh:
      "一般保險試卷：涵蓋財產保險、責任保險、汽車保險、核保、理賠及商業保單處理。",
    iconKey: "briefcase",
    colorHex: "#dc2626",
    sortOrder: 4,
  },
  {
    name: "IIQE Paper III",
    nameZh: "IIQE 卷三 長期保險",
    slug: "iiqe-paper-3",
    descriptionEn:
      "Life and long-term insurance paper covering protection needs, policy types, riders, servicing, and intermediary duties.",
    descriptionZh:
      "長期保險試卷：涵蓋保障需要、保單類型、附加保障、客戶服務及中介人職責。",
    iconKey: "users",
    colorHex: "#ea580c",
    sortOrder: 5,
  },
  {
    name: "IIQE Paper V",
    nameZh: "IIQE 卷五 投資相連長期保險",
    slug: "iiqe-paper-5",
    descriptionEn:
      "ILAS-focused paper covering linked structures, charges, switching, disclosures, suitability, and post-sale servicing.",
    descriptionZh:
      "投資相連長期保險試卷：涵蓋相連結構、收費、轉換、資料披露、合適性評估及售後服務。",
    iconKey: "trending",
    colorHex: "#4f46e5",
    sortOrder: 6,
  },
  {
    name: "CIIA Final",
    nameZh: "CIIA 註冊國際投資分析師",
    slug: "ciia-final",
    descriptionEn:
      "Advanced investment-analysis examination covering valuation, portfolio management, market analysis, and derivatives.",
    descriptionZh:
      "高級投資分析師考試：涵蓋估值模型、投資組合管理、市場分析及衍生工具。",
    iconKey: "bar-chart",
    colorHex: "#16a34a",
    sortOrder: 7,
  },
  {
    name: "HK Gold Exchange",
    nameZh: "香港黃金交易所專業試",
    slug: "hk-gold-exchange",
    descriptionEn:
      "Specialist examination covering Hong Kong gold market structure, precious metals dealing practice, and compliance.",
    descriptionZh:
      "香港黃金市場結構、貴金屬交易實務及合規監管專業試。",
    iconKey: "award",
    colorHex: "#ca8a04",
    sortOrder: 8,
  },
  {
    name: "HKSI Paper 1",
    nameZh: "HKSI 卷一 證券及期貨從業員基本法規",
    slug: "hksi-paper-1",
    descriptionEn:
      "Fundamentals of Securities and Futures Regulation in Hong Kong under the SFO and SFC codes.",
    descriptionZh:
      "香港《證券及期貨條例》及證監會守則之證券及期貨從業員基本法規。",
    iconKey: "landmark",
    colorHex: "#2563eb",
    sortOrder: 9,
  },
  {
    name: "HKSI Paper 2",
    nameZh: "HKSI 卷二 證券規例",
    slug: "hksi-paper-2",
    descriptionEn:
      "Regulation of Securities covering dealing practices, listing rules, market misconduct, and client asset protection.",
    descriptionZh:
      "證券規例：涵蓋證券交易實務、上市規則、市場失當行為及客戶資產保障。",
    iconKey: "scale",
    colorHex: "#7c3aed",
    sortOrder: 10,
  },
];

async function main() {
  // 1. Seed SiteSettings
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
    },
  });

  // 2. Seed default AdminUser
  const adminEmail = "admin@mingnav.com";
  const adminPasswordHash = await hashPassword("Admin@CVAP2026!");

  const admin = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "MINGNAV Super Admin",
      passwordHash: adminPasswordHash,
      role: "SUPER_ADMIN",
      mfaEnabled: false,
      isActive: true,
    },
  });
  console.log(`Seeded AdminUser: ${admin.email} (role: ${admin.role})`);

  // 3. Seed sample CandidateUser for testing login-required mode
  const candidatePassHash = await hashPassword("Demo@2026!");
  const demoCandidate = await prisma.candidateUser.upsert({
    where: { username: "demo_user" },
    update: {},
    create: {
      username: "demo_user",
      passwordHash: candidatePassHash,
      fullName: "Demo Candidate",
      email: "demo_user@mingnav.com",
      isActive: true,
    },
  });
  console.log(`Seeded CandidateUser: ${demoCandidate.username}`);

  // 4. Seed Main Sections
  let cvapMainSectionId = "";
  for (const ms of PREDEFINED_MAIN_SECTIONS) {
    const created = await prisma.mainSection.upsert({
      where: { slug: ms.slug },
      update: {},
      create: ms,
    });
    if (ms.slug === "cvap") {
      cvapMainSectionId = created.id;
    }
  }
  console.log(`Seeded ${PREDEFINED_MAIN_SECTIONS.length} Main Sections`);

  // 5. Seed default Sub-Section ("CVAP demo") under CVAP Main Section
  const section = await prisma.section.upsert({
    where: { slug: "cvap-demo" },
    update: {
      mainSectionId: cvapMainSectionId,
      nameZh: "CVAP 示範題庫",
    },
    create: {
      mainSectionId: cvapMainSectionId,
      name: "CVAP demo",
      nameZh: "CVAP 示範題庫",
      slug: "cvap-demo",
      description: "HKSI / CVAP Virtual Asset Mock Exam Demo Section (10 Questions)",
      sortOrder: 1,
      requiresLogin: false,
    },
  });
  console.log(`Seeded Sub-Section: ${section.name}`);

  // 6. Seed 10 CVAP Demo Questions directly from embedded Excel workbook
  const xlsxPath = path.join(
    process.cwd(),
    "prisma",
    "seed-data",
    "Question-CVAP-demo-10.xlsx"
  );

  if (!fs.existsSync(xlsxPath)) {
    throw new Error(`Missing seed workbook at ${xlsxPath}`);
  }

  const buffer = fs.readFileSync(xlsxPath);
  const { questions, errors } = await parseQuestionsFromXlsx(buffer);
  if (errors.length > 0) {
    console.warn("Excel parse warnings:", errors);
  }

  const createdQuestionIds: string[] = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const qid = 120 + i;

    const record = await prisma.question.upsert({
      where: { qid },
      update: {
        sectionId: section.id,
        questionType: q.questionType,
        questionRaw: q.questionRaw,
        questionEn: q.questionEn,
        questionZh: q.questionZh,
        options: q.options as unknown as object,
        correctAnswerEnc: encryptJson(q.correctKeys),
        explanationEnc: encryptField(q.explanation),
        noOfAnswers: q.noOfAnswers,
        marks: q.marks,
        negativeMarksPct: q.negativeMarksPct,
        difficultyLevel: q.difficultyLevel,
        directionId: q.directionId,
        isTestMaker: q.isTestMaker,
        tags: q.tags,
        answerOption: q.answerOption,
      },
      create: {
        sectionId: section.id,
        qid,
        questionType: q.questionType,
        questionRaw: q.questionRaw,
        questionEn: q.questionEn,
        questionZh: q.questionZh,
        options: q.options as unknown as object,
        correctAnswerEnc: encryptJson(q.correctKeys),
        explanationEnc: encryptField(q.explanation),
        noOfAnswers: q.noOfAnswers,
        marks: q.marks,
        negativeMarksPct: q.negativeMarksPct,
        difficultyLevel: q.difficultyLevel,
        directionId: q.directionId,
        isTestMaker: q.isTestMaker,
        tags: q.tags,
        answerOption: q.answerOption,
      },
    });
    createdQuestionIds.push(record.id);
  }
  console.log(
    `Seeded ${createdQuestionIds.length} encrypted questions (QID 120-${119 + createdQuestionIds.length})`
  );

  // 7. Seed default Exam ("MINGNAV - CVAP demo 10 questions") linked to Sub-Section
  const exam = await prisma.exam.upsert({
    where: { slug: "cvap-demo-10-questions" },
    update: {
      subSectionId: section.id,
    },
    create: {
      slug: "cvap-demo-10-questions",
      name: "MINGNAV - CVAP demo 10 questions",
      brandName: "MINGNAV GROUP",
      status: "PUBLISHED",
      subSectionId: section.id,
      requiresLogin: false,
      durationMinutes: 15,
      negativeMarksMode: "DO_NOT_APPLY",
      questionPickingMode: "AUTO_PICK",
      autoPickCount: 10,
      allowEarlySubmit: true,
      availabilityType: "ALWAYS",
      displayCountdown: true,
      assignTo: "LINKS",
      allowPartialMarks: false,
      showResultIn: "PERCENTAGE",
      decimalPlaces: 0,
      resultType: "PASS_FAIL",
      minPassPercentage: 80,
      examMode: "TEST",
      allowQuestionBack: true,
      allowSectionBack: true,
      disabilityAllowance: false,
      certificateEnabled: false,
      displayResults: "DETAILED_REPORT",
      displayAfterElapsed: false,
      allowCandidateReview: true,
      questionOrder: "DO_NOT_SHUFFLE",
      shuffleAcrossSections: false,
      textHighlighter: true,
      questionDisplay: "ONE_PER_PAGE",
      screenType: "Default",
      interfaceLanguage: "en",
      mandatoryAllQuestions: false,
    },
  });

  await prisma.examQuestion.deleteMany({ where: { examId: exam.id } });
  await prisma.examQuestion.createMany({
    data: createdQuestionIds.map((questionId, idx) => ({
      examId: exam.id,
      questionId,
      sortOrder: idx + 1,
    })),
  });

  console.log(
    `Seeded Exam: "${exam.name}" (slug: ${exam.slug}) with ${createdQuestionIds.length} questions.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
