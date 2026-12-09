# AuraKicks asset manifest

The identity is original SVG geometry. Campaign and supporting source images were created with the built-in ImageGen tool. Sharp produced the repository’s WebP, PNG, and ICO derivatives. Campaign copy and actions are rendered in HTML.

The seeded catalog uses AuraKicks’ original demo product images. Catalog entries with existing store-approved uploads still reference the private storage image endpoint. The original AuraKicks shoebox placeholder remains available for entries without photography.

## Identity

`public/assets/branding/` contains the horizontal, stacked, black, white, volt, transparent, wordmark, monogram, tagline, and loading variants. It includes the 192 and 512 px app icons, 180 px Apple touch icon, social avatar, ICO favicon, and the licensed Archivo Black font and license. The social avatar uses the same angular AK mark as the app icons.

## Campaign photography

| Campaign | Source composition | Runtime assets under `public/assets` |
| --- | --- | --- |
| Own Your Aura | Filipino streetwear model in concrete architecture. Dark space at left on desktop and below on mobile. | `banners/desktop/hero.webp` 2560×1200, `banners/mobile/hero.webp` 1080×1440 |
| The Next Drop | Original footwear on sculptural concrete stands with directional studio light. | `banners/desktop/next-drop.webp` 1920×900, `banners/mobile/next-drop.webp` 1080×1350 |
| Built to Move | Male streetwear portrait at concrete stairs with visible footwear. | `campaigns/men.webp` 1200×1500 |
| Move Your Way | Female streetwear portrait with natural movement and a concrete backdrop. | `campaigns/women.webp` 1200×1500 |
| Small Steps. Big Energy. | Youth lifestyle photography in a modern outdoor recreation space. | `campaigns/kids.webp` 1200×1500 |
| Beyond the Streets | Charcoal streetwear and original sneakers at a concrete overpass. | `banners/desktop/streetwear.webp` 1920×1000, `banners/mobile/streetwear.webp` 1080×1440 |
| Chase What’s Next | Filipino running athlete with authentic motion on a city track. | `banners/desktop/running.webp` 1920×1000, `banners/mobile/running.webp` 1080×1440 |
| In the Rotation | Multiple footwear silhouettes in a directional-lit sneaker still life. | `banners/desktop/trending.webp` 1920×900, `banners/mobile/trending.webp` 1080×1350 |
| Heat for Less | Dramatic black-and-ivory footwear still life with acid-green accents. | `banners/desktop/sale.webp` 1920×800, `banners/mobile/sale.webp` 1080×1350 |
| More Than a Pair | Close-footwear streetwear details with tactile material and concrete. | `banners/desktop/story.webp` 1920×1000, `banners/mobile/story.webp` 1080×1440 |

Desktop and mobile compositions were generated separately. Prompts specified original unbranded footwear, monochrome editorial palettes, natural lighting, usable negative space, and no baked-in copy.

## Supporting assets

- `editorial/auth.webp` has a streetwear portrait at concrete railings. `editorial/about.webp` shows an original footwear prototype in a design studio. `editorial/newsletter.webp` shows textured sneaker tread.
- `illustrations/empty-bag.webp` depicts a black paper retail bag. `illustrations/empty-wishlist.webp` depicts a heart-shaped lace. `illustrations/confirmed.webp` depicts a closed shipping box. `illustrations/404.webp` depicts an empty brutalist passage.
- `social/cover.webp` is an urban footwear composition. `social/open-graph.webp` composites the official white SVG logo on the sharing crop at 1200×630.
- `products/ak-001.webp` through `products/ak-120.webp` are 520×520 studio crops from eight original contact sheets. The seven colorway editions were generated from the base silhouettes, preserving studio framing and recoloring the materials. The original shoebox still life at `placeholders/product.webp` is reserved for products without photography. Each seeded product has a side-profile image and supports zoom.

### Empty-state editorial photography

Generated with the built-in ImageGen tool and center-cropped and encoded as WebP with Sharp. Inspected each derivative at its storefront display width. The artwork uses original footwear, packaging, and street details.

- **Wishlist** · `illustrations/saved-sneaker-heart.webp` · 480 × 480. Prompt — Create an original editorial product photograph for the empty Wishlist of AuraKicks, a contemporary sneaker store. Square composition. One sculptural ivory low-top streetwear sneaker, with a separate small but very clear volt green heart-shaped hang tag tied to a lace and lying beside the toe. The heart must be unlettered and large enough to register in a 150px thumbnail. Center the complete sneaker and heart as one compact, generous composition on a seamless warm ivory to light gray studio background, subtle charcoal shadows and a softly directional light. Real photoreal materials, elegant streetwear campaign art direction, clean contrast. No people, typography, logos, watermarks, borders or UI.
- **Shopping bag** · `illustrations/open-shopping-bag.webp` · 480 × 480. Prompt — Create an original editorial product photograph for the empty Shopping Bag of AuraKicks, a contemporary sneaker store. Square composition. Show one charcoal black matte paper retail shopping bag with twisted black paper handles, viewed from slightly overhead at a three-quarter angle. Hold the top of the bag wide open so its clearly empty interior is the focal point. A small volt green cord detail on one handle lends a restrained accent. Center the whole bag on seamless warm ivory to light gray studio backdrop with subtle charcoal shadows and softly directional light. Clean strong silhouette that reads in a 150px thumbnail. Real photographic materials and premium streetwear campaign style. No items, people, typography, logos, watermarks, borders or UI.
- **Wrong turn** · `illustrations/concrete-fork.webp` · 1200 × 650. Prompt — Create a wide 1.85:1 editorial streetwear photograph for a sneaker store Wrong turn page. An overhead photographic crop of a concrete pedestrian walkway that forks at a visible central junction, with two large simple painted split-direction arrows pointing diagonally away from each other. One ivory low-top unbranded sneaker is visible at the bottom center, poised at the fork, facing into the image. Weathered light ivory concrete, charcoal patches, one subtle acid volt green accent on a painted arrow, and softly directional daylight. Frame the fork and arrows tightly and keep the subjects bold and readable at 180 pixels wide. Photoreal editorial campaign photography, no typography, no digits, no signage with words, no third-party logos, no watermarks, no borders or UI.
