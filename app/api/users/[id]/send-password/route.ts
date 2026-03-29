import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { NotFoundError, ValidationAppError } from "@/lib/errors";
import { sendAccountEmail } from "@/lib/emailService";
import { handleApiError, jsonOk } from "@/lib/http";
import { generateRandomPassword } from "@/lib/utils";

type RouteContext = {
  params: {
    id: string;
  };
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["ADMIN"]);

    const user = await db.user.findFirst({
      where: {
        id: context.params.id,
        companyId: session.user.companyId
      },
      select: {
        id: true,
        email: true,
        role: true
      }
    });

    if (!user) {
      throw new NotFoundError("User not found");
    }

    if (user.role === "ADMIN") {
      throw new ValidationAppError("The original admin account manages its own password");
    }

    const password = generateRandomPassword();
    const passwordHash = await bcrypt.hash(password, 10);

    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash
      }
    });

    const emailSent = await sendAccountEmail(user.email, password);

    return jsonOk({
      message: emailSent
        ? "A new password was generated and emailed successfully."
        : "A new password was generated. Email delivery is unavailable, so share it manually.",
      temporaryPassword: password
    });
  } catch (error) {
    return handleApiError(error);
  }
}
