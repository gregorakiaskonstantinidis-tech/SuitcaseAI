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

The sample wardrobe includes 100 clothing pieces across outfit-ready categories, including dedicated swimwear and cover-ups as well as activity-tagged sports, hiking, business, formal, beach, and leisure options. Beach outfit suggestions can combine swimwear, a cover-up, and beach sandals. Account state, profile, wardrobe, luggage, trips, and preference learning are saved in browser LocalStorage. Weather uses Open-Meteo's geocoding, up-to-16-day forecast, and historical archive APIs. Selecting a city uses its exact geocoded coordinates; far-future trips use a clearly labeled local climate average across the selected travel dates, with a broader seasonal fallback if data is unavailable. Outfit ranking combines weather, trip activities, clothing categories, estimated bag space, and K-NN over 10,000 seeded synthetic feedback examples. The dataset has 5,000 distinct destinations and uses exactly the app's ten activity choices: Sightseeing, City exploration, Beach, Business meetings, Formal dinners, Nightlife, Hiking, Sports, Shopping, and Relaxation. Each activity has 500 matched outfit likes and 500 mismatched outfit dislikes; rows also include trip weather, dates, season, clothing attributes, and the activity-fit label. Your own thumbs-up/down feedback is added to the on-device neighbor set and preference learning. Open **Profile** to download the full CSV. The sample people, outfits, and ratings are generated data, not real customer feedback.

The 4,980 additional city names and latitudes in the synthetic destination pool come from GeoNames' [cities1000](https://download.geonames.org/export/dump/cities1000.zip) and [countryInfo](https://download.geonames.org/export/dump/countryInfo.txt) datasets; the original 20 demo destinations are retained. GeoNames data is made available under [CC BY 4.0](https://www.geonames.org/export/).

This prototype does not connect to a hosted generative-AI model or use a vision model to identify garment type, cut, or style. It estimates a dominant photo color locally, then uses transparent recommendation logic, K-NN, and feedback learning; a production LLM/vision service would require a secure backend and provider credentials. Uploaded photos and learned preferences stay in this browser.

The leather-belt closet photo is “Germany Belt-and-Buckle-01” by CEphoto, Uwe Aranas, licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) ([source](https://commons.wikimedia.org/wiki/File:Germany_Belt-and-Buckle-01.jpg)). The sun-hat photo is from the Musées de la Haute-Saône collection, photographed by Jacques Monnin, and is also licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) ([source](https://commons.wikimedia.org/wiki/File:M0354_1951-7-199_1.jpg)).

Beachwear images are from Wikimedia Commons: “Classic-swimsuit.jpg” by Clemens Pfeiffer ([CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/)); swim-trunk photos by Menswear Market ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)); sandals by Touzrimounir ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)); and the beach cover-up photo by Abel Maestro Garcia ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). See the linked [swimsuit](https://commons.wikimedia.org/wiki/File:Classic-swimsuit.jpg), [swim trunks](https://commons.wikimedia.org/wiki/File:Polo_Ralph_Lauren_USA_trunks.jpg), [sandals](https://commons.wikimedia.org/wiki/File:Cr%C3%A9atif_2014_35.JPG), and [cover-up](https://commons.wikimedia.org/wiki/File:Todo_se_detiene_con_mi_camara_y_entonces_el_Lago_florece_con_tu_luz._%E2%9C%A8%F0%9F%8C%9F_-_Flickr_-_abel.maestro.jpg) sources for details.

On desktop, the app is presented in a phone-sized preview. On phones, it fills the screen with a mobile bottom navigation.
