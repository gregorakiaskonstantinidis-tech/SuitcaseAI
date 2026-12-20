# SuitcaseAI

A mobile-first travel packing prototype built with React, TypeScript, Vite, Tailwind CSS, and React Router.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Choose **Explore the demo** to enter without creating an account.

## Try the prototype

1. Use **Closet & bags** to add or edit wardrobe pieces and luggage.
2. Select **Trip** and follow the six steps: destination and dates (with an automatic weather estimate), suitcase, activities, outfit count and packing, editable outfit combinations, and a final checklist. SuitcaseAI builds the requested number of looks from your wardrobe and flags missing weather-appropriate items as packing recommendations.
3. Swap or add wardrobe pieces to outfit ideas, check or uncheck recommended clothes, adjust essentials, and add custom checklist reminders before saving.
4. Open **Saved trips** to revisit the plan, continue checking items, edit it, or delete it.

The sample wardrobe includes 60 clothing pieces across outfit-ready categories. Account state, profile, wardrobe, luggage, trips, and preference learning are saved in browser LocalStorage. Weather uses Open-Meteo's geocoding, up-to-16-day forecast, and historical archive APIs. Selecting a city uses its exact geocoded coordinates; far-future trips use a clearly labeled local climate average across the selected travel dates, with a broader seasonal fallback if data is unavailable. Outfit ranking combines weather, trip activities, clothing categories, estimated bag space, and a K-NN model trained against 10,000 seeded synthetic outfit ratings. Each training row records the outfit's primary activity and the trip's selected activities; K-NN uses both to find more relevant feedback. Your own thumbs-up/down feedback is added to the on-device neighbor set and preference learning. Open **Profile** to download the synthetic training data as CSV; every row represents one traveler's rating of one recommended outfit. The sample people and ratings are generated data, not real customer feedback.

This prototype does not connect to a hosted generative-AI model or use a vision model to identify garment type, cut, or style. It estimates a dominant photo color locally, then uses transparent recommendation logic, K-NN, and feedback learning; a production LLM/vision service would require a secure backend and provider credentials. Uploaded photos and learned preferences stay in this browser.

The leather-belt closet photo is “Germany Belt-and-Buckle-01” by CEphoto, Uwe Aranas, licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) ([source](https://commons.wikimedia.org/wiki/File:Germany_Belt-and-Buckle-01.jpg)). The sun-hat photo is from the Musées de la Haute-Saône collection, photographed by Jacques Monnin, and is also licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) ([source](https://commons.wikimedia.org/wiki/File:M0354_1951-7-199_1.jpg)).

On desktop, the app is presented in a phone-sized preview. On phones, it fills the screen with a mobile bottom navigation.
