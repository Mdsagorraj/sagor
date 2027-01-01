import * as functions from 'firebase-functions/v2/https';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const app = getApps().length ? getApp() : initializeApp();
const db = getFirestore(app);
const auth = getAuth(app);

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'mdsagorraj2002@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

async function requireAuth(req: functions.Request): Promise<DecodedIdToken> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new Error('UNAUTHENTICATED');
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const decoded = await auth.verifyIdToken(token);
  if (decoded.firebase?.sign_in_provider !== 'google.com') {
    throw new Error('GOOGLE_ONLY');
  }
  return decoded;
}

async function isUserAdmin(decoded: DecodedIdToken): Promise<boolean> {
  if (decoded.admin === true) return true;
  if (decoded.email && decoded.email_verified && ADMIN_EMAILS.includes(decoded.email.toLowerCase())) {
    return true;
  }
  const adminDoc = await db.collection('admins').doc(decoded.uid).get();
  return adminDoc.exists;
}

/**
 * Firebase Cloud Function: Securely grade a quiz attempt, prevent duplicate submissions,
 * compute points server-side, unlock the next level, and update leaderboard atomically.
 */
export const submitQuizAttempt = functions.onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const decoded = await requireAuth(req);
    const { attemptId, categoryId, level, answers } = req.body as {
      attemptId: string;
      categoryId: string;
      level: number;
      answers: Record<string, number>;
    };

    if (!attemptId || !categoryId || typeof level !== 'number' || !answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'অবৈধ কুইজ অনুরোধ।' });
      return;
    }

    const resultRef = db.collection('quiz_results').doc(`${decoded.uid}_${attemptId}`);
    const settingsSnap = await db.collection('settings').doc('points').get();
    const passPercentage = Number(settingsSnap.data()?.passPercentage ?? 60);
    const defaultPoints = Number(settingsSnap.data()?.pointsPerCorrect ?? 10);

    const questionIds = Object.keys(answers).slice(0, 50);
    if (questionIds.length === 0) {
      res.status(400).json({ error: 'কোনো উত্তর জমা দেওয়া হয়নি।' });
      return;
    }

    const questionRefs = questionIds.map((id) => db.collection('questions').doc(id));
    const questionSnaps = await db.getAll(...questionRefs);

    let correctCount = 0;
    let pointsEarned = 0;
    const review: Array<{ questionId: string; selectedIndex: number; correctIndex: number; isCorrect: boolean; explanation: string }> = [];

    for (const snap of questionSnaps) {
      if (!snap.exists) continue;
      const qData = snap.data()!;
      const selectedIndex = Number(answers[snap.id]);
      const isCorrect = selectedIndex === Number(qData.correctIndex);
      if (isCorrect) {
        correctCount += 1;
        pointsEarned += Number(qData.points ?? defaultPoints);
      }
      review.push({
        questionId: snap.id,
        selectedIndex,
        correctIndex: Number(qData.correctIndex),
        isCorrect,
        explanation: String(qData.explanation ?? ''),
      });
    }

    const totalQuestions = review.length;
    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const passed = percentage >= passPercentage;

    await db.runTransaction(async (tx) => {
      const existingResult = await tx.get(resultRef);
      if (existingResult.exists) {
        throw new Error('DUPLICATE_SUBMISSION');
      }

      const userRef = db.collection('users').doc(decoded.uid);
      const userSnap = await tx.get(userRef);
      const userData = userSnap.data() || {
        uid: decoded.uid,
        displayName: decoded.name || 'শিক্ষার্থী',
        email: decoded.email || '',
        totalPoints: 0,
        completedQuizzes: 0,
        completedExams: 0,
        role: 'user',
      };

      const progressRef = userRef.collection('progress').doc(categoryId);
      const progressSnap = await tx.get(progressRef);
      const prevUnlocked = Number(progressSnap.data()?.unlockedLevel ?? 1);
      const nextUnlocked = passed ? Math.min(100, Math.max(prevUnlocked, level + 1)) : prevUnlocked;

      const now = FieldValue.serverTimestamp();
      tx.set(resultRef, {
        id: resultRef.id,
        uid: decoded.uid,
        categoryId,
        level,
        correctCount,
        totalQuestions,
        percentage,
        pointsEarned,
        passed,
        review,
        submittedAt: now,
      });

      const newTotalPoints = Number(userData.totalPoints || 0) + pointsEarned;
      const newCompletedQuizzes = Number(userData.completedQuizzes || 0) + 1;

      tx.set(
        userRef,
        {
          totalPoints: newTotalPoints,
          completedQuizzes: newCompletedQuizzes,
          updatedAt: now,
        },
        { merge: true }
      );

      tx.set(
        progressRef,
        {
          categoryId,
          unlockedLevel: nextUnlocked,
          lastLevelPlayed: level,
          bestScores: {
            ...(progressSnap.data()?.bestScores || {}),
            [String(level)]: Math.max(Number(progressSnap.data()?.bestScores?.[String(level)] || 0), percentage),
          },
          updatedAt: now,
        },
        { merge: true }
      );

      tx.set(db.collection('leaderboard').doc(decoded.uid), {
        uid: decoded.uid,
        displayName: userData.displayName || decoded.name || 'শিক্ষার্থী',
        photoURL: userData.photoURL || '',
        totalPoints: newTotalPoints,
        completedQuizzes: newCompletedQuizzes,
        highestLevel: Math.max(Number(progressSnap.data()?.highestLevel || 1), nextUnlocked),
        updatedAt: now,
      }, { merge: true });

      if (pointsEarned > 0) {
        const ledgerRef = db.collection('points_history').doc();
        tx.set(ledgerRef, {
          id: ledgerRef.id,
          uid: decoded.uid,
          sourceType: 'quiz',
          sourceId: resultRef.id,
          titleBn: `কুইজ সম্পন্ন — লেভেল ${level}`,
          points: pointsEarned,
          createdAt: now,
        });
      }
    });

    res.status(200).json({
      success: true,
      correctCount,
      totalQuestions,
      percentage,
      pointsEarned,
      passed,
      review,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'ERROR';
    if (msg === 'UNAUTHENTICATED') {
      res.status(401).json({ error: 'অনুগ্রহ করে প্রথমে লগইন করুন।' });
    } else if (msg === 'DUPLICATE_SUBMISSION') {
      res.status(409).json({ error: 'এই কুইজটি ইতোমধ্যে জমা দেওয়া হয়েছে।' });
    } else {
      res.status(500).json({ error: 'কুইজ যাচাই করতে সমস্যা হয়েছে।' });
    }
  }
});

/**
 * Firebase Cloud Function: Protected Admin operation to assign admin claim/role.
 */
export const setAdminClaim = functions.onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const decoded = await requireAuth(req);
    const allowed = await isUserAdmin(decoded);
    if (!allowed) {
      res.status(403).json({ error: 'শুধুমাত্র অ্যাডমিন এই কাজটি করতে পারবেন।' });
      return;
    }

    const { targetUid, makeAdmin } = req.body as { targetUid: string; makeAdmin: boolean };
    if (!targetUid) {
      res.status(400).json({ error: 'targetUid প্রয়োজন।' });
      return;
    }

    await auth.setCustomUserClaims(targetUid, { admin: Boolean(makeAdmin) });
    if (makeAdmin) {
      await db.collection('admins').doc(targetUid).set({ grantedBy: decoded.uid, updatedAt: FieldValue.serverTimestamp() });
    } else {
      await db.collection('admins').doc(targetUid).delete();
    }

    res.status(200).json({ success: true });
  } catch {
    res.status(401).json({ error: 'অনুমোদন ব্যর্থ হয়েছে।' });
  }
});
