import { getCountriesWithCurrencies } from "@/lib/countryService";
import { handleApiError, jsonOk } from "@/lib/http";

export async function GET() {
  try {
    const countries = await getCountriesWithCurrencies();
    return jsonOk({ countries });
  } catch (error) {
    return handleApiError(error);
  }
}
