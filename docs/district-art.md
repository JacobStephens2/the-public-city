# District illustrations

We used the built-in image generator to create four sprite sheets for Simple view and encoded them as WebP. These are interpretations of the neighborhoods for each era. The game’s historical notes guided the scenes. For historical sources, see the Sources Codex.

Each sheet has twelve panels. The order follows `districtFrames` in `src/ui/PetitionView.tsx`. If replacing a sheet, check the boundaries in `districtRows` against the new illustration. The in-game card uses only the center of each panel on narrow screens.

## Generation prompts

### Era 1 · `public/assets/districts-era1.webp`

```text
Use case: historical-scene. Asset type: ONE single sprite sheet of 12 independent panoramic landscape banners for a historical city-building game, to be sliced on a precise grid. Make a landscape 3:2 canvas. Split this sheet into exactly TWO equally wide columns and SIX equally high rows, twelve equal tiles. Each tile is a very wide and shallow 4.5:1 cinematic painted panorama. All separate full-bleed rectangular paintings touch precisely, edge to edge, no blank margins, no gutters, no borders or frames. Straight aligned seams. No words, no numbers, no legible lettering, no labels, no watermark anywhere. No sky or subject carries across tile boundaries. Each tile needs a new viewpoint. Fill the middle of each tile with strong distinctive silhouettes and recognizable subjects, leave some space for crop on either side.
Setting: colonial Philadelphia and surrounding settlements, early to mid 1700s. Small-scale settlements amidst abundant countryside, oak, timber, creek mills, brick, period dress. No trains, no power lines, no tall buildings, no industrial smokestacks.
Medium: a luminous, finely detailed American realist oil and gouache painting on warm paper, painterly atmospheric depth, restrained natural colors, brick reds, ochre, blue haze and verdant foliage, golden skies and crisp detail. Cohesive museum-quality historical illustration series. Vary light, color and composition between the vignettes. No graphic overlays. Show scenes in this exact order, each row is LEFT scene | RIGHT scene.
Row 1: Forested Schuylkill rapids crashing around dark rocks and a millrace in fall | Low stone cottages, garden plots, weavers spreading pale linen in a sunny orchard along Germantown Pike
Row 2: Timber gristmill with great wooden waterwheel at Frankford Creek and simple plank bridge | A broad elm above a riverside gathering and a canoe on the grassy Delaware bank at Shackamaxon
Row 3: Sunlit wildflower hillside overlooking a slow river bend with a small wagon on the lane | Open-front artisans' workshops, barrels and tanned hides drying behind rough timber fencing
Row 4: An open grassy commons with a dirt crossroads and a surveyor looking toward scattered brick homes | Philadelphia port in its infancy, red brick waterside warehouses, masts and wooden wharf, blue Delaware
Row 5: Swedish settlers' little stone church among trees and a riverside boatyard with a wooden hull under construction | A modest farm lane with workers tending market gardens and a cluster of brick cottages behind
Row 6: Tidal wetland with tall golden reeds, egrets and a broad silver river confluence | The Schuylkill ferry landing, wooden flatboat ferry carrying a horse and a wagon, green rolling pasture on the far bank
Exactly 6 horizontal rows, 2 pictures per row. Twelve pictures only.
```

### Era 2 · `public/assets/districts-era2.webp`

```text
Use case: historical-scene. Asset type: ONE single sprite sheet of 12 independent panoramic landscape banners for a historical city-building game, to be sliced on a precise grid. Make a landscape 3:2 canvas. Split this sheet into exactly TWO equally wide columns and SIX equally high rows, twelve equal tiles. Each tile is a very wide and shallow 4.5:1 cinematic painted panorama. All separate full-bleed rectangular paintings touch precisely, edge to edge, no blank margins, no gutters, no borders or frames. Straight aligned seams. No words, no numbers, no legible lettering, no labels, no watermark anywhere. No sky or subject carries across tile boundaries. Each tile needs a new viewpoint. Fill the middle of each tile with strong distinctive silhouettes and recognizable subjects, leave some space for crop on either side.
Setting: late nineteenth century industrial Philadelphia circa 1895. Steam, iron, horse carts, workers and shoppers in period dress. No cars, no glass skyscrapers.
Medium: a luminous, finely detailed American realist oil and gouache painting on warm paper, painterly atmospheric depth, restrained natural colors, brick reds, ochre, blue haze and verdant foliage, golden skies and crisp detail. Cohesive museum-quality historical illustration series. Vary light, color and composition between the vignettes. No graphic overlays. Show scenes in this exact order, each row is LEFT scene | RIGHT scene.
Row 1: Canal and huge sunny brick textile mills mirrored in water below steep ranks of mill houses | Tree-lined cobbled Germantown Avenue, elegant stone houses and horse-drawn carriage in summer greenery
Row 2: Frankford Creek in an industrial valley, stone arch bridge, workers' houses and distant red factory stacks | Cramp shipyard bustling with workers, timber scaffolding around a large black merchant steamship under construction
Row 3: Baldwin locomotive works, black steam locomotive rolling out from cavernous red brick factory, plumes of white steam | Crowded artisan street with hanging fabrics, small workshops, pushcart, German and Eastern European families at work
Row 4: Philadelphia's monumental white Second Empire City Hall tower near completion behind busy brick commercial street | Produce warehouses at Dock Street with wooden fruit crates and laden horse-drawn wagons
Row 5: Newly arrived families carrying trunks along a Delaware pier beside passenger steamboat | Lively dense street of modest red brick rowhouses with wash lines and residents chatting on stoops in South Philadelphia
Row 6: South Philadelphia brick kiln and stacks of new red bricks on the edge of a green pasture as new streets extend | A yellow electric streetcar passing Victorian porch houses under trees and a Gothic university hall
Exactly 6 horizontal rows, 2 pictures per row. Twelve pictures only.
```

