import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { clampText } from "@/lib/security/validation";
import { checkRateLimit } from "@/lib/security/rateLimit";

/**
 * Faculty-controlled academic class management.
 * Students cannot create or enumerate faculty classes.
 */
export async function GET() {
  const auth = await requireSessionUser("teacher");
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const classes = repository.listAcademicClassesForTeacher(auth.user.id);
  return NextResponse.json({ classes });
}

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser("teacher");
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const limit = checkRateLimit(`classes:create:${auth.user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many class creation requests. Please wait a moment." },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    name?: unknown;
    department?: unknown;
    academicYear?: unknown;
    semester?: unknown;
    division?: unknown;
    batch?: unknown;
    course?: unknown;
  } | null;

  const name = clampText(body?.name, 120);
  const department = clampText(body?.department, 80);
  const academicYear = clampText(body?.academicYear, 20);
  const semester = clampText(body?.semester, 20);
  const division = clampText(body?.division, 30);
  const batch = clampText(body?.batch, 30) || null;
  const course = clampText(body?.course, 100);

  if (!department || !academicYear || !semester || !division || !course) {
    return NextResponse.json(
      {
        error:
          "Department, academic year, semester, division, and course are required.",
      },
      { status: 400 }
    );
  }

  const created = repository.createAcademicClass({
    name: name || undefined,
    department,
    academicYear,
    semester,
    division,
    batch,
    course,
    createdBy: auth.user.id,
  });

  return NextResponse.json(
    {
      academicClass: {
        ...created,
        projectIds: [],
        projectCount: 0,
        studentCount: 0,
      },
    },
    { status: 201 }
  );
}
