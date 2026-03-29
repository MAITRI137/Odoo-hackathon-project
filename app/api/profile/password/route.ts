import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { requireSession } from "@/lib/auth-helpers";
import { ValidationAppError } from "@/lib/errors";
import { handleApiError, jsonOk } from "@/lib/http";
import { profilePasswordSchema } from "@/lib/validators";

export async function PATCH(request: Request) {
  try {
    const session = await requireSession();
    const body = await request.json();
    const parsed = profilePasswordSchema.parse(body);

    const user = await db.user.findUnique({
      where: {
        id: session.user.id
      }
    });

    if (!user) {
      return jsonOk({ message: "User not found" }, 404);
    }

    const passwordMatches = await bcrypt.compare(
      parsed.currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      throw new ValidationAppError("Current password is incorrect", {
        currentPassword: ["Current password is incorrect"]
      });
    }

    const passwordHash = await bcrypt.hash(parsed.newPassword, 10);

    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash
      }
    });

    return jsonOk({ message: "Password updated successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
