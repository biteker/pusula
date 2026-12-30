import "dotenv/config";
import { and, count, eq } from "drizzle-orm";
import { db, getPool, type AppDatabase } from "@/db";
import {
  accounts,
  appSettings,
  coachingSessions,
  mockExams,
  questionCards,
  resources,
  studyTasks,
  users,
} from "@/db/schema";
import type { UserRole } from "@/domain/rbac/permissions";
import { GRADE7_75_TEMPLATE } from "@/domain/exams/net-engine";
import { addDaysIso, getIstanbulDateString } from "@/domain/time/istanbul";
import { hashPasswordForAccount } from "@/server/auth";
import { saveUploadedQuestionImage } from "@/server/storage";
import {
  listTopicsByPeriod,
  saveTopicCoachNote,
  seedDefaultTopics,
  setTopicNeedsReview,
  updateMathTopicMastery,
} from "@/server/services/curriculum-service";
import {
  completeStudyTask,
  createResource,
  createStudyTask,
} from "@/server/services/planning-service";
import { createCoachingSession } from "@/server/services/coaching-service";
import {
  createQuestionCard,
  recordCoachSolutionAndSchedule,
} from "@/server/services/questions-service";
import { addExamMistake, createMockExam } from "@/server/services/exams-service";

export interface SeedAccountSpec {
  id: string;
  username: "huseyin" | "melis" | "gulsah";
  name: string;
  email: string;
  role: UserRole;
  password: string;
}

// 1x1 valid PNG bytes for demo question image seeding
const DEMO_PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

export async function seedCoreFamilyData(
  options: {
    database?: AppDatabase;
    coachPassword?: string;
    studentPassword?: string;
    viewerPassword?: string;
    studentName?: string;
    overwritePasswords?: boolean;
  } = {},
): Promise<{ accountsCreatedOrVerified: number; topicsInserted: number }> {
  const database = options.database ?? db;
  const studentName =
    options.studentName?.trim() ||
    process.env.SEED_STUDENT_NAME?.trim() ||
    "Melis";

  const familySpecs: SeedAccountSpec[] = [
    {
      id: "family-user-baba",
      username: "huseyin",
      name: "Hüseyin",
      email: "huseyin@pusula.aile.local",
      role: "coach",
      password:
        options.coachPassword ||
        process.env.SEED_COACH_PASSWORD ||
        "Baba2028!",
    },
    {
      id: "family-user-kizim",
      username: "melis",
      name: studentName,
      email: "melis@pusula.aile.local",
      role: "student",
      password:
        options.studentPassword ||
        process.env.SEED_STUDENT_PASSWORD ||
        "Kizim2028!",
    },
    {
      id: "family-user-anne",
      username: "gulsah",
      name: "Gülşah",
      email: "gulsah@pusula.aile.local",
      role: "viewer",
      password:
        options.viewerPassword ||
        process.env.SEED_VIEWER_PASSWORD ||
        "Anne2028!",
    },
  ];

  for (const spec of familySpecs) {
    const existingUser = await database
      .select()
      .from(users)
      .where(eq(users.id, spec.id))
      .limit(1);

    let userId = spec.id;
    if (existingUser.length === 0) {
      await database.insert(users).values({
        id: spec.id,
        name: spec.name,
        email: spec.email,
        emailVerified: true,
        username: spec.username,
        displayUsername: spec.username,
        role: spec.role,
      });
    } else {
      userId = existingUser[0].id;
      await database
        .update(users)
        .set({
          name: spec.name,
          email: spec.email,
          role: spec.role,
          username: spec.username,
          displayUsername: spec.username,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
    }

    const existingAccount = await database
      .select()
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, userId),
          eq(accounts.providerId, "credential"),
        ),
      )
      .limit(1);

    if (existingAccount.length === 0) {
      const passwordHash = await hashPasswordForAccount(spec.password);
      await database.insert(accounts).values({
        id: `acc-${userId}`,
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
      });
    } else if (options.overwritePasswords) {
      const passwordHash = await hashPasswordForAccount(spec.password);
      await database
        .update(accounts)
        .set({
          password: passwordHash,
          updatedAt: new Date(),
        })
        .where(eq(accounts.id, existingAccount[0].id));
    }
  }

  await database
    .insert(appSettings)
    .values({
      id: "default",
      studentDisplayName: studentName,
      activePeriod: "GRADE_7",
      targetLgsDate: "2028-06-04",
      showCountdownToStudent: false,
      weeklyQuestionGoal: 250,
    })
    .onConflictDoNothing();

  const topicSeed = await seedDefaultTopics(database);

  return {
    accountsCreatedOrVerified: familySpecs.length,
    topicsInserted: topicSeed.inserted,
  };
}

