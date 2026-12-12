import { NextResponse } from "next/server";
import { z } from "zod";
import nodemailer from "nodemailer";
import { withStudentContext } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import {
  checkRateLimit,
  generateSingleUseToken,
  getVerifiedSession,
} from "@/lib/security";

const guardianReqSchema = z.object({
  guardianEmail: z.string().email().max(120),
});

export async function POST(request: Request) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!checkRateLimit(`guardian-req:${session.userId}`, 5, 60_000)) {
    return NextResponse.json(
      { error: "Too many guardian requests. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = guardianReqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid parent or guardian email." },
      { status: 400 }
    );
  }

  if (
    parsed.data.guardianEmail.toLowerCase() === session.email.toLowerCase()
  ) {
    return NextResponse.json(
      { error: "Guardian email must be different from the student account email." },
      { status: 400 }
    );
  }

  const { raw, hash } = generateSingleUseToken();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  const env = getServerEnv();
  const verifyUrl = `${env.BETTER_AUTH_URL}/consent/verify?token=${encodeURIComponent(raw)}`;

  try {
    await withStudentContext(session.userId, async (tx) => {
      // Expire any previous pending requests for this student
      await tx.guardianConsentRequest.updateMany({
        where: { userId: session.userId, status: "PENDING" },
        data: { status: "EXPIRED" },
      });

      await tx.studentProfile.upsert({
        where: { userId: session.userId },
        update: {
          ageBand: "UNDER_18",
          consentStatus: "PENDING_GUARDIAN",
          consentPolicyVersion: "2026-12-v1",
          consentScope: "study_profile_and_progress",
        },
        create: {
          userId: session.userId,
          ageBand: "UNDER_18",
          consentStatus: "PENDING_GUARDIAN",
          consentPolicyVersion: "2026-12-v1",
          consentScope: "study_profile_and_progress",
        },
      });

      await tx.guardianConsentRequest.create({
        data: {
          userId: session.userId,
          guardianEmail: parsed.data.guardianEmail,
          tokenHash: hash,
          policyVersion: "2026-12-v1",
          scope: "study_profile_and_progress",
          status: "PENDING",
          expiresAt,
        },
      });
    });

    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth:
        env.SMTP_USER && env.SMTP_PASS
          ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
          : undefined,
    });

    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: parsed.data.guardianEmail,
      subject: "Margam Guardian Approval Request",
      text: `A student (${session.email}) requested your approval to use Margam (policy 2026-12-v1, scope: study profile and progress). Review and approve or decline here (expires in 24 hours): ${verifyUrl}`,
    });

    return NextResponse.json({
      sent: true,
      expiresAt: expiresAt.toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Could not send guardian approval email. Verify SMTP / Mailpit is running, or continue in guest mode.",
      },
      { status: 502 }
    );
  }
}
