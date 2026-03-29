import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { sendAccountEmail } from "@/lib/emailService";
import { ValidationAppError } from "@/lib/errors";
import { handleApiError, jsonOk } from "@/lib/http";
import { userCreateSchema } from "@/lib/validators";
import { generateRandomPassword } from "@/lib/utils";

export async function GET() {
  try {
    const session = await requireRole(["ADMIN"]);

    const users = await db.user.findMany({
      where: {
        companyId: session.user.companyId
      },
      include: {
        manager: {
          select: {
            name: true
          }
        }
      },
      orderBy: { createdAt: "asc" }
    });

    return jsonOk({
      users: users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        managerId: user.managerId,
        managerName: user.manager?.name ?? null,
        createdAt: user.createdAt.toISOString()
      }))
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(["ADMIN"]);
    const body = await request.json();
    const parsed = userCreateSchema.parse(body);

    const existingUser = await db.user.findUnique({
      where: {
        email: parsed.email.toLowerCase()
      }
    });

    if (existingUser) {
      throw new ValidationAppError("A user with this email already exists", {
        email: ["A user with this email already exists"]
      });
    }

    if (parsed.managerId) {
      const manager = await db.user.findFirst({
        where: {
          id: parsed.managerId,
          companyId: session.user.companyId,
          role: "MANAGER"
        }
      });

      if (!manager) {
        throw new ValidationAppError("Selected manager is invalid", {
          managerId: ["Selected manager is invalid"]
        });
      }
    }

    const password = generateRandomPassword();
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await db.user.create({
      data: {
        name: parsed.name,
        email: parsed.email.toLowerCase(),
        passwordHash,
        role: parsed.role,
        managerId: parsed.managerId ?? null,
        companyId: session.user.companyId
      }
    });

    const emailSent = await sendAccountEmail(user.email, password);

    return jsonOk(
      {
        message: emailSent
          ? "User created and password emailed successfully"
          : "User created successfully. Email delivery is unavailable, so share the temporary password manually.",
        userId: user.id,
        emailSent,
        temporaryPassword: password
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
