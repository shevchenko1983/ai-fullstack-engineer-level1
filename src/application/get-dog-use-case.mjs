import { dogApiClient } from "../adapters/dog-api-client.mjs";

export const getDogUseCase = {
  async execute() {
    try {
      const photoUrl = await dogApiClient.getRandomImageUrl();
      return { type: "dog.photo", photoUrl };
    } catch {
      return { type: "dog.service-unavailable" };
    }
  },
};
