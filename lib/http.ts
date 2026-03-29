import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { AppError, ValidationAppError } from "@/lib/errors";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function parseZodError(error: ZodError): Record<string, string[]> {
  const flattened = error.flatten().fieldErrors as Record<string, string[] | undefined>;
  return Object.fromEntries(
    Object.entries(flattened).filter((entry): entry is [string, string[]] => Boolean(entry[1]?.length))
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        message: "Validation failed",
        fieldErrors: parseZodError(error)
      },
      { status: 400 }
    );
  }

  if (error instanceof ValidationAppError || error instanceof AppError) {
    return NextResponse.json(
      {
        message: error.message,
        fieldErrors: error.fieldErrors
      },
      { status: error.status }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return NextResponse.json(
      {
        message: "A record with this value already exists"
      },
      { status: 400 }
    );
  }

  const message =
    process.env.NODE_ENV === "production"
      ? "An unexpected error occurred"
      : error instanceof Error
        ? error.message
        : "An unexpected error occurred";

  return NextResponse.json({ message }, { status: 500 });
}