### Era 3 · `public/assets/districts-era3.webp`

```text
Use case: historical-scene. Asset type: ONE single sprite sheet of 12 independent panoramic landscape banners for a historical city-building game, to be sliced on a precise grid. Make a landscape 3:2 canvas. Split this sheet into exactly TWO equally wide columns and SIX equally high rows, twelve equal tiles. Each tile is a very wide and shallow 4.5:1 cinematic painted panorama. All separate full-bleed rectangular paintings touch precisely, edge to edge, no blank margins, no gutters, no borders or frames. Straight aligned seams. No words, no numbers, no legible lettering, no labels, no watermark anywhere. No sky or subject carries across tile boundaries. Each tile needs a new viewpoint. Fill the middle of each tile with strong distinctive silhouettes and recognizable subjects, leave some space for crop on either side.
Setting: mid twentieth century Philadelphia around 1940 to 1955. Everyday residents wearing period attire, period automobiles, working neighborhoods on the cusp of change, no modern glass skyline.
Medium: a luminous, finely detailed American realist oil and gouache painting on warm paper, painterly atmospheric depth, restrained natural colors, brick reds, ochre, blue haze and verdant foliage, golden skies and crisp detail. Cohesive museum-quality historical illustration series. Vary light, color and composition between the vignettes. No graphic overlays. Show scenes in this exact order, each row is LEFT scene | RIGHT scene.
Row 1: Steep street of stone rowhouses falling away towards the Manayunk canal, church steeple, mist | A sunlit stone church, leafy gardens and a red trolley winding up Germantown Avenue
Row 2: Frankford Avenue bustling beneath a green steel elevated rail station with period shops and 1940s commuters | A brick textile mill with dusty rows of factory windows, faded roof and workers leaving at dusk near Kensington
Row 3: Broad Street with an immense empty factory lot, exposed brick sidewalls and a few busy neighbors at a cafe | Neighborhood garment workshop with high gridded industrial windows and rows of sewing machines, soft sunlight, people working
Row 4: Downtown Philadelphia City Hall above a busy avenue of stores and period automobiles, mid-day | Restored eighteenth century Philadelphia townhouses and a church steeple on cobblestone Society Hill lane
Row 5: Italian produce market vendors arranging oranges and peppers under colorful canvas awnings on South Ninth | Diverse neighbors sitting on front stoops of dense brick rowhouses in Hawthorne with laundry on overhead lines
Row 6: Broad industrial Navy Yard waterfront with giant yellow gantry cranes, dockworkers, dry dock, sunset | Green trolley and Victorian houses with generous porches in the shade of big trees in West Philadelphia
Exactly 6 horizontal rows, 2 pictures per row. Twelve pictures only.
```

### Era 4 · `public/assets/districts-era4.webp`

```text
Use case: historical-scene. Asset type: ONE single sprite sheet of 12 independent panoramic landscape banners for a historical city-building game, to be sliced on a precise grid. Make a landscape 3:2 canvas. Split this sheet into exactly TWO equally wide columns and SIX equally high rows, twelve equal tiles. Each tile is a very wide and shallow 4.5:1 cinematic painted panorama. All separate full-bleed rectangular paintings touch precisely, edge to edge, no blank margins, no gutters, no borders or frames. Straight aligned seams. No words, no numbers, no legible lettering, no labels, no watermark anywhere. No sky or subject carries across tile boundaries. Each tile needs a new viewpoint. Fill the middle of each tile with strong distinctive silhouettes and recognizable subjects, leave some space for crop on either side.
Setting: contemporary Philadelphia, late 20th to early 21st century. Familiar neighborhood architecture, people from varied backgrounds, evocative realism. No futuristic elements.
Medium: a luminous, finely detailed American realist oil and gouache painting on warm paper, painterly atmospheric depth, restrained natural colors, brick reds, ochre, blue haze and verdant foliage, golden skies and crisp detail. Cohesive museum-quality historical illustration series. Vary light, color and composition between the vignettes. No graphic overlays. Show scenes in this exact order, each row is LEFT scene | RIGHT scene.
Row 1: Manayunk's quiet canal, old red brick textile lofts reflected in water, green towpath and a lone cyclist | Historic stone houses and lush leafy old trees framing Germantown Avenue, trolley tracks, golden sun
Row 2: Frankford transportation terminal with a white city bus with red blue stripe in front of the steel elevated tracks, small shops | Kensington and Fishtown, classic silver El train crossing green riveted elevated tracks over brick rowhouses beside a converted mill, shopfronts, warm sunlight
Row 3: Philadelphia Museum of Art classical temple façade above broad stairs with joggers and a sunny riverside park in the foreground | Northern Liberties outdoor cafe, reclaimed old red brick warehouse with large industrial windows, contemporary townhomes and bicycles
Row 4: Interior of bustling Reading Terminal Market with glowing globe lights, produce counters and crowds of shoppers | Blue Benjamin Franklin suspension bridge stretching across the Delaware behind Philadelphia Old City red brick waterfront, pink sunset
Row 5: Outdoor South Ninth Street open-air market with bright red and green awnings, neighbors buying produce from wooden crates | Point Breeze in South Philadelphia, residents chatting on marble steps of modest brick rowhouses, a contemporary infill house between older ones, long afternoon shadows
Row 6: Navy Yard's waterfront park with industrial crane and contemporary low glass offices, planted paths, sunset | West Philly tree shaded Victorian porch houses with people on stoops, a green trolley approaching, distant medical campus
Exactly 6 horizontal rows, 2 pictures per row. Twelve pictures only.
```
