import { getExchangeRates } from "@/lib/currencyService";
import { requireSession } from "@/lib/auth-helpers";
import { handleApiError, jsonOk } from "@/lib/http";

export async function GET(request: Request) {
  try {
    await requireSession();
    const { searchParams } = new URL(request.url);
    const baseCurrency = searchParams.get("base");

    if (!baseCurrency) {
      return jsonOk(
        {
          message: "Base currency is required",
          fieldErrors: {
            base: ["Base currency is required"]
          }
        },
        400
      );
    }

    const rates = await getExchangeRates(baseCurrency.toUpperCase());
    return jsonOk(rates);
  } catch (error) {
    return handleApiError(error);
  }
}
