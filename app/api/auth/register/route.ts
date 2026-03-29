import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { getCountryCurrency } from "@/lib/countryService";
import { handleApiError, jsonOk } from "@/lib/http";
import { registerSchema } from "@/lib/validators";
import { deriveCompanyName } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.parse(body);

    const existingUser = await db.user.findUnique({
      where: { email: parsed.email.toLowerCase() }
    });

    if (existingUser) {
      return jsonOk(
        {
          message: "A user with this email already exists",
          fieldErrors: {
            email: ["A user with this email already exists"]
          }
        },
        400
      );
    }

    const countryCurrency = await getCountryCurrency(parsed.country);
    if (!countryCurrency) {
      return jsonOk(
        {
          message: "Selected country is not available",
          fieldErrors: {
            country: ["Selected country is not available"]
          }
        },
        400
      );
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);

    const company = await db.$transaction(async (tx) => {
      const createdCompany = await tx.company.create({
        data: {
          name: parsed.companyName?.trim() || deriveCompanyName(parsed.fullName, parsed.email),
          country: countryCurrency.country,
          currency: countryCurrency.currencyCode,
          currencySymbol: countryCurrency.currencySymbol
        }
      });

      await tx.user.create({
        data: {
          name: parsed.fullName,
          email: parsed.email.toLowerCase(),
          passwordHash,
          role: "ADMIN",
          companyId: createdCompany.id
        }
      });

      return createdCompany;
    });

    return jsonOk(
      {
        message: "Account created successfully",
        company: {
          id: company.id,
          name: company.name,
          country: company.country,
          currency: company.currency
        }
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
