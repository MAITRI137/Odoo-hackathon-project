import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { sendForgotPasswordEmail } from "@/lib/emailService";
import { handleApiError, jsonOk } from "@/lib/http";
import { forgotPasswordSchema } from "@/lib/validators";
import { generateRandomPassword } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.parse(body);

    const user = await db.user.findUnique({
      where: { email: parsed.email.toLowerCase() }
    });

    if (!user) {
      throw new NotFoundError("No account was found for this email address");
    }

    const newPassword = generateRandomPassword();
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    await db.user.update({
      where: { id: user.id },
      data: { passwordHash: newPasswordHash }
    });

    const emailSent = await sendForgotPasswordEmail(user.email, newPassword);

    return jsonOk({
      message: emailSent
        ? "A new password has been emailed to the user"
        : "A new password was generated successfully. Email delivery is unavailable, so use the temporary password shown below.",
      emailSent,
      temporaryPassword: emailSent ? undefined : newPassword
    });
  } catch (error) {
    return handleApiError(error);
  }
}