/**
 * Populates realistic 7th-grade family demo records when `--demo` is passed.
 * Idempotent: skips inserting duplicate demo records if study_tasks or mock_exams already exist.
 */
export async function seedDemoShowcaseData(
  options: { database?: AppDatabase; uploadRootDir?: string } = {},
): Promise<{ demoApplied: boolean }> {
  const database = options.database ?? db;
  const baba = { id: "family-user-baba", role: "coach" as const };
  const kizim = { id: "family-user-kizim", role: "student" as const };
  const todayIso = getIstanbulDateString();

  const [existingExamsCount] = await database
    .select({ total: count() })
    .from(mockExams);
  const [existingTasksCount] = await database
    .select({ total: count() })
    .from(studyTasks);
  const [existingSessionsCount] = await database
    .select({ total: count() })
    .from(coachingSessions);
  const [existingQuestionsCount] = await database
    .select({ total: count() })
    .from(questionCards);
  const [existingResourcesCount] = await database
    .select({ total: count() })
    .from(resources);

  if (
    Number(existingExamsCount?.total ?? 0) > 0 &&
    Number(existingTasksCount?.total ?? 0) > 0 &&
    Number(existingSessionsCount?.total ?? 0) > 0 &&
    Number(existingQuestionsCount?.total ?? 0) > 0 &&
    Number(existingResourcesCount?.total ?? 0) > 0
  ) {
    return { demoApplied: false };
  }

  const mathTopics = await listTopicsByPeriod(baba, "GRADE_7", "MAT", database);
  if (mathTopics.length >= 8) {
    // Master first 5 topics (Tam Sayılar & Rasyonel Sayılar giriş)
    for (const tp of mathTopics.slice(0, 5)) {
      await updateMathTopicMastery(
        baba,
        {
          topicId: tp.id,
          conceptLearned: true,
          basicSolved: true,
          newGenSolved: true,
        },
        database,
      );
    }
    // Topic 6 & 7 in progress
    await updateMathTopicMastery(
      baba,
      {
        topicId: mathTopics[5].id,
        conceptLearned: true,
        basicSolved: true,
        newGenSolved: false,
      },
      database,
    );
    await setTopicNeedsReview(
      baba,
      { topicId: mathTopics[5].id, needsReview: true },
      database,
    );
    await saveTopicCoachNote(
      baba,
      {
        topicId: mathTopics[5].id,
        coachNote:
          "Merdivenli kesirlerde ana kesir çizgisini hizalama alışkanlığını pekiştirelim.",
      },
      database,
    );
  }

  const mathBook = await createResource(
    baba,
    {
      period: "GRADE_7",
      subjectCode: "MAT",
      title: "7. Sınıf Fenomen Matematik Soru Bankası",
      publisher: "Fenomen",
    },
    database,
  );

  const turBook = await createResource(
    baba,
    {
      period: "GRADE_7",
      subjectCode: "TUR",
      title: "7. Sınıf Paragraf Soru Bankası",
      publisher: "Hız Yayınları",
    },
    database,
  );

  const yesterdayTask = await createStudyTask(
    baba,
    {
      scheduledDate: addDaysIso(todayIso, -1),
      taskType: "question_practice",
      subjectCode: "MAT",
      topicId: mathTopics[5]?.id ?? null,
      resourceId: mathBook.id,
      title: "Rasyonel Sayılarla Çok Adımlı İşlemler Test 3-4",
      targetQuestions: 36,
    },
    database,
  );
  await completeStudyTask(
    kizim,
    {
      taskId: yesterdayTask.id,
      solvedQuestions: 36,
      correctCount: 33,
      wrongCount: 2,
    },
    database,
  );

  await createStudyTask(
    baba,
    {
      scheduledDate: todayIso,
      taskType: "question_practice",
      subjectCode: "MAT",
      topicId: mathTopics[6]?.id ?? null,
      resourceId: mathBook.id,
      title: "Rasyonel Sayı Problemleri Yeni Nesil Test 1",
      targetQuestions: 24,
      note: "Takıldığın soruları kamerayla Soru Kutusuna gönderebilirsin.",
    },
    database,
  );

  await createStudyTask(
    baba,
    {
      scheduledDate: todayIso,
      taskType: "reading_paragraph",
      subjectCode: "TUR",
      resourceId: turBook.id,
      title: "Günlük 20 Paragraf Muhakeme Sorusu",
      targetQuestions: 20,
    },
    database,
  );

  await createCoachingSession(
    baba,
    {
      sessionDate: addDaysIso(todayIso, -2),
      durationMinutes: 55,
      sessionType: "math_lesson",
      subjectCode: "MAT",
      topicId: mathTopics[5]?.id ?? null,
      title: "Rasyonel Sayılarda Merdivenli İşlemler ve Problem Kurma",
      sharedSummary:
        "Çok adımlı rasyonel sayı işlemlerinde işlem önceliğini çok güzel oturttuk, birlikte 14 soru çözdük.",
      nextStepNote:
        "Bir sonraki dersimizde Cebirsel İfadeler ve Sayı Örüntülerine keyifli bir giriş yapacağız.",
      coachPrivateNote:
        "ÖZEL NOT: Payda eşitlerken negatif işareti payın tamamına dağıtmayı 2 soruyla tekrar kontrol et.",
    },
    database,
  );

  // Sample uploaded images for Question Box & Due Mistake Notebook
  const img1 = await saveUploadedQuestionImage(kizim, DEMO_PNG_BYTES, {
    uploadRootDir: options.uploadRootDir,
  });
  await createQuestionCard(
    kizim,
    {
      subjectCode: "MAT",
      topicId: mathTopics[6]?.id ?? null,
      sourceLabel: "Fenomen 7. Sınıf s.78 Soru 9",
      studentNote: "Kalan kısmın 2/5'i dediğinde paydaları nasıl birleştireceğime emin olamadım.",
      questionImagePath: img1.relativePath,
    },
    database,
  );

  const img2 = await saveUploadedQuestionImage(kizim, DEMO_PNG_BYTES, {
    uploadRootDir: options.uploadRootDir,
  });
  const dueCard = await createQuestionCard(
    kizim,
    {
      subjectCode: "MAT",
      topicId: mathTopics[5]?.id ?? null,
      sourceLabel: "Fenomen 7. Sınıf s.64 Soru 11",
      studentNote: "Merdivenli kesirde üstten mi alttan mı başlayacaktık?",
      questionImagePath: img2.relativePath,
    },
    database,
  );
  // Schedule 7 days after 7 days ago => due today!
  await recordCoachSolutionAndSchedule(
    baba,
    {
      questionCardId: dueCard.id,
      solutionNote:
        "Önce eşittir (=) hizasındaki ana kesir çizgisini belirle, en küçük basamaktan yukarı doğru sadeleştirerek çık.",
      retryAfterDays: 7,
    },
    { todayIso: addDaysIso(todayIso, -7), database },
  );

  // 2 trials for Net Trend Chart + Mistake Radar
  await createMockExam(
    baba,
    {
      period: "GRADE_7",
      examFormat: "GRADE7_TRIAL",
      title: "Özdebir 7. Sınıf Kurumsal Deneme-1",
      examDate: addDaysIso(todayIso, -18),
      scores: GRADE7_75_TEMPLATE.map((s) =>
        s.subjectCode === "MAT"
          ? { ...s, correct: 11, wrong: 2 }
          : { ...s, correct: s.maxQuestions - 2, wrong: 1 },
      ),
    },
    database,
  );

  const trial2 = await createMockExam(
    baba,
    {
      period: "GRADE_7",
      examFormat: "GRADE7_TRIAL",
      title: "Özdebir 7. Sınıf Kurumsal Deneme-2",
      examDate: addDaysIso(todayIso, -4),
      sharedNote: "Matematik netimiz 10.33'ten 12.33'e yükseldi!",
      scores: GRADE7_75_TEMPLATE.map((s) =>
        s.subjectCode === "MAT"
          ? { ...s, correct: 13, wrong: 2 }
          : { ...s, correct: s.maxQuestions - 1, wrong: 1 },
      ),
    },
    database,
  );

  await addExamMistake(
    baba,
    {
      mockExamId: trial2.id,
      subjectCode: "MAT",
      topicId: mathTopics[6]?.id ?? null,
      mistakeReason: "reasoning_new_gen",
      questionCount: 2,
      note: " Uzun paragraflı rasyonel sayı probleminde tablo kurma",
    },
    database,
  );

  return { demoApplied: true };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const forceResetPasswords = process.argv.includes("--reset-passwords");
  const withDemo = process.argv.includes("--demo");

  seedCoreFamilyData({ overwritePasswords: forceResetPasswords })
    .then(async (res) => {
      console.log(
        `✓ Pusula aile hesapları (huseyin, melis, gulsah) ve müfredat konuları hazır (${res.accountsCreatedOrVerified} hesap, ${res.topicsInserted} yeni konu).`,
      );
      if (withDemo) {
        const demo = await seedDemoShowcaseData();
        console.log(
          demo.demoApplied
            ? "✓ Örnek demo verileri (--demo) başarıyla eklendi."
            : "· Örnek veriler zaten mevcut olduğu için yeni demo kaydı eklenmedi.",
        );
      }
      return getPool().end();
    })
    .catch(async (err) => {
      console.error("✗ Seed hatası:", err);
      await getPool().end();
      process.exit(1);
    });
}
